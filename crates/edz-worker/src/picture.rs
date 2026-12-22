//! Lossless browser representation for single-page RGB TIFF product images.
use std::io::Cursor;
use tiff::decoder::{Decoder, DecodingResult, Limits};
use tiff::tags::Tag;

pub fn is_tiff(data: &[u8]) -> bool {
    data.starts_with(b"II*\0") || data.starts_with(b"MM\0*")
}

pub fn as_png(data: &[u8], budget: usize) -> Option<Vec<u8>> {
    if data.len() > budget || !is_tiff(data) {
        return None;
    }
    let mut limits = Limits::default();
    limits.decoding_buffer_size = 48 * 1024 * 1024;
    limits.intermediate_buffer_size = 16 * 1024 * 1024;
    let mut decoder = Decoder::new(Cursor::new(data)).ok()?.with_limits(limits);
    let (width, height) = decoder.dimensions().ok()?;
    let count = width.checked_mul(height)?;
    if count == 0
        || count > 16 * 1024 * 1024
        || width.max(height) > 8192
        || decoder.more_images()
        || decoder.colortype().ok()? != tiff::ColorType::RGB(8)
        || decoder
            .find_tag_unsigned::<u16>(Tag::Orientation)
            .ok()?
            .unwrap_or(1)
            != 1
        || decoder
            .find_tag_unsigned::<u16>(Tag::PlanarConfiguration)
            .ok()?
            .unwrap_or(1)
            != 1
    {
        return None;
    }
    let mut info = png::Info::with_size(width, height);
    info.color_type = png::ColorType::Rgb;
    info.bit_depth = png::BitDepth::Eight;
    if decoder.find_tag(Tag::IccProfile).ok()?.is_some() {
        info.icc_profile = Some(decoder.get_tag_u8_vec(Tag::IccProfile).ok()?.into());
    }
    let DecodingResult::U8(pixels) = decoder.read_image().ok()? else {
        return None;
    };
    if pixels.len() != count as usize * 3 {
        return None;
    }
    // Bound output independently of the compressed input and the pixel cap.
    let mut bytes = vec![0; budget.min(10 * 1024 * 1024)];
    let mut out = Cursor::new(bytes.as_mut_slice());
    let mut writer = png::Encoder::with_info(&mut out, info)
        .ok()?
        .write_header()
        .ok()?;
    writer.write_image_data(&pixels).ok()?;
    writer.finish().ok()?;
    let size = out.position() as usize;
    bytes.truncate(size);
    Some(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tiff::encoder::{colortype::RGB8, TiffEncoder};

    #[test]
    fn preserves_pixels_and_enforces_limits() {
        let rgb = [0, 128, 255, 19, 7, 3];
        let mut raw = Cursor::new(Vec::new());
        TiffEncoder::new(&mut raw)
            .unwrap()
            .write_image::<RGB8>(2, 1, &rgb)
            .unwrap();
        let data = raw.into_inner();
        assert!(as_png(&data, data.len() - 1).is_none());
        assert!(as_png(&data[..8], 4096).is_none());
        assert!(as_png(b"not a picture", 4096).is_none());
        let png = as_png(&data, 4096).unwrap();
        let mut reader = png::Decoder::new(Cursor::new(png)).read_info().unwrap();
        let mut pixels = [0; 6];
        reader.next_frame(&mut pixels).unwrap();
        assert_eq!(pixels, rgb);
    }
}

//! Native OpenGL callback for the Z-up meshes decoded by OpenECraft.
//! Keep the indexed mesh on the GPU. Dragging only updates four uniforms.
use eframe::{
    egui::{PaintCallback, Painter, Rect, Vec2},
    egui_glow,
    glow::{self, HasContext},
};
use openecraft_parts::Mesh3d;
use std::sync::{Arc, Mutex, Weak};

const VERTEX: &str = r#"
in vec3 vertex;
uniform vec2 rotation;
uniform vec2 scale;
uniform vec3 center;
uniform float radius;
out vec3 p;
void main(){
    vec3 v=(vertex-center)/radius;
    vec2 c=cos(rotation),s=sin(rotation);
    float side=v.x*c.x-v.y*s.x;
    float front=v.x*s.x+v.y*c.x;
    p=vec3(side,v.z*c.y-front*s.y,front*c.y+v.z*s.y);
    gl_Position=vec4(p.xy*scale,-p.z,1.);
}"#;
const FRAGMENT: &str = r#"
in vec3 p;
out vec4 color;
void main(){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float light=.19+.56*max(0.,dot(n,normalize(vec3(-.55,.85,.72))))+.20*abs(n.z);
    color=vec4(mix(vec3(.05,.14,.22),vec3(.85,.93,.97),light),1.);
}"#;

struct Buffers {
    program: glow::Program,
    array: glow::VertexArray,
    vertices: glow::Buffer,
    indices: glow::Buffer,
    current: Weak<Mesh3d>,
}
pub struct Renderer(Arc<Mutex<Buffers>>);
impl Renderer {
    pub fn new(gl: &glow::Context) -> Result<Self, String> {
        let version = if gl.version().is_embedded {
            "#version 300 es\nprecision highp float;\n"
        } else {
            "#version 150\n"
        };
        // SAFETY: called by eframe's creation callback on its current GL context.
        unsafe {
            let program = gl.create_program()?;
            for (stage, source) in [
                (glow::VERTEX_SHADER, VERTEX),
                (glow::FRAGMENT_SHADER, FRAGMENT),
            ] {
                let shader = gl.create_shader(stage)?;
                gl.shader_source(shader, &format!("{version}{source}"));
                gl.compile_shader(shader);
                if !gl.get_shader_compile_status(shader) {
                    let err = gl.get_shader_info_log(shader);
                    gl.delete_shader(shader);
                    gl.delete_program(program);
                    return Err(err);
                }
                gl.attach_shader(program, shader);
                gl.delete_shader(shader);
            }
            gl.bind_attrib_location(program, 0, "vertex");
            gl.link_program(program);
            if !gl.get_program_link_status(program) {
                let err = gl.get_program_info_log(program);
                gl.delete_program(program);
                return Err(err);
            }
            let buffers = Buffers {
                program,
                array: gl.create_vertex_array()?,
                vertices: gl.create_buffer()?,
                indices: gl.create_buffer()?,
                current: Weak::new(),
            };
            Ok(Self(Arc::new(Mutex::new(buffers))))
        }
    }
    pub fn show(&self, paint: &Painter, rect: Rect, model: Arc<Mesh3d>, angle: Vec2, zoom: f32) {
        let gpu = self.0.clone();
        let callback = egui_glow::CallbackFn::new(move |info, painter| {
            let Ok(mut gpu) = gpu.lock() else { return };
            let gl = painter.gl();
            let size = info.viewport.size();
            let scale = Vec2::splat(zoom * size.min_elem()) / size;
            let program = gpu.program;
            let uniform = |name| unsafe { gl.get_uniform_location(program, name) };
            // SAFETY: inside egui_glow's paint callback. Mesh indices are checked
            // against the vertex count before the model is sent from the worker.
            unsafe {
                gl.use_program(Some(gpu.program));
                gl.bind_vertex_array(Some(gpu.array));
                if !gpu.current.ptr_eq(&Arc::downgrade(&model)) {
                    gl.bind_buffer(glow::ARRAY_BUFFER, Some(gpu.vertices));
                    gl.buffer_data_u8_slice(
                        glow::ARRAY_BUFFER,
                        bytemuck::cast_slice(&model.vertices),
                        glow::STATIC_DRAW,
                    );
                    gl.enable_vertex_attrib_array(0);
                    gl.vertex_attrib_pointer_f32(0, 3, glow::FLOAT, false, 0, 0);
                    gl.bind_buffer(glow::ELEMENT_ARRAY_BUFFER, Some(gpu.indices));
                    gl.buffer_data_u8_slice(
                        glow::ELEMENT_ARRAY_BUFFER,
                        bytemuck::cast_slice(&model.triangles),
                        glow::STATIC_DRAW,
                    );
                    let (lo, hi) = model.bounds();
                    let center = [0, 1, 2].map(|i| (lo[i] + hi[i]) / 2.);
                    let radius = (0..3).map(|i| (hi[i] - lo[i]).powi(2)).sum::<f32>().sqrt() * 0.5;
                    gl.uniform_3_f32_slice(uniform("center").as_ref(), &center);
                    gl.uniform_1_f32(uniform("radius").as_ref(), radius.max(1e-6));
                    gpu.current = Arc::downgrade(&model);
                }
                gl.uniform_2_f32(uniform("rotation").as_ref(), angle.x, angle.y);
                gl.uniform_2_f32(uniform("scale").as_ref(), scale.x, scale.y);
                gl.enable(glow::DEPTH_TEST);
                gl.depth_mask(true);
                gl.clear(glow::DEPTH_BUFFER_BIT);
                gl.draw_elements(
                    glow::TRIANGLES,
                    (model.triangles.len() * 3) as i32,
                    glow::UNSIGNED_INT,
                    0,
                );
                gl.disable(glow::DEPTH_TEST);
                gl.bind_vertex_array(None);
                gl.bind_buffer(glow::ARRAY_BUFFER, None);
                gl.use_program(None);
            }
        });
        paint.add(PaintCallback {
            rect,
            callback: Arc::new(callback),
        });
    }
    pub fn destroy(self, gl: &glow::Context) {
        if let Ok(gpu) = self.0.lock() {
            // SAFETY: on_exit runs on the owning context after the last paint.
            unsafe {
                gl.delete_program(gpu.program);
                gl.delete_vertex_array(gpu.array);
                gl.delete_buffer(gpu.vertices);
                gl.delete_buffer(gpu.indices);
            }
        }
    }
}

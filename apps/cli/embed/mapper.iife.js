
// --- QuickJS polyfills (pure JS, no platform API) ---
var __b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function btoa(s) {
  var out = '', i = 0;
  while (i < s.length) {
    var c1 = s.charCodeAt(i++), c2 = s.charCodeAt(i++), c3 = s.charCodeAt(i++);
    var e1 = c1 >> 2, e2 = ((c1 & 3) << 4) | (c2 >> 4 || 0);
    var e3 = isNaN(c2) ? 64 : (((c2 & 15) << 2) | (c3 >> 6 || 0));
    var e4 = isNaN(c3) ? 64 : (c3 & 63);
    out += __b64chars[e1] + __b64chars[e2] + (e3 === 64 ? '=' : __b64chars[e3]) + (e4 === 64 ? '=' : __b64chars[e4]);
  }
  return out;
}
function atob(s) {
  s = String(s).replace(/=+$/, '');
  var out = '', buf = 0, bits = 0;
  for (var i = 0; i < s.length; i++) {
    var v = __b64chars.indexOf(s[i]);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 0xFF); }
  }
  return out;
}
function TextEncoder() {}
TextEncoder.prototype.encode = function (s) {
  // UTF-8 encode, pure JS
  var out = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
};
function TextDecoder() {}
TextDecoder.prototype.decode = function (u8) {
  var out = '', i = 0;
  while (i < u8.length) {
    var b = u8[i++], c;
    if (b < 0x80) c = b;
    else if (b < 0xE0) c = ((b & 31) << 6) | (u8[i++] & 63);
    else if (b < 0xF0) c = ((b & 15) << 12) | ((u8[i++] & 63) << 6) | (u8[i++] & 63);
    else c = ((b & 7) << 18) | ((u8[i++] & 63) << 12) | ((u8[i++] & 63) << 6) | (u8[i++] & 63);
    out += String.fromCodePoint(c);
  }
  return out;
};
// --- end polyfills ---

"use strict";
var EdzMapper = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key3, value) => key3 in obj ? __defProp(obj, key3, { enumerable: true, configurable: true, writable: true, value }) : obj[key3] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key3 of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key3) && key3 !== except)
          __defProp(to, key3, { get: () => from[key3], enumerable: !(desc = __getOwnPropDesc(from, key3)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key3, value) => __defNormalProp(obj, typeof key3 !== "symbol" ? key3 + "" : key3, value);

  // packages/ads-mapper/dist/index.js
  var dist_exports = {};
  __export(dist_exports, {
    ADS_BP_DIRECTIONS: () => ADS_BP_DIRECTIONS,
    ADS_CURRENT_VERSION: () => ADS_CURRENT_VERSION,
    ADS_DOCKING_IDS: () => ADS_DOCKING_IDS,
    ADS_EA_SYMBOL_REPRESENTATION_ALIAS: () => ADS_EA_SYMBOL_REPRESENTATION_ALIAS,
    ADS_FEATURE_TEMPLATE_TYPES: () => ADS_FEATURE_TEMPLATE_TYPES,
    ADS_FORMAT: () => ADS_FORMAT,
    ADS_HIDE_TYPES: () => ADS_HIDE_TYPES,
    ADS_MACRO_ATTRIBUTE_TEXT_CODES: () => ADS_MACRO_ATTRIBUTE_TEXT_CODES,
    ADS_MACRO_CATEGORIES: () => ADS_MACRO_CATEGORIES,
    ADS_MACRO_REPRESENTATION_TYPES: () => ADS_MACRO_REPRESENTATION_TYPES,
    ADS_MATERIAL_SOURCE_ID: () => ADS_MATERIAL_SOURCE_ID,
    ADS_PIN_DIRECTIONS: () => ADS_PIN_DIRECTIONS,
    ADS_PIN_TEXT_TYPES: () => ADS_PIN_TEXT_TYPES,
    ADS_PIN_TYPES: () => ADS_PIN_TYPES,
    ADS_REP_CODE: () => ADS_REP_CODE,
    ADS_SHAPE_TYPES: () => ADS_SHAPE_TYPES,
    ADS_SYMBOL_REPRESENTATION_TYPES: () => ADS_SYMBOL_REPRESENTATION_TYPES,
    ADS_SYMBOL_RESOURCE_TYPES: () => ADS_SYMBOL_RESOURCE_TYPES,
    AMBIGUOUS_NUMBER_KEYS: () => AMBIGUOUS_NUMBER_KEYS,
    AdsMapper: () => AdsMapper,
    AdsPackager: () => AdsPackager,
    BLACK_BOX_UNAVAILABLE: () => BLACK_BOX_UNAVAILABLE,
    BREAK_NEAR_MM: () => BREAK_NEAR_MM,
    EA_DEFAULT_STROKE: () => EA_DEFAULT_STROKE,
    EA_FEATURE_FIELD_TO_CODE: () => EA_FEATURE_FIELD_TO_CODE,
    EA_FONT_MM_TO_PX: () => EA_FONT_MM_TO_PX,
    EA_IDENTITY_TRANSFORM: () => EA_IDENTITY_TRANSFORM,
    EA_MACRO_TEXT_BINDINGS: () => EA_MACRO_TEXT_BINDINGS,
    EA_MM_TO_PX: () => EA_MM_TO_PX,
    EA_PART_ATTR_FIELD_TO_CODE: () => EA_PART_ATTR_FIELD_TO_CODE,
    EA_RESOURCE_NAME_CODES: () => EA_RESOURCE_NAME_CODES,
    EA_SHAPE_TYPES: () => EA_SHAPE_TYPES,
    EA_TEXT_FONT_FAMILY: () => EA_TEXT_FONT_FAMILY,
    EPLAN_FUNC_TYPE: () => EPLAN_FUNC_TYPE,
    EXTENSION_KEY: () => EXTENSION_KEY,
    EXTENSION_VERSION: () => EXTENSION_VERSION,
    FN_KIND_TARGETS: () => FN_KIND_TARGETS,
    FOLD_TOLERANCE_MM: () => FOLD_TOLERANCE_MM,
    IDENTITY_TRANSFORM_PX: () => IDENTITY_TRANSFORM_PX,
    KEYWORD_RULES: () => KEYWORD_RULES,
    LIB_IEC: () => LIB_IEC,
    LIB_SPECIAL: () => LIB_SPECIAL,
    MACRO_CATEGORIES: () => MACRO_CATEGORIES,
    MACRO_FEATURE_LOSSES: () => MACRO_FEATURE_LOSSES,
    MIME_EXT: () => MIME_EXT,
    MIN_LINE_MM: () => MIN_LINE_MM,
    PAGE_CANVAS_MM: () => PAGE_CANVAS_MM,
    PIN_SEPARATOR: () => PIN_SEPARATOR,
    SCHEMATIC_MACRO_REPS: () => SCHEMATIC_MACRO_REPS,
    SYMBOL_CANVAS_MM: () => SYMBOL_CANVAS_MM,
    SYMBOL_NUMBER_ENTRIES: () => SYMBOL_NUMBER_ENTRIES,
    SYMBOL_WHITELIST: () => SYMBOL_WHITELIST,
    SYSTEM_SYMBOL_LIBRARIES: () => SYSTEM_SYMBOL_LIBRARIES,
    SeqAllocator: () => SeqAllocator,
    VERIFIED_PIN_COUNT: () => VERIFIED_PIN_COUNT,
    applyNameOverride: () => applyNameOverride,
    assetBytes: () => assetBytes,
    attributeTextGraph: () => attributeTextGraph,
    auxPinGroups: () => auxPinGroups,
    brandKey: () => brandKey,
    breakerDefinition: () => breakerDefinition,
    buildExtension: () => buildExtension,
    buildReport: () => buildReport,
    categoryFromMacroPath: () => categoryFromMacroPath,
    chooseSymbol: () => chooseSymbol,
    contentPayload: () => contentPayload,
    contentPin: () => contentPin,
    convertToAds: () => convertToAds,
    convertToAdsResult: () => convertToAdsResult,
    coverageLines: () => coverageLines,
    declaredContacts: () => declaredContacts,
    escapeXml: () => escapeXml,
    estimateMacroSize: () => estimateMacroSize,
    extOfMime: () => extOfMime,
    extractLostFields: () => extractLostFields,
    featureKey: () => featureKey,
    fitSymbol: () => fitSymbol,
    foldConnectionPoints: () => foldConnectionPoints,
    hasNearbyBreak: () => hasNearbyBreak,
    inferFeature: () => inferFeature,
    isEaShape: () => isEaShape,
    isKnownShapeType: () => isKnownShapeType,
    isNameUnique: () => isNameUnique,
    isPaired: () => isPaired,
    isProductShape: () => isProductShape,
    isSchematicMacroSource: () => isSchematicMacroSource,
    isSchematicRep: () => isSchematicRep,
    joinKey: () => joinKey,
    layoutVariantFromModel: () => layoutVariantFromModel,
    macroExtension: () => macroExtension,
    macroKey: () => macroKey,
    macroRepFromEplanFuncType: () => macroRepFromEplanFuncType,
    macroRepZh: () => macroRepZh,
    macroTargetById: () => macroTargetById,
    macroTargetByName: () => macroTargetByName,
    macroVariant: () => macroVariant,
    macroVariantKey: () => macroVariantKey,
    macroVariantLetter: () => macroVariantLetter,
    mapToAds: () => mapToAds,
    mapToAdsWithDiagnostics: () => mapToAdsWithDiagnostics,
    matchesBoxBorder: () => matchesBoxBorder,
    materialKey: () => materialKey,
    model2dToEaShapes: () => model2dToEaShapes,
    normalizeLibraryName: () => normalizeLibraryName,
    normalizeSymbolRows: () => normalizeSymbolRows,
    normalizeVariant: () => normalizeVariant,
    packAds: () => packAds,
    parseEdzSymbolAttr: () => parseEdzSymbolAttr,
    pictureVariant: () => pictureVariant,
    pinSemantics: () => pinSemantics,
    pinShape: () => pinShape,
    pinTexts: () => pinTexts,
    planMacro: () => planMacro,
    poleCountFromPins: () => poleCountFromPins,
    poleCountFromTokens: () => poleCountFromTokens,
    poleOfDefinition: () => poleOfDefinition,
    prim2dBounds: () => prim2dBounds,
    prim2dToEaShapes: () => prim2dToEaShapes,
    prim2dToProductShapes: () => prim2dToProductShapes,
    productShapesToSvgGroup: () => productShapesToSvgGroup,
    repCodeFromEplanFuncType: () => repCodeFromEplanFuncType,
    repCodeFromMacroRep: () => repCodeFromMacroRep,
    reportToText: () => reportToText,
    resolvePlcAttribute: () => resolvePlcAttribute,
    resolveSymbolRef: () => resolveSymbolRef,
    sanitizeResourceName: () => sanitizeResourceName,
    seriesKey: () => seriesKey,
    shapesPayload: () => shapesPayload,
    shapesToSvgGroup: () => shapesToSvgGroup,
    shiftSvgCoords: () => shiftSvgCoords,
    symbolBounds: () => symbolBounds,
    symbolById: () => symbolById,
    symbolKey: () => symbolKey,
    symbolToEaShapes: () => symbolToEaShapes,
    symbolVariant: () => symbolVariant,
    symbolsByName: () => symbolsByName,
    textShape: () => textShape,
    toDataUrl: () => toDataUrl,
    unpackAds: () => unpackAds,
    validateAds: () => validateAds,
    variantLetter: () => variantLetter,
    variantSide: () => variantSide,
    withExt: () => withExt
  });

  // packages/ads-mapper/dist/types/ads-schema.js
  var ADS_FORMAT = "ea-part-ads";
  var ADS_CURRENT_VERSION = "1.0";
  var ADS_FEATURE_TEMPLATE_TYPES = ["common", "terminal", "plc", "cab"];
  var ADS_SYMBOL_REPRESENTATION_TYPES = ["1", "10", "11", 1, 10, 11];
  var ADS_SYMBOL_RESOURCE_TYPES = [1];
  var ADS_EA_SYMBOL_REPRESENTATION_ALIAS = {
    /** 主图 → `11` */
    Graphics: "11",
    /** 布局 → `10` */
    ArticlePlacement: "10"
  };
  var ADS_MACRO_REPRESENTATION_TYPES = [
    "Multi-line",
    "Single-line",
    "Overview",
    "D2_layout"
  ];
  var ADS_MACRO_CATEGORIES = ["WINDOW_MACRO", "SYMBOL_MACRO", "PAGE_MACRO"];
  var ADS_PIN_DIRECTIONS = ["", "left", "right", "up", "down"];
  var ADS_PIN_TYPES = ["source", "target", "none"];
  var ADS_PIN_TEXT_TYPES = ["index", "desc"];
  var ADS_HIDE_TYPES = [0, 1, 2];
  var ADS_DOCKING_IDS = ["0", "1", "2", "3"];
  var ADS_BP_DIRECTIONS = ["In", "Out", "In/Out"];
  var ADS_SHAPE_TYPES = [
    "line",
    "rect",
    "polyline",
    "polygon",
    "path",
    "circle",
    "arc",
    "ellipse",
    "text",
    "picture",
    "dxf",
    "dynamicText",
    "pin",
    "group",
    "rowText",
    "colText",
    "rowGroup",
    "colGroup",
    "attrArea",
    "combinedAttribute",
    "crossArea",
    "tableHeader",
    "tableFooter",
    "tableRow",
    "symbol",
    "formTable",
    "baselinemark",
    "incrementmark",
    "continuousmark",
    "linemark",
    "radiusmark"
  ];
  var ADS_MATERIAL_SOURCE_ID = "2";
  var ADS_MACRO_ATTRIBUTE_TEXT_CODES = [22001, 22002, 22003];

  // packages/ads-mapper/dist/types/ads.js
  var EA_MM_TO_PX = 5;
  var EA_FONT_MM_TO_PX = 7.5;
  var EA_SHAPE_TYPES = [
    "line",
    "rect",
    "polyline",
    "polygon",
    "path",
    "circle",
    "arc",
    "pin",
    "ellipse",
    "text",
    "baseText",
    "dynamicText",
    "picture",
    "placeholder"
  ];
  var EA_DEFAULT_STROKE = {
    stroke: "#0000ff",
    "stroke-width": 1.25,
    "stroke-dasharray": "none",
    "stroke-linecap": "round",
    fill: "none"
  };
  var EA_IDENTITY_TRANSFORM = {
    scaleX: 1,
    scaleY: 1,
    shear: 0,
    rotate: 0,
    translateX: 0,
    translateY: 0,
    originX: 0,
    originY: 0,
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0
  };
  var EA_MACRO_TEXT_BINDINGS = {
    22001: { code: 3401, name: "\u90E8\u4EF6\u7F16\u53F7[1]" },
    22002: { code: 3406, name: "\u578B\u53F7[1]" },
    22003: { code: 3411, name: "\u8BA2\u8D27\u53F7[1]" }
  };
  var EA_PART_ATTR_FIELD_TO_CODE = {
    width: "6101",
    depth: "6102",
    height: "6103",
    spaceRequirement: "6104",
    weight: "6105",
    externalPlacement: "6106",
    clipOnHeight: "6107",
    mountingDepth: "6108",
    centerOffset: "6109",
    mountingSurface: "6110",
    texture: "6111",
    leftClearanceWidth: "6112",
    rightClearanceWidth: "6113",
    topClearanceHeight: "6115",
    bottomClearanceHeight: "6116",
    rearClearanceDepth: "6117",
    frontClearanceDepth: "6118"
  };
  var EA_FEATURE_FIELD_TO_CODE = {
    terminalLevel: "3107",
    cableColor: "3205",
    cabDiameter: "3206",
    cabUnit: "3207",
    channelCode: "3308"
  };
  var EA_RESOURCE_NAME_CODES = {
    mainImage: "6303",
    macro: "6304",
    layout: "6305"
  };
  function isEaShape(shape) {
    return !!shape && typeof shape === "object" && typeof shape.svg === "string";
  }
  function isProductShape(shape) {
    if (isEaShape(shape))
      return false;
    const t = shape?.transform;
    return t != null && typeof t === "object" && !Array.isArray(t);
  }
  function isKnownShapeType(type) {
    return EA_SHAPE_TYPES.includes(type);
  }

  // packages/ads-mapper/dist/refkeys.js
  function joinKey(...segs) {
    return segs.map((s) => String(s ?? "").trim()).filter(Boolean).join("::");
  }
  function brandKey(name) {
    return joinKey("brand", name);
  }
  function seriesKey(brandRefKey, seriesName) {
    return joinKey("series", brandRefKey, seriesName);
  }
  function materialKey(materialNo, fallback, sibling) {
    return joinKey("mat", materialNo || fallback, sibling ? "variant" : void 0, sibling);
  }
  function symbolKey(folderPath, name, seq) {
    return joinKey("sym", ...folderPath, name, seq);
  }
  function macroKey(folderPath, name, seq) {
    return joinKey("macro", ...folderPath, name, seq);
  }
  function featureKey(featurePath, name, seq) {
    return joinKey("feat", ...featurePath, name, seq);
  }
  function sanitizeResourceName(name, fallback = "image") {
    const t = String(name ?? "").trim();
    if (!t)
      return fallback;
    return t.replace(/[\\/:*?"<>|]+/g, "_").replace(/\s+/g, " ");
  }
  function withExt(name, ext) {
    const n2 = sanitizeResourceName(name);
    return /\.[a-zA-Z0-9]{1,8}$/.test(n2) ? n2 : `${n2}.${ext}`;
  }
  var MIME_EXT = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/gif": "gif",
    "image/bmp": "bmp",
    "image/webp": "webp",
    "image/svg+xml": "svg"
  };
  function extOfMime(mime) {
    return MIME_EXT[String(mime ?? "").toLowerCase()] ?? "png";
  }
  var SeqAllocator = class {
    constructor() {
      __publicField(this, "map", /* @__PURE__ */ new Map());
      __publicField(this, "next", 0);
    }
    /** 返回 1 起的序号；同 key 幂等 */
    alloc(kind, folderPath, name) {
      const k = `${kind}::${folderPath.join("/")}::${name}`;
      const hit = this.map.get(k);
      if (hit != null)
        return hit;
      const seq = ++this.next;
      this.map.set(k, seq);
      return seq;
    }
    get size() {
      return this.map.size;
    }
  };

  // packages/ads-mapper/dist/text-geometry.js
  function textLines(id, text, [x, y], size, angle = 0) {
    const rotation = Number.isFinite(angle) ? -angle || 0 : 0;
    const radians = rotation * Math.PI / 180;
    const advance = 1.25 * size;
    return text.split(/\r\n?|\n/).flatMap((raw, i) => {
      const line = raw.trim();
      if (!line)
        return [];
      return [{
        id: i === 0 ? id : `${id}_line${i + 1}`,
        text: line,
        x: x - i * advance * Math.sin(radians),
        y: y + i * advance * Math.cos(radians),
        rotation
      }];
    });
  }
  function rotationAttribute(degrees, x, y) {
    const angle = Number(degrees.toFixed(6));
    return angle ? ` transform="rotate(${angle} ${x} ${y})"` : "";
  }

  // packages/ads-mapper/dist/geometry.js
  function matchesBoxBorder(prim, f) {
    if (!("Poly" in prim))
      return false;
    const { pts, closed, fill } = prim.Poly;
    if (!closed || fill || pts.length !== 4)
      return false;
    const close = (a, b) => Math.abs(a - b) <= 1e-3;
    const corners = /* @__PURE__ */ new Set();
    for (const [i, p] of pts.entries()) {
      const next = pts[(i + 1) % 4];
      if (close(p.x, next.x) === close(p.y, next.y))
        return false;
      const x = close(p.x, f.x) ? 0 : close(p.x, f.x + f.width) ? 1 : -1;
      const y = close(p.y, f.y) ? 0 : close(p.y, f.y + f.height) ? 1 : -1;
      if (x < 0 || y < 0)
        return false;
      corners.add(2 * y + x);
    }
    return corners.size === 4;
  }
  var GEOMETRY_KEYS = /* @__PURE__ */ new Set(["Line", "Poly", "Path", "Circle", "Image", "PartPicture"]);
  function primKind(p) {
    const k = Object.keys(p)[0];
    return k ?? "";
  }
  function primBody(p) {
    return p[primKind(p)] ?? {};
  }
  function symbolBounds(prims, includeText = false) {
    let b = null;
    const inc = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y))
        return;
      if (!b)
        b = { minX: x, minY: y, maxX: x, maxY: y };
      else {
        b.minX = Math.min(b.minX, x);
        b.minY = Math.min(b.minY, y);
        b.maxX = Math.max(b.maxX, x);
        b.maxY = Math.max(b.maxY, y);
      }
    };
    for (const p of prims) {
      const kind = primKind(p);
      if (includeText && kind === "Text") {
        const pos = primBody(p).pos;
        if (pos)
          inc(pos.x, pos.y);
      }
      if (!GEOMETRY_KEYS.has(kind))
        continue;
      const o = primBody(p);
      if (kind === "Image" || kind === "PartPicture") {
        for (const q of o.corners ?? [])
          inc(q.x, q.y);
      } else if (kind === "Line") {
        if (o.a)
          inc(o.a.x, o.a.y);
        if (o.b)
          inc(o.b.x, o.b.y);
      } else if (kind === "Poly" || kind === "Path") {
        for (const q of o.pts ?? [])
          inc(q.x, q.y);
      } else if (kind === "Circle" && o.c) {
        const r = o.r ?? 0;
        inc(o.c.x - r, o.c.y - r);
        inc(o.c.x + r, o.c.y + r);
      }
    }
    return b;
  }
  function fitSymbol(symbol, width, height) {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)
      return null;
    const b = symbolBounds(symbol.prims ?? []);
    if (!b)
      return null;
    const bw = b.maxX - b.minX;
    const bh = b.maxY - b.minY;
    if (bw <= 0 || bh <= 0)
      return null;
    const scale = Math.min(width / bw, height / bh);
    const marginX = (width - bw * scale) * 0.5;
    const marginY = (height - bh * scale) * 0.5;
    const down = symbol.key?.startsWith("user:ema:");
    const pt = (q) => [
      (q.x - b.minX) * scale + marginX,
      (down ? q.y - b.minY : b.maxY - q.y) * scale + marginY
    ];
    const prims = [];
    for (const p of symbol.prims ?? []) {
      const kind = primKind(p);
      const o = primBody(p);
      const stroke = {
        width: (o.width ?? 0) * scale || void 0,
        color: o.color ?? void 0,
        dashed: o.dashed ?? void 0
      };
      if (kind === "Line" && o.a && o.b) {
        prims.push({ type: "line", a: pt(o.a), b: pt(o.b), ...stroke });
      } else if ((kind === "Poly" || kind === "Path") && o.pts?.length) {
        prims.push({
          type: "polyline",
          pts: o.pts.map(pt),
          closed: !!o.closed,
          fill: !!o.fill,
          ...stroke
        });
      } else if (kind === "Circle" && o.c) {
        prims.push({ type: "circle", c: pt(o.c), r: (o.r ?? 0) * scale, fill: !!o.fill, ...stroke });
      } else if (kind === "Text" && o.pos) {
        prims.push({
          type: "text",
          pos: pt(o.pos),
          text: o.text ?? "",
          size: (o.size ?? 0) * scale,
          anchor: o.anchor,
          angle: o.angle ?? void 0,
          color: o.color ?? void 0
        });
      }
    }
    return { width, height, contentWidth: bw * scale, contentHeight: bh * scale, prims, scale, bounds: b };
  }
  function prim2dBounds(prims) {
    let b = null;
    const inc = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y))
        return;
      if (!b)
        b = { minX: x, minY: y, maxX: x, maxY: y };
      else {
        b.minX = Math.min(b.minX, x);
        b.minY = Math.min(b.minY, y);
        b.maxX = Math.max(b.maxX, x);
        b.maxY = Math.max(b.maxY, y);
      }
    };
    for (const p of prims) {
      switch (p.type) {
        case "line":
          inc(p.a[0], p.a[1]);
          inc(p.b[0], p.b[1]);
          break;
        case "rect":
          inc(p.min[0], p.min[1]);
          inc(p.max[0], p.max[1]);
          break;
        case "circle":
          inc(p.c[0] - p.r, p.c[1] - p.r);
          inc(p.c[0] + p.r, p.c[1] + p.r);
          break;
        case "polyline":
          for (const [x, y] of p.pts)
            inc(x, y);
          break;
      }
    }
    return b;
  }
  var MIN_LINE_MM = 0.1;
  function n(v) {
    if (!Number.isFinite(v))
      return "0";
    return String(Number(v.toFixed(6)));
  }
  function paint(o, filled, dashed = false) {
    const stroke = o.stroke ?? "#0000ff";
    const w = o.strokeWidth ?? 0.25;
    const fill = filled ? o.fill ?? stroke : "none";
    return ` stroke="${stroke}" stroke-width="${n(w)}" stroke-dasharray="${dashed ? "1,1" : "none"}" stroke-linecap="round" fill="${fill}"`;
  }
  function textShapes(id, text, pos, size, angle, anchor, color) {
    const align = anchor === "Center" ? "middle" : anchor === "Right" ? "end" : "start";
    const ink = color ? rgb(color) : "#000000";
    return textLines(id, text, pos, size, angle ?? 0).map((line) => {
      const x = n(line.x), y = n(line.y);
      const transform = rotationAttribute(line.rotation, x, y);
      const svg = `<text x="${x}" y="${y}" font-size="${n(size)}" text-anchor="${align}"${transform} fill="${ink}">${escapeXml(line.text)}</text>`;
      return { id: line.id, type: "text", svg };
    });
  }
  function prim2dToEaShapes(prims, opts = {}) {
    const prefix = opts.prefix ?? "sh";
    const out = [];
    prims.forEach((p, i) => {
      const id = `${prefix}${i + 1}`;
      switch (p.type) {
        case "line": {
          const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
          if (!(len > MIN_LINE_MM))
            break;
          out.push({
            id,
            type: "line",
            svg: `<line x1="${n(p.a[0])}" y1="${n(p.a[1])}" x2="${n(p.b[0])}" y2="${n(p.b[1])}"${paint(opts, false, p.dashed)}/>`
          });
          break;
        }
        case "rect": {
          const w = p.max[0] - p.min[0];
          const h = p.max[1] - p.min[1];
          if (w <= 0 || h <= 0)
            break;
          out.push({
            id,
            type: "rect",
            svg: `<rect x="${n(p.min[0])}" y="${n(p.min[1])}" width="${n(w)}" height="${n(h)}"${paint(opts, !!p.fill, p.dashed)}/>`
          });
          break;
        }
        case "circle":
          if (!(p.r > 0))
            break;
          out.push({
            id,
            type: "circle",
            svg: `<circle cx="${n(p.c[0])}" cy="${n(p.c[1])}" r="${n(p.r)}"${paint(opts, !!p.fill, p.dashed)}/>`
          });
          break;
        case "polyline": {
          if (p.pts.length < 2)
            break;
          const pts = p.pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
          out.push({
            id,
            type: p.closed ? "polygon" : "polyline",
            svg: `<${p.closed ? "polygon" : "polyline"} points="${pts}"${paint(opts, !!p.fill, p.dashed)}/>`
          });
          break;
        }
        case "text": {
          for (const shape of textShapes(id, p.text ?? "", p.pos, p.size || 2.5, p.angle, p.anchor, p.color))
            out.push(shape);
          break;
        }
      }
    });
    return out;
  }
  function escapeXml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function symbolToEaShapes(symbol, opts = {}) {
    const prims = symbol.prims ?? [];
    const b = symbolBounds(prims, opts.allowFlatDrawing);
    if (!b)
      return null;
    const bw = b.maxX - b.minX;
    const bh = b.maxY - b.minY;
    if (!opts.allowFlatDrawing && (bw <= 0 || bh <= 0))
      return null;
    const shiftX = -b.minX;
    const down = symbol.key?.startsWith("user:ema:");
    const shiftY = down ? -b.minY : b.maxY;
    const pt = (q) => [q.x + shiftX, shiftY + (down ? q.y : -q.y)];
    const prefix = opts.prefix ?? "g";
    const shapes = [];
    let renderedPrimCount = 0;
    prims.forEach((p, i) => {
      const before = shapes.length;
      const kind = primKind(p);
      const o = primBody(p);
      const id = `${prefix}${i + 1}`;
      const color = o.color ? rgb(o.color) : opts.stroke ?? "#0000ff";
      const paintOpts = {
        stroke: color,
        strokeWidth: kind === "Path" ? o.width || 0.25 : opts.strokeWidth ?? 0.25,
        fill: o.fill ? color : "none"
      };
      if (kind === "Line" && o.a && o.b) {
        const [x1, y1] = pt(o.a);
        const [x2, y2] = pt(o.b);
        const svg = `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${paint(paintOpts, false, o.dashed)}/>`;
        shapes.push({ id, type: "line", svg });
      } else if ((kind === "Poly" || kind === "Path") && o.pts && o.pts.length >= 2) {
        const mapped = o.pts.map(pt);
        const tag = o.closed ? "polygon" : "polyline";
        const pts = mapped.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
        const svg = `<${tag} points="${pts}"${paint(paintOpts, !!o.fill, o.dashed)}/>`;
        shapes.push({ id, type: tag, svg });
      } else if (kind === "Circle" && o.c && (o.r ?? 0) > 0) {
        const [cx, cy] = pt(o.c);
        const svg = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(o.r ?? 0)}"${paint(paintOpts, !!o.fill, o.dashed)}/>`;
        shapes.push({ id, type: "circle", svg });
      } else if (kind === "Text" && o.pos) {
        for (const shape of textShapes(id, o.text ?? "", pt(o.pos), o.size || 2.5, o.angle, o.anchor, o.color)) {
          shapes.push(shape);
        }
      } else if ((kind === "Image" || kind === "PartPicture") && o.corners?.length === 4) {
        const xs = o.corners.map((q) => q.x);
        const ys = o.corners.map((q) => q.y);
        const [x, yTop] = pt({ x: Math.min(...xs), y: down ? Math.min(...ys) : Math.max(...ys) });
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);
        if (!(w > 0 && h > 0))
          return;
        const data = (o.data ?? "").trim();
        const href = data.startsWith("data:image") ? data : data ? `data:image/png;base64,${data}` : "";
        if (!href)
          return;
        const svg = `<image x="${n(x)}" y="${n(yTop)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="xMidYMid" xlink:href="${href}"/>`;
        shapes.push({ id, type: "picture", svg, position: [x, yTop], size: [w, h], uuid: href });
      }
      if (shapes.length > before)
        renderedPrimCount++;
    });
    if (!shapes.length)
      return null;
    const pins = (symbol.pins ?? []).filter((p) => !p.internal && !p.unnamed).map((p) => {
      const [x, y] = pt(p.pos);
      return { label: p.label ?? "", description: p.description, x, y, internal: !!p.internal };
    });
    return {
      shapes,
      renderedPrimCount,
      svg: shapesToSvgGroup(shapes),
      width: bw,
      height: bh,
      originShift: [shiftX, shiftY],
      pins
    };
  }
  function rgb(c) {
    const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return `#${h(c[0])}${h(c[1])}${h(c[2])}`;
  }
  function model2dToEaShapes(model, opts = {}) {
    return prim2dToEaShapes(model.prims ?? [], opts);
  }
  function shapesToSvgGroup(shapes) {
    const geo = shapes.filter((s) => s.type !== "pin" && s.type !== "dynamicText").map((s) => s.svg);
    return `<g group-type="graph">${geo.join("")}</g>`;
  }

  // packages/ads-mapper/dist/device-points.js
  function leaf(featureId, path, name) {
    return {
      featureId,
      featureDefinition: name,
      featurePath: ["\u7535\u6C14\u5DE5\u7A0B", ...path, name],
      leaf: true,
      symbolName: "",
      symbolLibraryName: "",
      symbolId: 0
    };
  }
  var device = ["\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD", "\u8BBE\u5907\u8FDE\u63A5\u70B9", "\u8BBE\u5907\u8FDE\u63A5\u70B9"];
  var devices = /* @__PURE__ */ new Map([
    ["1", leaf(4134, device, "\u8BBE\u5907\u8FDE\u63A5\u70B9\uFF0C\u5E38\u89C4")],
    ["2", leaf(3772, device, "PE \u8BBE\u5907\u8FDE\u63A5\u70B9")],
    ["3", leaf(3771, device, "N \u8BBE\u5907\u8FDE\u63A5\u70B9")],
    ["4", leaf(3773, device, "SH \u8BBE\u5907\u8FDE\u63A5\u70B9")]
  ]);
  var plugPath = ["\u7AEF\u5B50\u548C\u63D2\u5934", "\u63D2\u5934\u5B9A\u4E49", "\u63D2\u5934\u5B9A\u4E49"];
  var contactPath = ["\u7AEF\u5B50\u548C\u63D2\u5934", "\u63D2\u9488", "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"];
  var connectors = /* @__PURE__ */ new Map([
    ["103/1/1", {
      main: leaf(3913, plugPath, "\u63D2\u5934\u5B9A\u4E49\uFF0C\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488"),
      contact: "101/2/1",
      symbol: "XBS",
      earth: "101/2/2",
      pe: leaf(3861, contactPath, "PE\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488")
    }],
    ["103/1/2", {
      main: leaf(3912, plugPath, "\u63D2\u5934\u5B9A\u4E49\uFF0C\u516C\u63D2\u9488"),
      contact: "101/2/4",
      symbol: "XSD",
      earth: "101/2/6",
      pe: leaf(3860, contactPath, "PE\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9")
    }],
    ["103/1/3", {
      main: leaf(3914, plugPath, "\u63D2\u5934\u5B9A\u4E49\uFF0C\u6BCD\u63D2\u9488"),
      contact: "101/2/5",
      symbol: "XBD",
      earth: "101/2/7",
      pe: leaf(3862, contactPath, "PE\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9")
    }]
  ]);
  var plc = ["PLC/\u603B\u7EBF", "PLC\u8FDE\u63A5\u70B9"];
  var io = [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5"];
  var card = [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0C\u5361\u7535\u6E90\uFF0C1\u4E2A\u8FDE\u63A5"];
  var supply = [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0C\u7535\u6E90\uFF0C1\u4E2A\u8FDE\u63A5"];
  var regular = leaf(3488, io, "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4");
  var networkPath = [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0C\u7F51\u7EDC/\u603B\u7EBF\u7535\u7F06"];
  var network = leaf(3496, networkPath, "\u7F51\u7EDC\u7535\u7F06\u8FDE\u63A5\u70B9/\u603B\u7EBF\u7535\u7F06\u8FDE\u63A5\u70B9, \u5E38\u89C4");
  var switchPort = leaf(3956, networkPath, "\u7F51\u7EDC\u7535\u7F06\u8FDE\u63A5\u70B9/\u603B\u7EBF\u7535\u7F06\u8FDE\u63A5\u70B9, \u5F00\u5173\u8FDE\u63A5\u70B9");
  var doublePlc = leaf(3936, [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"], "PLC \u8FDE\u63A5\u70B9\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9");
  var variablePlc = leaf(3949, [...plc, "PLC\u8FDE\u63A5\u70B9\uFF0C\u53EF\u53D8"], "PLC \u8FDE\u63A5\u70B9\uFF0C\u5E38\u89C4\uFF0C\u53EF\u53D8");
  var cardPe = leaf(3943, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(PE)");
  var supplyPe = leaf(3954, supply, "PLC \u8FDE\u63A5\u70B9, PLC\u7535\u6E90(PE)");
  var cardL = leaf(3940, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(L)");
  var supplyL = leaf(3952, supply, "PLC \u8FDE\u63A5\u70B9, PLC\u7535\u6E90(L)");
  var cardNeutral = leaf(3942, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(N)");
  var cardUnspecified = leaf(3492, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(\u672A\u5B9A\u4E49)");
  var cardMinus = leaf(3939, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(-)");
  var supplyMinus = leaf(3951, supply, "PLC \u8FDE\u63A5\u70B9, PLC\u7535\u6E90(-)");
  var plcTargets = /* @__PURE__ */ new Map([
    ["1/1", regular],
    ["1/2", leaf(3487, io, "PLC \u8FDE\u63A5\u70B9, \u6570\u5B57\u8F93\u5165")],
    ["1/3", leaf(3489, io, "PLC \u8FDE\u63A5\u70B9, \u6570\u5B57\u8F93\u51FA")],
    ["1/4", leaf(3490, io, "PLC \u8FDE\u63A5\u70B9, \u6A21\u62DF\u8F93\u5165")],
    ["1/5", leaf(3491, io, "PLC \u8FDE\u63A5\u70B9, \u6A21\u62DF\u8F93\u51FA")],
    ["1/6", leaf(3935, io, "PLC \u8FDE\u63A5\u70B9, \u591A\u529F\u80FD")],
    ["2/2", cardL],
    ["2/3", cardNeutral],
    ["2/4", cardUnspecified],
    ["2/5", cardL],
    ["2/6", leaf(3941, card, "PLC \u8FDE\u63A5\u70B9, PLC\u5361\u7535\u6E90(M)")],
    ["3/2", supplyL],
    ["3/4", leaf(3495, supply, "PLC \u8FDE\u63A5\u70B9, PLC\u7535\u6E90(\u672A\u5B9A\u4E49)")],
    ["3/5", supplyL],
    ["3/6", leaf(3953, supply, "PLC \u8FDE\u63A5\u70B9, PLC\u7535\u6E90(M)")],
    ["4/1", network],
    ["99/0", regular]
  ]);
  var no = ["\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF", "\u5E38\u5F00\u89E6\u70B9", "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"];
  var nc = ["\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF", "\u5E38\u95ED\u89E6\u70B9", "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"];
  var specialNo = leaf(3534, no, "\u5E38\u5F00\u89E6\u70B9,\u5E38\u89C4");
  var specialNc = leaf(3557, nc, "\u5E38\u95ED\u89E6\u70B9,\u5E38\u89C4");
  var mainNo = leaf(3437, no, "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9");
  var delayedNo = {
    ...leaf(3536, no, "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"),
    symbolName: "SOV",
    symbolId: 402,
    symbolLibraryName: "IEC_SYS_Symbol"
  };
  var delayedNc = {
    ...leaf(3559, nc, "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"),
    symbolName: "OOV",
    symbolId: 424,
    symbolLibraryName: "IEC_SYS_Symbol"
  };
  function dualDescription(id) {
    const role = devices.get(id);
    if (role && id !== "1")
      return role.featureDefinition + ",2 \u4E2A\u8FDE\u63A5\u70B9";
  }
  function devicePointName([category, group, id]) {
    if (category === "1302" && group === "1")
      return devices.get(id)?.featureDefinition;
  }
  function isDevicePoint(name) {
    return [...devices.values()].some((t) => t.featureDefinition === name);
  }
  function isConnectorDefinition(name) {
    return !!name && [...connectors.values()].some((c) => c.main.featureDefinition === name);
  }
  function isSourcePoint(name) {
    return [
      ...plcTargets.values(),
      switchPort,
      doublePlc,
      variablePlc,
      cardPe,
      supplyPe,
      cardMinus,
      supplyMinus,
      specialNo,
      specialNc,
      delayedNo,
      delayedNc,
      mainNo
    ].some((t) => t.featureDefinition === name);
  }
  function sourceTemplates(part) {
    const source = part.eplan_source;
    const templates = source?.variant?.function_templates.length ? source.variant.function_templates : source?.part.function_templates ?? [];
    const records = templates.map(fields);
    const positions = /* @__PURE__ */ new Set();
    const duplicate = /* @__PURE__ */ new Set();
    for (const t of records) {
      if (positions.has(t.position))
        duplicate.add(t.position);
      positions.add(t.position);
    }
    for (const t of records)
      if (duplicate.has(t.position))
        t.unique = false;
    return records;
  }
  function fields(attrs) {
    const props = new Map(attrs.map(([k, v]) => [k.toLowerCase(), v]));
    const get = (key3) => props.get(key3)?.trim() ?? "";
    const definition = ["category", "group", "id"].map((s) => get("functiondef" + s));
    return {
      definition,
      position: get("pos"),
      plug: get("terminalnr"),
      raw: props.get("connectiondesignation") ?? "",
      desc: get("connectiondescription"),
      description: get("description"),
      unique: props.size === attrs.length && !!get("pos"),
      forbidMain: get("notallowedasmainfunction") === "1"
    };
  }
  function connectorTemplates(part) {
    const source = sourceTemplates(part);
    if (!source.length || source.some((t) => !["101", "103"].includes(t.definition[0])) || part.features.some((f) => f.feature_type === "terminal" || f.feature_type === "function-template"))
      return;
    const group = connectors.get(source[0].definition.join("/"));
    if (!group || source[0].plug || source.length < 2)
      return [];
    const labels = /* @__PURE__ */ new Set();
    const rows = [];
    for (const [i, t] of source.entries()) {
      if (!t.unique || t.raw.trim())
        return [];
      const row2 = { id: i + 1, isMainFunction: i === 0 && !t.forbidMain, linkPointIndex: null };
      if (t.description)
        row2.featureDesc = t.description;
      if (t.desc)
        row2.linkPointDesc = t.desc;
      if (i === 0) {
        row2.featureDefinition = group.main.featureDefinition;
        rows.push({ row: row2, target: group.main });
        continue;
      }
      const label2 = t.plug;
      if (!label2 || labels.has(label2.toUpperCase()))
        return [];
      labels.add(label2.toUpperCase());
      row2.linkPointIndex = label2;
      const code = t.definition.join("/");
      if (code === group.earth && /^PE$/i.test(label2)) {
        row2.featureDefinition = group.pe.featureDefinition;
        rows.push({ row: row2, target: group.pe });
      } else if (code === group.contact && /^\d+$/.test(label2)) {
        row2.symbolLibraryName = "IEC_SYS_Symbol";
        row2.symbolName = group.symbol;
        rows.push({ row: row2 });
      } else
        return [];
    }
    return rows;
  }
  function verifiedTemplate(f, index, t) {
    return t.unique && f.properties.sourceTemplateIndex === String(index) && f.properties.sourcePosition === t.position && f.properties.sourceDefinition === t.definition.join("/");
  }
  function validSwitchPort(t) {
    return t.unique && !!t.plug && !/[;¶\r\n]/.test(t.plug + t.raw) && !/^\.+$/.test(t.plug) && !/^\.+$/.test(t.raw.trim());
  }
  function powerPoint(t, source) {
    const { plug, raw, desc, definition: [, group, id] } = t;
    const pin = raw.trim();
    if (!pin || /[;¶\s]/.test(plug + raw) || /^\.+$/.test(pin) || /^\.+$/.test(plug))
      return;
    const at = (designation) => source.filter((s) => s.plug === plug && s.raw.trim() === designation);
    if (at(pin).length !== 1)
      return;
    if (id === "1") {
      if (/^(?:n\.c\.|R\d+_(?:in|out))$/.test(desc))
        return cardUnspecified;
      return;
    }
    if (/^0 ?V(?:_P\d+| GND)?$/.test(desc))
      return group === "2" ? cardMinus : supplyMinus;
    if (!plug || pin !== "2")
      return;
    const mates = at("1");
    if (mates.length !== 1 || !mates[0].unique)
      return;
    const code = mates[0].definition.join("/");
    const pair = mates[0].desc;
    if (group === "3" && code === "300/1/2" && pair === "DI+" && desc === "DI-")
      return supplyMinus;
    if (group === "2" && code === "300/2/5") {
      if (pair === "L" && desc === "N")
        return cardNeutral;
      if (pair === "L/+" && desc === "N/-")
        return cardUnspecified;
    }
  }
  function evidence(part, t, master) {
    const slots = t.raw.split(/\r?\n|¶/).map((s) => s.trim());
    const [category, group] = t.definition;
    const objects = (part.variants ?? []).filter((v) => v.function_type === 1 && (category !== "300" || group !== "99" || v.variant_id === 0)).flatMap((v) => (v.ema_functions ?? []).filter((o2) => o2.special && o2.master === master && o2.plug === t.plug && o2.designation.split(";", 1)[0].trim() === slots[0]).map((o2) => ({ o: o2, variantId: v.variant_id })));
    if (objects.length !== 1)
      return;
    const [{ o, variantId: variantId2 }] = objects;
    if (!o.object || o.definition.join("/") !== t.definition.join("/"))
      return;
    const match = { variantId: variantId2, object: o.object };
    if (master === "0") {
      if (!o.designation && part.source_number && o.part_reference === part.source_number)
        return match;
      return;
    }
    const labels = o.designation.split(";").map((s) => s.trim());
    if (master === "22") {
      if (labels.length === 2 && labels[1] === (slots[1] ?? slots[0]))
        return match;
    } else if (slots.join(";") === labels.join(";") && t.desc.replace(/\r?\n|¶/g, ";") === o.description) {
      return match;
    }
  }
  function unnumberedTemplates(part, points) {
    const pending = [];
    const source = sourceTemplates(part);
    const placeholders = new Set([...points].flatMap(([f, m]) => m.placeholder ? [Number(f.properties.sourceTemplateIndex)] : []));
    for (const [index, t] of source.entries()) {
      const definition = t.definition.join("/");
      const dot = placeholders.has(index);
      if (!t.unique || t.raw.trim() && !dot)
        continue;
      const row2 = { linkPointIndex: null, isMainFunction: false };
      if (t.desc)
        row2.linkPointDesc = t.desc;
      if (t.plug) {
        if (/[\r\n¶]/.test(t.plug) || /^\.+$/.test(t.plug))
          continue;
        row2.plugLocationAuto = t.plug;
        const target = definition === "300/4/5" && validSwitchPort(t) ? switchPort : definition === "300/4/1" ? network : definition === "1302/1/1" ? devices.get("1") : void 0;
        if (target)
          row2.featureDefinition = target.featureDefinition;
        else if (definition === "1302/2/1")
          Object.assign(row2, { symbolLibraryName: "SPECIAL", symbolName: "DCP2" });
        else
          continue;
        pending.push({ index, row: row2, target, parsed: dot });
      } else if (definition === "700/99/1") {
        if (index !== 0 || t.forbidMain || part.eplan_source?.device_boxes?.length || source.some((s, i) => i > 0 && s.definition.join("/") === definition))
          continue;
        const multiline = evidence(part, t, "0");
        if (!multiline)
          continue;
        pending.push({
          index,
          parsed: false,
          detail: { code: definition, multiline, kind: "voltageSource", connectionCount: "variable", designations: [] },
          row: {
            ...row2,
            isMainFunction: true,
            symbolLibraryName: "SPECIAL",
            symbolName: "DC",
            featureDesc: "\u7535\u538B\u6E90,\u53EF\u53D8"
          }
        });
      } else {
        const symbol = definition === "1303/1/1" ? "DC" : definition === "301/1/1" ? "PLCC" : definition === "1302/2/1" ? "DCP2" : void 0;
        if (!symbol)
          continue;
        row2.symbolLibraryName = "SPECIAL";
        row2.symbolName = symbol;
        row2.isMainFunction = symbol !== "DCP2" && index === 0 && !t.forbidMain;
        const parsed = part.eplan_source?.device_boxes?.some((b) => b.template_index === index) ?? false;
        pending.push({ index, row: row2, parsed });
      }
    }
    return pending;
  }
  function templateTargets(part, indices) {
    const matches = /* @__PURE__ */ new Map();
    const source = part.eplan_source;
    if (!source)
      return matches;
    const physical = new Set(part.connection_points?.map((c) => c.pin));
    let index = 0;
    const records = sourceTemplates(part);
    for (const [sourceIndex, t] of records.entries()) {
      const { raw, plug: terminal, desc, definition: [category, group, id] } = t;
      const designation = raw.trim();
      if (!designation)
        continue;
      const f = part.features[index++];
      if (!f || f.index !== index - 1 || f.feature_type !== "function-template" || !f.pins?.length)
        continue;
      const pin = terminal ? terminal + "." + designation : designation;
      const key3 = group + "/" + id;
      const powerTemplate = category === "300" && (key3 === "2/7" || key3 === "2/1" || key3 === "3/7");
      const samePin = pin.split(/\s+/).join(" ") === f.pins.join(" ");
      if (!samePin && !powerTemplate)
        continue;
      const description = desc.includes("@") ? f.name : desc;
      const connection = category === "1302" || category === "300";
      const match = (target, approximate = false, extra) => matches.set(f, { target, approximate, connection, description, definition: category + "/" + key3, ...extra });
      const linked = samePin && verifiedTemplate(f, sourceIndex, t);
      if (linked)
        indices?.set(f, sourceIndex);
      const slots = raw.split(/\r?\n|¶/).map((s) => s.trim());
      const labels = slots.filter(Boolean).map((s) => terminal ? terminal + "." + s : s);
      if (powerTemplate) {
        const target = linked && powerPoint(t, records);
        if (!target)
          match(null);
        else
          match(target, desc === "N/-", {
            labels,
            plug: terminal,
            featureDesc: desc === "N/-" ? "\u6E90\u4FE1\u53F7 N/-\uFF0C\u8BF7\u6838\u5BF9\u4E2D\u6027\u7EBF\u6216\u8D1F\u6781" : void 0
          });
      } else if (category === "300" && key3 === "4/5") {
        if (linked && validSwitchPort(t))
          match(switchPort, false, { labels, plug: terminal });
        else
          match(null);
      } else if (connection && /^\.+$/.test(designation)) {
        match(null, false, { placeholder: linked && designation === "." && !!terminal && !/[\r\n¶]/.test(terminal) && !/^\.+$/.test(terminal) && ["1302/1/1", "1302/2/1", "300/4/1"].includes(t.definition.join("/")) });
      } else if (category === "1302" && f.properties.kind === "Generic") {
        const target = devices.get(id);
        const first = slots[0];
        const dual = linked && group === "2";
        const explicitPlug = linked && !!terminal && !/[\r\n¶]/.test(terminal) && !/^\.+$/.test(terminal);
        const numberedPair = explicitPlug && id === "1" && /^\d+$/.test(slots[1] ?? "") && first === slots[1] + ".";
        if (!target || !first || id === "2" && !(dual ? /^PE(?:\d+|[´′'])?$/i : /^PE$/i).test(first) || id === "3" && !(dual ? /^N(?:\/-)?$/i : /^N$/i).test(first) || id === "4" && !/^SH\d*$/i.test(first)) {
          match(null);
          continue;
        }
        if (group === "1" && slots.length === 1 && !/\s/.test(pin)) {
          match(target);
        } else if (group === "1" && slots.length === 1 && explicitPlug) {
          match(target, false, { labels, plug: terminal });
        } else if (dual && slots.length <= 2 && (!slots[1] || slots[1] === first || numberedPair)) {
          const role = id === "2" ? "PE" : id === "3" ? "N" : id === "4" ? "SH" : void 0;
          const multiline = role && evidence(part, t, "22");
          const detail = role && multiline ? {
            code: t.definition.join("/"),
            multiline,
            kind: "devicePoint",
            role,
            connectionCount: 2,
            designations: slots.length === 1 ? [first] : [first, slots[1] || null]
          } : void 0;
          const dualSymbol = id === "1" || !!detail;
          match(target, !dualSymbol, { dualSymbol, detail, featureDesc: detail && dualDescription(id), labels, plug: terminal });
        } else if (group === "2" && !terminal && id !== "4" && (slots.length === 2 && (!slots[1] || slots[1] === first) || slots.length === 1 && physical.has(first))) {
          match(target, true);
        } else
          match(null);
      } else if (category === "300" && linked && key3 === "99/0" && slots.length === 2 && slots[0] && slots[0] === slots[1]) {
        const confirmed = evidence(part, t, "43");
        match(confirmed ? variablePlc : doublePlc, !confirmed, { labels, plug: terminal });
      } else if (category === "300" && !/[\s¶]/.test(pin)) {
        const target = plcTargets.get(key3);
        if (!target)
          continue;
        const power = group === "2" || group === "3";
        const concordant = id === "3" ? /^N$/i.test(description) : id === "6" ? /^\d*M$/i.test(description) : /^(?:\d*L\+?|L[123])$/i.test(description);
        const earth = power && id === "4" && /^(PE|FE)$/.test(description);
        const multiline = linked && (earth || key3 === "99/0") && evidence(part, t, "13");
        if (multiline && key3 === "99/0") {
          match(variablePlc, false, { plug: terminal });
        } else if (multiline && earth) {
          const detail = description === "FE" ? {
            code: t.definition.join("/"),
            multiline,
            kind: "plcPower",
            declaredRole: "PE",
            signal: "FE",
            reviewRequired: true
          } : void 0;
          match(group === "2" ? cardPe : supplyPe, false, {
            plug: terminal,
            detail,
            featureDesc: detail && "\u6E90\u5B9A\u4E49 PE\uFF0C\u4FE1\u53F7 FE\uFF0C\u8BF7\u6838\u5BF9\u63A5\u5730\u7528\u9014"
          });
        } else if (power && (id === "4" || !concordant)) {
          match(plcTargets.get(group + "/4"), true);
        } else if (group === "4") {
          match(target, !(linked && terminal && physical.has(pin)), { plug: terminal });
        } else
          match(target, group === "99");
      } else if (key3 === "1/6" && (category === "201" || category === "202")) {
        const [a, b] = f.pins;
        const valid = f.pins.length === 2 && (category === "201" ? /^\d+7$/ : /^\d+5$/).test(a) && String(Number(a) + 1) === b;
        if (valid && linked)
          match(category === "201" ? delayedNo : delayedNc);
        else
          match(valid ? category === "201" ? specialNo : specialNc : null, true);
      } else if (!category && /^(1¶2|3¶4|5¶6)$/.test(pin) && /\bcontactor\b/i.test(part.name ?? "")) {
        match(mainNo, true);
      }
    }
    return matches;
  }

  // packages/ads-mapper/dist/pe-groups.js
  var pe = devicePointName(["1302", "1", "2"]);
  var ordinary = devicePointName(["1302", "1", "1"]);
  var label = (g) => g.attributeRecord?.[3003];
  var near = (a, b) => Math.abs(a - b) <= 1e-3;
  function pePairs(rows, graphs) {
    const grounds = rows.filter((r) => r.linkPointIndex === "PE");
    if (grounds.length !== 2 || new Set(rows.map((r) => r.id)).size !== rows.length)
      return;
    const contacts = graphs.filter((g) => g?.symbolInfo?.symbolName === "DCP");
    const pins = contacts.filter((g) => label(g) === "PE");
    if (pins.length !== 2 || new Set(pins.map((g) => g.id)).size !== 2 || new Set(pins.map((g) => g.symbolInfo?.variantName)).size !== 2)
      return;
    const boxes = graphs.filter((g) => g?.symbolInfo?.symbolName === "DC");
    if (boxes.length !== 1)
      return;
    const pairs = [];
    for (const row2 of grounds) {
      const index = rows.indexOf(row2);
      if (index < 3 || !row2.id || row2.featureDefinition !== pe || row2.linkPointDesc)
        return;
      const suffix = /^U([12])$/.exec(rows[index - 3].linkPointIndex ?? "")?.[1];
      if (!suffix)
        return;
      const phases = ["U" + suffix, "V" + suffix, "W" + suffix];
      if (!phases.every((name, i) => {
        const phase = rows[index - 3 + i];
        return phase.linkPointIndex === name && phase.featureDefinition === ordinary && rows.filter((r) => r.linkPointIndex === name).length === 1 && contacts.filter((g) => label(g) === name).length === 1;
      }))
        return;
      const u = contacts.find((g) => label(g) === phases[0]);
      const side = u.symbolInfo?.variantName;
      if (side !== "A" && side !== "C")
        return;
      const y = Number(u.position?.[1]);
      const edge = contacts.filter((g) => near(Number(g.position?.[1]), y)).sort((a, b) => Number(a.position?.[0]) - Number(b.position?.[0]));
      const start = edge.indexOf(u);
      if (start < 0 || start + 3 >= edge.length)
        return;
      const group = edge.slice(start, start + 4);
      const x = Number(u.position?.[0]), pitch = Number(group[1].position?.[0]) - x;
      if (pitch <= 1e-3 || !group.every((g, i) => g.boxGraph === boxes[0].id && g.symbolInfo?.variantName === side && g.symbolInfo.symbolLibraryName === "SPECIAL" && near(Number(g.position?.[0]), x + i * pitch) && label(g) === (phases[i] ?? "PE") && g.fields?.featureDefinition === (i === 3 ? pe : ordinary)))
        return;
      const ground = group[3];
      if (ground.attributeRecord?.[3004])
        return;
      pairs.push({ graphId: ground.id, featureRowId: row2.id, phases, side, index });
    }
    if (pairs[0].graphId === pairs[1].graphId)
      return;
    return pairs;
  }
  function resolvePeGroups(part, rows, views) {
    const source = part.eplan_source;
    if (!source || views.length < 2 || rows.filter((r) => r.linkPointIndex === "PE").length !== 2)
      return;
    const primary = pePairs(rows, views[0].graphs);
    if (!primary)
      return;
    const templates = source.variant?.function_templates.length ? source.variant.function_templates : source.part.function_templates;
    const positions = templates.map((t) => t.find(([k]) => k.toLowerCase() === "pos")?.[1].trim());
    const targets = templateTargets(part);
    const features = part.features.filter((f) => f.feature_type === "function-template");
    const result = /* @__PURE__ */ new Map();
    for (const { index, graphId, phases, featureRowId } of primary) {
      const props = features[index]?.properties;
      const pos = props?.sourcePosition;
      if (!pos || !Number.isSafeInteger(Number(pos)) || Number(pos) < 4)
        return;
      for (let j = 0; j < 4; j++) {
        const f = features[index - 3 + j];
        const t = targets.get(f);
        const slot = String(Number(pos) - 3 + j);
        const xmlIndex = Number(props.sourceTemplateIndex) - 3 + j;
        if (!t || t.approximate || t.definition !== (j === 3 ? "1302/1/2" : "1302/1/1") || f.pins?.length !== 1 || f.pins[0] !== (phases[j] ?? "PE") || f.properties.sourceDefinition !== t.definition || f.properties.sourcePosition !== slot || f.properties.sourceTemplateIndex !== String(xmlIndex) || positions[xmlIndex] !== slot || positions.filter((p) => p === slot).length !== 1)
          return;
      }
      result.set(graphId, { featureRowId, sourcePosition: pos, phases });
    }
    for (const view of views.slice(1)) {
      if (!view.graphs.some((g) => label(g) === "PE"))
        continue;
      const pairs = pePairs(rows, view.graphs);
      if (!pairs)
        return;
      for (const pair of pairs) {
        const base2 = primary.find((p) => p.featureRowId === pair.featureRowId);
        if (!base2 || base2.side !== pair.side)
          return;
        result.set(pair.graphId, result.get(base2.graphId));
      }
    }
    return result.size > 2 ? result : void 0;
  }

  // packages/ads-mapper/dist/ema-window.js
  function devicePins(v) {
    const records = v.ema_functions;
    const pins = v.symbol?.pins;
    if (!records || !pins?.length || records.length !== pins.length + 1 || !records.every((r) => r.special && r.object) || new Set(records.map((r) => r.object)).size !== records.length)
      return null;
    const boxes = records.filter((r) => r.master === "0" && !r.designation && r.definition.join("/") === "1303/1/1");
    if (boxes.length !== 1)
      return null;
    const points = records.filter((r) => r !== boxes[0]);
    const anchors = new Map(v.library_anchors?.filter((a) => a.applied && a.name === "DCPM").map((a) => [a.source.object, a]));
    return points.every((r, i) => {
      const p = pins[i];
      const label2 = r.plug ? r.plug + "." + r.designation : r.designation;
      if (!devicePointName(r.definition) || p.internal || p.unnamed || !r.designation || r.designation.includes(";") || p.label !== label2)
        return false;
      if (r.master === "17")
        return true;
      const anchor = anchors.get(r.object);
      if (r.master !== "391" || !anchor || anchor.slots.length !== 1 || anchor.source.master !== "SPECIAL/391/" + r.orientation || anchor.source.record !== "O17" || anchor.source.plug !== r.plug || anchor.source.designations.length !== 1 || anchor.source.designations[0] !== r.designation || p.source_object !== r.object || p.source_slot !== 1)
        return false;
      const [dx, dy, dir] = anchor.slots[0];
      return dx === 0 && (dir === 1 && dy === 4 && r.orientation === "0" || dir === 4 && dy === -4 && r.orientation === "2") && p.pos.x === anchor.source.placement.x && p.pos.y === anchor.source.placement.y - dy;
    }) ? points : null;
  }
  function contactGraphics(prims, anchors) {
    const rings = /* @__PURE__ */ new Set(), stems = /* @__PURE__ */ new Set(), remove = /* @__PURE__ */ new Set();
    prims.forEach((prim, i) => {
      const { Circle: c, Path: path } = prim;
      if (c?.color?.join() === "255,0,255" && c.r === 1) {
        for (const dir of [1, -1]) {
          const key3 = [c.c.x, c.c.y - dir * 4].join();
          if (anchors.get(key3) === dir) {
            rings.add(key3);
            remove.add(i);
          }
        }
      }
      if (path?.color?.join() === "255,0,255" && path.pts.length === 2) {
        const [a, b] = path.pts;
        const key3 = [b.x, b.y].join();
        if (a.x === b.x && anchors.get(key3) === (a.y - b.y) / 3) {
          stems.add(key3);
          remove.add(i);
        }
      }
    });
    return rings.size === anchors.size && stems.size === anchors.size && remove.size === 2 * anchors.size ? remove : null;
  }
  function matchingRows(records, rows) {
    return records.every((r) => r.master === "391") ? rows.filter((row2) => isDevicePoint(row2.featureDefinition)) : rows;
  }
  function splitLabels(v, records, rows) {
    if (v.variant_id !== 0 || new Set(records.map((r) => r.designation)).size === records.length || !records.every((r, i) => r.master === "391" && !r.plug && /^X\d+$/i.test(r.designation) && /^[\w+-]+$/.test(r.description) && v.symbol.pins[i].description === r.description))
      return;
    const targets = matchingRows(records, rows);
    const byName = new Map(targets.map((row2) => [row2.linkPointIndex, row2.featureDefinition]));
    const labels = records.map((r) => r.designation + "." + r.description);
    if (targets.length !== labels.length || byName.size !== labels.length || new Set(labels).size !== labels.length || !labels.every((l) => byName.has(l)))
      return;
    const conflicts = labels.map((l, i) => byName.get(l) !== devicePointName(records[i].definition));
    if (conflicts.some((conflict, i) => conflict && !(records[i].description === "GND" && records[i].definition.join("/") === "1302/1/2" && byName.get(labels[i]) === devicePointName(["1302", "1", "1"]))))
      return;
    return { labels, conflicts };
  }
  function pointId(variant, pin) {
    return String.fromCharCode(65 + variant) + "p" + pin;
  }
  function windowPinLinks(part, rows, pe2) {
    const primary = part.variants.find((v) => v.function_type === 1 && v.variant_id === 0);
    const rowKey = (label2, leaf2) => JSON.stringify([label2, leaf2]);
    const byRow = /* @__PURE__ */ new Map();
    for (const row2 of rows) {
      const key3 = rowKey(row2.linkPointIndex, row2.featureDefinition);
      const ids = byRow.get(key3) ?? [];
      ids.push(row2.id);
      byRow.set(key3, ids);
    }
    const full = devicePins(primary);
    const pointKey = (label2, r) => JSON.stringify([label2, r.definition, r.master, r.orientation, r.plug, r.designation]);
    const indices = /* @__PURE__ */ new Map();
    for (const [i, r] of full.entries()) {
      const key3 = pointKey(primary.symbol.pins[i].label, r);
      indices.set(key3, indices.has(key3) ? void 0 : i);
    }
    return (v) => {
      if (v.function_type !== 1)
        return void 0;
      const points = devicePins(v);
      const split = splitLabels(v, points, rows);
      return points.map((r, pin) => {
        const label2 = split?.labels[pin] ?? v.symbol.pins[pin].label;
        const ids = byRow.get(rowKey(label2, devicePointName(r.definition))) ?? [];
        const i = v === primary ? pin : indices.get(pointKey(label2, r));
        const conflict = i !== void 0 && r.description && full[i].description && r.description !== full[i].description;
        const graphId = pointId(v.variant_id, pin);
        const match = pe2?.get(graphId);
        return {
          ...split && { qualifiedLabel: label2, definitionConflict: split.conflicts[pin] },
          graphId,
          pin,
          primaryPin: conflict ? void 0 : i,
          featureRowId: match?.featureRowId ?? (ids.length === 1 ? ids[0] : void 0),
          matchingRowCount: match ? 1 : ids.length,
          ...match && { peGroup: { sourcePosition: match.sourcePosition, phases: match.phases } }
        };
      });
    };
  }
  function replaceDeviceBorder(v, prims, geo, graphs, prefix) {
    const box = v.ema_functions?.find((o) => o.master === "0");
    const f = box?.device_frame;
    if (!f || box.orientation !== "0" || !v.symbol.key?.startsWith("user:ema:") || ![f.x, f.y, f.width, f.height].every(Number.isFinite) || f.width < 1 || f.height < 1)
      return false;
    const borders = prims.flatMap((p, i) => matchesBoxBorder(p, f) ? [i] : []);
    if (borders.length !== 1)
      return false;
    const id = prefix + "g" + (borders[0] + 1);
    const index = graphs.findIndex((g) => g.id === id && g.type === "polygon");
    if (index < 0)
      return false;
    const x = f.x + geo.originShift[0], y = f.y + geo.originShift[1];
    const contacts = graphs.filter((g) => g.symbolInfo?.symbolName === "DCP");
    if (!contacts.length || !contacts.every((g) => {
      const [px2, py] = g.position.map(Number);
      const edge = g.symbolInfo.variantName === "A" ? y : y + f.height;
      return px2 >= x - 1e-3 && px2 <= x + f.width + 1e-3 && Math.abs(py - edge) <= 1e-3;
    }))
      return false;
    const symbolInfo = {
      symbolLibraryName: "SPECIAL",
      symbolName: "DC",
      variant: "A",
      variantName: "A",
      representationType: 1
    };
    graphs[index] = {
      id,
      type: "symbol",
      position: [x, y],
      width: f.width,
      height: f.height,
      rotation: 0,
      symbolInfo,
      fields: {
        mainFunction: true,
        bpDirection: "In/Out",
        .../^[A-Z]{1,8}$/.test(f.mark) && { markLetter: f.mark }
      }
    };
    for (const g of contacts)
      g.boxGraph = id;
    return true;
  }
  function windowVariant(v, rows, standalone, deviceBox) {
    const records = devicePins(v);
    if (!records)
      return null;
    rows = matchingRows(records, rows);
    const split = splitLabels(v, records, rows);
    const measured = records.every((r) => r.master === "391");
    if (!Number.isInteger(v.variant_id) || v.variant_id < 0 || v.variant_id > 25 || !standalone && v.variant_id === 0 && records.length !== rows.length)
      return null;
    const name = String.fromCharCode(65 + v.variant_id);
    const available = /* @__PURE__ */ new Map();
    for (const row2 of rows) {
      const key3 = JSON.stringify([row2.linkPointIndex, row2.featureDefinition]);
      available.set(key3, (available.get(key3) ?? 0) + 1);
    }
    const anchors = /* @__PURE__ */ new Map();
    for (const [i, point] of records.entries()) {
      const { pos } = v.symbol.pins[i];
      anchors.set([pos.x, pos.y].join(), point.orientation === "0" ? 1 : -1);
    }
    if (anchors.size !== records.length || v.unresolved?.length)
      return null;
    const remove = measured ? /* @__PURE__ */ new Set() : contactGraphics(v.symbol.prims, anchors);
    if (!remove)
      return null;
    const prims = v.symbol.prims.filter((_, i) => !remove.has(i));
    const geo = symbolToEaShapes({ ...v.symbol, prims }, { prefix: name + "g" });
    if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some((s) => s.type === "picture") || !prims.some((p) => "Poly" in p && p.Poly.closed))
      return null;
    const graphs = [];
    for (const [i, point] of records.entries()) {
      const { x, y } = geo.pins[i];
      const label2 = split?.labels[i] ?? geo.pins[i].label;
      const featureDefinition = split?.conflicts[i] ? void 0 : devicePointName(point.definition);
      const key3 = JSON.stringify([label2, featureDefinition]);
      const count = available.get(key3);
      if (!Number.isFinite(x) || x < 0 || x > geo.width)
        return null;
      if (!standalone && !split?.conflicts[i]) {
        if (!count)
          return null;
        available.set(key3, count - 1);
      }
      const top = point.orientation === "0" && (measured || y === 0);
      if (!top && !(point.orientation === "2" && (measured || y === geo.height)))
        return null;
      const variant = top ? "A" : "C";
      const symbolInfo = { symbolLibraryName: "SPECIAL", symbolName: "DCP", variantName: variant, variant };
      graphs.push({
        id: pointId(v.variant_id, i),
        type: "symbol",
        position: [x, y],
        rotation: 0,
        symbolInfo,
        fields: { featureDefinition, mainFunction: false },
        attributeRecord: { 3003: label2, ...!split && point.description && { 3004: point.description } }
      });
      graphs.push({
        id: name + "t" + i,
        type: "text",
        svg: `<text x="${x}" y="${y + (top ? -1 : 2.5)}" font-size="1.6" text-anchor="middle" fill="#000000">${escapeXml(label2)}</text>`
      });
    }
    const all = [...geo.shapes, ...graphs];
    const nativeBox = deviceBox && replaceDeviceBorder(v, prims, geo, all, name);
    return { name, graphs: all, nativeBox };
  }
  function windowVariants(part, rows, standalone = false, sibling) {
    const variants = (part.variants ?? []).filter((v) => v.function_type === 1).sort((a, b) => a.variant_id - b.variant_id);
    const path = variants[0]?.macro_source?.path;
    if (!path?.toLowerCase().endsWith(".ema") || variants[0].variant_id !== 0 || rows.length !== part.features.filter((f) => f.feature_type === "function-template").length || new Set(variants.map((v) => v.variant_id)).size !== variants.length)
      return null;
    const boxes = part.eplan_source?.device_boxes;
    const deviceBox = !standalone && boxes?.length === 1 && boxes[0].definition.join("/") === "1303/1/1";
    const views = [];
    const mapped = { primary: false, views: 0 };
    for (const v of variants) {
      if (v.macro_source?.path !== path)
        return null;
      const entry = windowVariant(v, rows, standalone, deviceBox);
      if (!entry)
        return null;
      if (entry.nativeBox) {
        if (v.variant_id === 0)
          mapped.primary = true;
        mapped.views++;
      }
      views.push(entry);
    }
    const pe2 = deviceBox ? resolvePeGroups(part, rows, views) : void 0;
    const materialRefKey = materialKey(part.part_number, part.id, sibling);
    const result = views.map(({ name, graphs }) => {
      const peRowLinks = pe2 && graphs.flatMap(({ id }) => {
        const match = pe2.get(id);
        return match ? [{ graphId: id, materialRefKey, featureRowId: match.featureRowId }] : [];
      });
      const content = JSON.stringify({
        graphs,
        wires: [],
        linkInfos: [],
        defs: [],
        ...peRowLinks?.length && { extra: { peRowLinks } }
      });
      return { name, type: name, representationType: "Multi-line", content };
    });
    return { variants: result, deviceBox: deviceBox ? mapped : void 0, linkWindow: windowPinLinks(part, rows, pe2) };
  }

  // packages/ads-mapper/dist/product-shapes.js
  var IDENTITY_TRANSFORM_PX = {
    scaleX: 1,
    scaleY: 1,
    shear: 0,
    rotate: 0,
    translateX: 0,
    translateY: 0,
    originX: 0,
    originY: 0,
    a: 1,
    b: 0,
    c: 0,
    d: 1,
    e: 0,
    f: 0
  };
  var DEFAULT_STROKE_PX = {
    stroke: "#0000ff",
    "stroke-width": EA_MM_TO_PX * 0.25,
    "stroke-dasharray": "none",
    "stroke-linecap": "round",
    fill: "none"
  };
  var EA_TEXT_FONT_FAMILY = "SimSun, '\u5B8B\u4F53', 'Songti SC', 'STSong', serif";
  var TEXT_WRAPPER_ATTRS = {
    paddingLeft: "0px",
    paddingRight: "0px",
    paddingTop: "0px",
    paddingBottom: "0px"
  };
  var HIDE_SHOW = 0;
  var HIDE_LAYER = 2;
  function px(mm) {
    if (!Number.isFinite(mm))
      return 0;
    return Number((mm * EA_MM_TO_PX).toFixed(6));
  }
  function rgb2(c) {
    const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return `#${h(c[0])}${h(c[1])}${h(c[2])}`;
  }
  function graphicAttrs(p, filled, opts) {
    const stroke = p.color ? rgb2(p.color) : opts.stroke ?? DEFAULT_STROKE_PX.stroke;
    const widthMm = p.width && p.width > 0 ? p.width : opts.strokeWidth ?? 0.25;
    return {
      stroke,
      "stroke-width": px(widthMm),
      "stroke-dasharray": p.dashed ? `${px(widthMm * 3)},${px(widthMm * 3)}` : "none",
      "stroke-linecap": "round",
      fill: filled ? stroke : "none"
    };
  }
  function base(id, type, hideType = HIDE_SHOW) {
    return {
      id,
      type,
      hideType,
      macroInfo: {},
      transform: { ...IDENTITY_TRANSFORM_PX }
    };
  }
  function textTransform(rotate, [x, y]) {
    if (!rotate)
      return { ...IDENTITY_TRANSFORM_PX };
    const radians = rotate * Math.PI / 180;
    const c = Number(Math.cos(radians).toFixed(12)), s = Number(Math.sin(radians).toFixed(12));
    return {
      ...IDENTITY_TRANSFORM_PX,
      rotate,
      originX: x,
      originY: y,
      a: c,
      b: s,
      c: -s,
      d: c,
      e: x - c * x + s * y,
      f: y - s * x - c * y
    };
  }
  function textAlignH(anchor) {
    if (anchor === "Center")
      return "center";
    if (anchor === "Right")
      return "right";
    return "left";
  }
  function prim2dToProductShapes(prims, opts = {}) {
    const prefix = opts.prefix ?? "sh";
    const minLine = opts.minLineMm ?? 0;
    const out = [];
    prims.forEach((p, i) => {
      const id = `${prefix}${i + 1}`;
      switch (p.type) {
        case "line": {
          const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
          if (!(len > 0) || len < minLine)
            break;
          const a = [px(p.a[0]), px(p.a[1])];
          const b = [px(p.b[0]), px(p.b[1])];
          out.push({
            ...base(id, "line"),
            startPoint: a,
            endPoint: b,
            position: a,
            attrs: graphicAttrs(p, false, opts)
          });
          break;
        }
        case "rect": {
          const w = p.max[0] - p.min[0];
          const h = p.max[1] - p.min[1];
          if (!(w > 0) || !(h > 0))
            break;
          out.push({
            ...base(id, "rect"),
            position: [px(p.min[0]), px(p.min[1])],
            size: [px(w), px(h)],
            attrs: graphicAttrs(p, !!p.fill, opts)
          });
          break;
        }
        case "circle": {
          if (!(p.r > 0))
            break;
          out.push({
            ...base(id, "circle"),
            center: [px(p.c[0]), px(p.c[1])],
            radius: px(p.r),
            attrs: graphicAttrs(p, !!p.fill, opts)
          });
          break;
        }
        case "polyline": {
          if (p.pts.length < 2)
            break;
          out.push({
            ...base(id, p.closed ? "polygon" : "polyline"),
            points: p.pts.map(([x, y]) => [px(x), px(y)]),
            attrs: graphicAttrs(p, !!p.fill, opts)
          });
          break;
        }
        case "text": {
          const size = p.size || 2.5;
          const fontPx = Number((size * EA_FONT_MM_TO_PX).toFixed(6));
          const color = p.color ? rgb2(p.color) : "#000000";
          for (const line of textLines(id, p.text ?? "", p.pos, size, p.angle)) {
            const position = [px(line.x), px(line.y)];
            out.push({
              ...base(line.id, "text", HIDE_LAYER),
              text: line.text,
              position,
              transform: textTransform(line.rotation, position),
              isDxfText: true,
              autoWrap: false,
              attrs: {
                fontFamily: EA_TEXT_FONT_FAMILY,
                fontSize: `${fontPx}px`,
                lineHeight: "1",
                color,
                fontWeight: "normal",
                fontStyle: "normal",
                textDecoration: "none",
                textAlign: textAlignH(p.anchor),
                anchor: "flex-end"
              },
              wrapperAttrs: { ...TEXT_WRAPPER_ATTRS },
              borderAttrs: { stroke: "none", fill: "none" },
              dxfTextAlign: { h: textAlignH(p.anchor), v: "flex-end" }
            });
          }
          break;
        }
      }
    });
    return out;
  }
  function productShapesToSvgGroup(shapes) {
    const mm = (v) => Number((v / EA_MM_TO_PX).toFixed(6));
    const parts = [];
    for (const s of shapes) {
      const a = s.attrs ?? {};
      const dash = String(a["stroke-dasharray"] ?? "none");
      const dashMm = dash === "none" ? dash : dash.split(",").map((n2) => mm(Number(n2))).join(",");
      const paint2 = ` stroke="${a.stroke ?? "#0000ff"}" stroke-width="${mm(Number(a["stroke-width"] ?? EA_MM_TO_PX * 0.25))}" stroke-dasharray="${dashMm}" stroke-linecap="${a["stroke-linecap"] ?? "round"}" fill="${a.fill ?? "none"}"`;
      switch (s.type) {
        case "line": {
          const [x1, y1] = s.startPoint ?? [0, 0];
          const [x2, y2] = s.endPoint ?? [0, 0];
          parts.push(`<line x1="${mm(x1)}" y1="${mm(y1)}" x2="${mm(x2)}" y2="${mm(y2)}"${paint2}/>`);
          break;
        }
        case "rect": {
          const [x, y] = s.position ?? [0, 0];
          const [w, h] = s.size ?? [0, 0];
          parts.push(`<rect x="${mm(x)}" y="${mm(y)}" width="${mm(w)}" height="${mm(h)}"${paint2}/>`);
          break;
        }
        case "circle": {
          const [cx, cy] = s.center ?? [0, 0];
          parts.push(`<circle cx="${mm(cx)}" cy="${mm(cy)}" r="${mm(s.radius ?? 0)}"${paint2}/>`);
          break;
        }
        case "polyline":
        case "polygon": {
          const pts = (s.points ?? []).map(([x, y]) => `${mm(x)},${mm(y)}`).join(" ");
          parts.push(`<${s.type} points="${pts}"${paint2}/>`);
          break;
        }
        case "text": {
          const [x, y] = s.position ?? [0, 0];
          const transform = rotationAttribute(s.transform.rotate, mm(x), mm(y));
          const ta = s.attrs ?? {};
          const fontPx = Number.parseFloat(String(ta.fontSize ?? "18.75px")) || 18.75;
          const fontMm = Number((fontPx / EA_FONT_MM_TO_PX).toFixed(6));
          const h = String(ta.textAlign ?? "left");
          const anchor = h === "center" ? "middle" : h === "right" ? "end" : "start";
          parts.push(`<text x="${mm(x)}" y="${mm(y)}" font-size="${fontMm}" text-anchor="${anchor}"${transform} fill="${ta.color ?? "#000000"}">${escapeText(s.text ?? "")}</text>`);
          break;
        }
      }
    }
    return `<g group-type="graph">${parts.join("")}</g>`;
  }
  function escapeText(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // packages/ads-mapper/dist/content.js
  var SYMBOL_CANVAS_MM = [224, 160];
  var PAGE_CANVAS_MM = [420, 297];
  function shapesPayload(shapes) {
    const payload = { shapes };
    return JSON.stringify(payload);
  }
  function contentPayload(content) {
    return JSON.stringify(content);
  }
  function pinShape(id, pinId, xMm, yMm, index, desc) {
    return {
      id,
      type: "pin",
      // 中心点由 position 提供（XKe 首选），svg 用 circle 便于人读
      svg: `<circle cx="${round(xMm)}" cy="${round(yMm)}" r="0.5" stroke="#0000ff" stroke-width="0.25" fill="none"/>`,
      position: [xMm, yMm],
      pinId,
      index,
      desc,
      indexOffset: [5, -5],
      descOffset: [5, -15]
    };
  }
  function round(v) {
    return Number.isFinite(v) ? String(Number(v.toFixed(6))) : "0";
  }
  function contentPin(pinId, xMm, yMm, index, desc, centerMm) {
    return {
      id: pinId,
      type: "none",
      index,
      desc,
      rotation: 0,
      direction: "",
      offset: [xMm - centerMm[0], yMm - centerMm[1]]
    };
  }
  function pinTexts(pins, centerMm) {
    const out = [];
    for (const p of pins) {
      out.push({
        id: `${p.id}_index`,
        offset: [p.x + 1 - centerMm[0], p.y - 1 - centerMm[1]],
        size: [Math.max(2, String(p.index).length * 1.6), 3.24],
        pinId: p.pinId,
        rotation: 0,
        type: "index",
        value: p.index
      });
      out.push({
        id: `${p.id}_desc`,
        offset: [p.x + 1 - centerMm[0], p.y - 3 - centerMm[1]],
        size: [14, 2.34],
        pinId: p.pinId,
        rotation: 0,
        type: "desc",
        value: p.desc
      });
    }
    return out;
  }
  function symbolVariant(v, name, repType, idPrefix) {
    const symbol = v.symbol;
    if (!symbol?.prims?.length)
      return null;
    const geo = symbolToEaShapes(symbol, { prefix: `${idPrefix}g` });
    if (!geo)
      return null;
    const canvas = repType === "1" ? SYMBOL_CANVAS_MM : PAGE_CANVAS_MM;
    const center = [canvas[0] / 2, canvas[1] / 2];
    const dx = center[0] - geo.width / 2;
    const dy = center[1] - geo.height / 2;
    const shapes = geo.shapes.map((s) => shiftShape(s, dx, dy));
    const records = devicePins(v);
    const pins = geo.pins.map((p, i) => ({
      id: `${idPrefix}p${i + 1}`,
      pinId: i + 1,
      x: p.x + dx,
      y: p.y + dy,
      index: p.label || String(i + 1),
      desc: records?.[i].description || p.description || p.label || `\u8FDE\u63A5\u70B9\u63CF\u8FF0[${i + 1}]`
    }));
    const pinShapes = pins.map((p) => pinShape(p.id, p.pinId, p.x, p.y, p.index, p.desc));
    const allShapes = [...shapes, ...pinShapes];
    const content = {
      offset: [-geo.width / 2, -geo.height / 2],
      // shapes 已在画布内居中，预览与编辑坐标必须完全一致。
      symbol: shapesToSvgGroup(shapes),
      pins: pins.map((p) => contentPin(p.pinId, p.x, p.y, p.index, p.desc, center)),
      pinTexts: pinTexts(pins, center),
      markLetter: symbol.letter || void 0,
      featureCategoryName: ""
    };
    return {
      variant: {
        name,
        type: name,
        representationType: repType,
        content: contentPayload(content),
        shapes: shapesPayload(allShapes),
        description: v.description || void 0
      },
      width: geo.width,
      height: geo.height,
      pinCount: pins.length,
      renderedPrimCount: geo.renderedPrimCount
    };
  }
  function shiftShape(s, dx, dy) {
    if (dx === 0 && dy === 0)
      return s;
    const svg = shiftSvgCoords(s.svg, dx, dy);
    const out = { ...s, svg };
    if (Array.isArray(s.position))
      out.position = [s.position[0] + dx, s.position[1] + dy];
    return out;
  }
  function shiftSvgCoords(svg, dx, dy) {
    if (dx === 0 && dy === 0)
      return svg;
    let out = svg;
    for (const k of ["x", "x1", "x2", "cx"])
      out = shiftAttrOn(out, k, dx);
    for (const k of ["y", "y1", "y2", "cy"])
      out = shiftAttrOn(out, k, dy);
    out = out.replace(/transform="rotate\(([-\d.e+]+) ([-\d.e+]+) ([-\d.e+]+)\)"/g, (_m, angle, x, y) => `transform="rotate(${angle} ${round(Number(x) + dx)} ${round(Number(y) + dy)})"`);
    out = out.replace(/points="([^"]*)"/g, (_m, pts) => {
      const shifted = pts.trim().split(/\s+/).map((pair) => {
        const [x, y] = pair.split(",").map(Number);
        if (!Number.isFinite(x) || !Number.isFinite(y))
          return pair;
        return `${round(x + dx)},${round(y + dy)}`;
      }).join(" ");
      return `points="${shifted}"`;
    });
    return out;
  }
  function shiftAttrOn(svg, name, d) {
    return svg.replace(new RegExp(`(\\s)${name}="([-\\d.e+]+)"`, "g"), (_m, sp, v) => `${sp}${name}="${round(Number(v) + d)}"`);
  }
  function layoutVariantFromModel(model, name, idPrefix) {
    if (!model?.prims?.length || !(model.width > 0) || !(model.height > 0))
      return null;
    const canvas = PAGE_CANVAS_MM;
    const center = [canvas[0] / 2, canvas[1] / 2];
    const b = prim2dBounds(model.prims);
    const bw = b ? b.maxX - b.minX : model.width;
    const bh = b ? b.maxY - b.minY : model.height;
    if (!(bw > 0) || !(bh > 0))
      return null;
    const dx = center[0] - bw / 2 - (b ? b.minX : 0);
    const dy = center[1] - bh / 2 - (b ? b.minY : 0);
    const shifted = shiftPrim2d(model.prims, dx, dy);
    const shapes = prim2dToProductShapes(shifted, { prefix: `${idPrefix}g` });
    if (!shapes.length)
      return null;
    const content = {
      // content 仍写 mm：`aX` 对 content 的 ×5 与 shapes 形态无关。
      offset: [-bw / 2, -bh / 2],
      symbol: productShapesToSvgGroup(shapes),
      pins: [],
      featureCategoryName: ""
    };
    return {
      variant: {
        name,
        type: name,
        representationType: "10",
        content: contentPayload(content),
        shapes: JSON.stringify({ shapes })
      },
      width: bw,
      height: bh,
      pinCount: 0
    };
  }
  function shiftPrim2d(prims, dx, dy) {
    if (dx === 0 && dy === 0)
      return prims;
    const mv = (p) => [p[0] + dx, p[1] + dy];
    return prims.map((p) => {
      switch (p.type) {
        case "line":
          return { ...p, a: mv(p.a), b: mv(p.b) };
        case "rect":
          return { ...p, min: mv(p.min), max: mv(p.max) };
        case "circle":
          return { ...p, c: mv(p.c) };
        case "polyline":
          return { ...p, pts: p.pts.map(mv) };
        case "text":
          return { ...p, pos: mv(p.pos) };
      }
    });
  }
  function pictureVariant(dataUrl, name = "A") {
    const content = {
      offset: [-79, -80],
      // -395/5, -400/5（mm，与平台 _de 一致）
      symbol: `<g group-type="graph"><image width="160" height="160" x="0" y="0" preserveAspectRatio="xMidYMid" xlink:href="${dataUrl}"/></g>`,
      pins: [],
      featureCategoryName: ""
    };
    return {
      name,
      type: name,
      representationType: "11",
      content: contentPayload(content),
      shapes: shapesPayload([])
    };
  }
  function assetBytes(data) {
    if (data == null)
      return new Uint8Array(0);
    if (data instanceof Uint8Array)
      return data;
    if (Array.isArray(data))
      return Uint8Array.from(data);
    const s = data.trim();
    if (!s)
      return new Uint8Array(0);
    if (typeof Buffer !== "undefined")
      return new Uint8Array(Buffer.from(s, "base64"));
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++)
      out[i] = bin.charCodeAt(i);
    return out;
  }
  function toDataUrl(bytes, mime) {
    if (typeof bytes === "string") {
      const s = bytes.trim();
      if (s.startsWith("data:"))
        return s;
      return `data:${mime};base64,${s}`;
    }
    const u8 = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
    let b64;
    if (typeof Buffer !== "undefined")
      b64 = Buffer.from(u8).toString("base64");
    else {
      let bin = "";
      for (const b of u8)
        bin += String.fromCharCode(b);
      b64 = btoa(bin);
    }
    return `data:${mime};base64,${b64}`;
  }
  function textShape(id, xMm, yMm, text, sizeMm = 2.5) {
    return {
      id,
      type: "text",
      svg: `<text x="${round(xMm)}" y="${round(yMm)}" font-size="${round(sizeMm)}" fill="#000000">${escapeXml(text)}</text>`
    };
  }

  // packages/ads-mapper/dist/representation.js
  var EPLAN_FUNC_TYPE = {
    MULTI_LINE: 1,
    SINGLE_LINE: 2,
    PAIR_CROSS_REFERENCE: 3,
    OVERVIEW: 4,
    GRAPHIC: 5,
    PANEL_LAYOUT: 6,
    PI_DIAGRAM: 7,
    MULTI_LINE_FLUID: 8,
    TOPOLOGY: 9,
    MOUNTING_3D: 10,
    FUNCTIONAL: 11,
    PRE_PLANNING: 12
  };
  var ADS_REP_CODE = {
    MULTI_LINE: 1,
    OVERVIEW: 2,
    PAIR_CROSS_REFERENCE: 3,
    SINGLE_LINE: 4,
    TOPOLOGY: 5,
    PI_DIAGRAM: 6,
    FUNCTIONAL: 7,
    PRE_PLANNING: 8,
    GRAPHIC: 9,
    D2_LAYOUT: 10,
    PICTURE: 11
  };
  var SCHEMATIC_MACRO_REPS = ["Multi-line", "Single-line", "Overview"];
  var EPLAN_TO_MACRO_REP = {
    [EPLAN_FUNC_TYPE.MULTI_LINE]: "Multi-line",
    [EPLAN_FUNC_TYPE.SINGLE_LINE]: "Single-line",
    [EPLAN_FUNC_TYPE.OVERVIEW]: "Overview",
    [EPLAN_FUNC_TYPE.PANEL_LAYOUT]: "D2_layout"
  };
  var MACRO_REP_TO_CODE = {
    "Multi-line": ADS_REP_CODE.MULTI_LINE,
    Overview: ADS_REP_CODE.OVERVIEW,
    "Single-line": ADS_REP_CODE.SINGLE_LINE,
    D2_layout: ADS_REP_CODE.D2_LAYOUT
  };
  var MACRO_REP_ZH = {
    "Multi-line": "\u591A\u7EBF",
    Overview: "\u603B\u89C8",
    "Single-line": "\u5355\u7EBF",
    D2_layout: "2D\u5E03\u5C40"
  };
  function macroRepFromEplanFuncType(ft) {
    if (ft == null)
      return null;
    return EPLAN_TO_MACRO_REP[ft] ?? null;
  }
  function repCodeFromMacroRep(rep) {
    return MACRO_REP_TO_CODE[rep];
  }
  function repCodeFromEplanFuncType(ft) {
    const rep = macroRepFromEplanFuncType(ft);
    return rep ? MACRO_REP_TO_CODE[rep] : null;
  }
  function macroRepZh(rep) {
    return MACRO_REP_ZH[rep];
  }
  function isSchematicRep(rep) {
    return SCHEMATIC_MACRO_REPS.includes(rep);
  }
  function macroVariantLetter(variantId2) {
    if (variantId2 == null || !Number.isInteger(variantId2) || variantId2 < 0 || variantId2 > 25) {
      return null;
    }
    return String.fromCharCode(65 + variantId2);
  }
  function macroVariantKey(rep, variantLetterValue) {
    return `${rep}|${variantLetterValue.toUpperCase()}`;
  }

  // packages/ads-mapper/dist/feature-map-data.js
  var KIND_TARGETS = {
    "Coil": {
      "featureDefinition": "\u7EBF\u5708,\u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5E38\u89C4"
      ],
      "symbolName": "KP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3511,
      "symbolId": 327,
      "leaf": true,
      "approximate": false
    },
    "MainContact": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9"
      ],
      "symbolName": "SL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3437,
      "symbolId": 397,
      "leaf": true,
      "approximate": false
    },
    "MainContacts3": {
      "featureDefinition": "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "symbolName": "SL3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3551,
      "symbolId": 417,
      "leaf": true,
      "approximate": false
    },
    "MainContacts4": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u56DB\u6781\u5F00\u5173/\u6309\u94AE\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "symbolName": "Q4_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "symbolId": 885,
      "leaf": true,
      "approximate": true
    },
    "No": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "symbolName": "O_EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "symbolId": 395,
      "leaf": true,
      "approximate": false
    },
    "Nc": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "symbolName": "O",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "symbolId": 419,
      "leaf": true,
      "approximate": false
    },
    "Changeover": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "symbolName": "W2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "symbolId": 454,
      "leaf": true,
      "approximate": false
    },
    "NoOnDelay": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6"
      ],
      "symbolName": "SSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3545,
      "symbolId": 406,
      "leaf": true,
      "approximate": false
    },
    "NcOnDelay": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6"
      ],
      "symbolName": "OSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3568,
      "symbolId": 428,
      "leaf": true,
      "approximate": false
    },
    "NoOffDelay": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"
      ],
      "symbolName": "SOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3536,
      "symbolId": 402,
      "leaf": true,
      "approximate": false
    },
    "NcOffDelay": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"
      ],
      "symbolName": "OOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3559,
      "symbolId": 424,
      "leaf": true,
      "approximate": false
    },
    "PushbuttonNo": {
      "featureDefinition": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "symbolName": "SSA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "symbolId": 743,
      "leaf": true,
      "approximate": false
    },
    "PushbuttonNc": {
      "featureDefinition": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9"
      ],
      "symbolName": "SOA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "symbolId": 781,
      "leaf": true,
      "approximate": false
    },
    "SwitchNo": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "symbolName": "BSD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "symbolId": 729,
      "leaf": true,
      "approximate": false
    },
    "SwitchNc": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9"
      ],
      "symbolName": "SOTS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "symbolId": 739,
      "leaf": true,
      "approximate": false
    },
    "Disconnector3": {
      "featureDefinition": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u5B89\u5168\u5F00\u5173",
        "\u5B89\u5168\u5F00\u5173\uFF0C6\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u5B89\u5168\u5F00\u5173"
      ],
      "symbolName": "QL3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "symbolId": 684,
      "leaf": true,
      "approximate": false
    },
    "Sensor": {
      "featureDefinition": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u89C4",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "symbolName": "SSDS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3688,
      "symbolId": 922,
      "leaf": true,
      "approximate": false
    },
    "SensorNc": {
      "featureDefinition": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u89C4",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "symbolName": "SODS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3687,
      "symbolId": 920,
      "leaf": true,
      "approximate": false
    },
    "Transmitter": {
      "featureDefinition": "\u6D4B\u91CF\u53D8\u9001\u5668\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u9891\u5668",
        "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
        "\u6D4B\u91CF\u53D8\u9001\u5668\uFF0C\u53EF\u53D8"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4e3,
      "symbolId": 0,
      "leaf": true,
      "approximate": false
    },
    "Thermistor": {
      "featureDefinition": "\u6570\u5B57\u6E29\u5EA6\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u89C4",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6570\u5B57\u6E29\u5EA6\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3700,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "Breaker1": {
      "featureDefinition": "\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3210,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "Breaker2": {
      "featureDefinition": "\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3210,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "Breaker3": {
      "featureDefinition": "\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3210,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "Breaker4": {
      "featureDefinition": "\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3210,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "ResidualCurrent": {
      "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781"
      ],
      "symbolName": "FILS_02_01",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "symbolId": 651,
      "leaf": true,
      "approximate": false
    },
    "MotorProtection": {
      "featureDefinition": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781"
      ],
      "symbolName": "QL3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "symbolId": 524,
      "leaf": true,
      "approximate": false
    },
    "Overload": {
      "featureDefinition": "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "\u6563\u70ED\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
      ],
      "symbolName": "FT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3630,
      "symbolId": 649,
      "leaf": true,
      "approximate": false
    },
    "Fuse": {
      "featureDefinition": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u5355\u76F8\u5B89\u5168\u7194\u65AD\u5668",
        "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
      ],
      "symbolName": "FLTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "symbolId": 368,
      "leaf": true,
      "approximate": false
    },
    "Fuse3": {
      "featureDefinition": "\u4E09\u6781\u7194\u65AD\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u4E09\u6781\u65AD\u7194\u5668",
        "\u4E09\u6781\u7194\u65AD\u5668"
      ],
      "symbolName": "F3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3598,
      "symbolId": 497,
      "leaf": true,
      "approximate": false
    },
    "SurgeProtection": {
      "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u5355\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u907F\u96F7\u5668",
        "\u907F\u96F7\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u907F\u96F7\u5668\uFF0C\u5355\u6781"
      ],
      "symbolName": "USP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3642,
      "symbolId": 725,
      "leaf": true,
      "approximate": false
    },
    "Motor3": {
      "featureDefinition": "\u4E09\u76F8\u7535\u673A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u76F8\u7535\u673A"
      ],
      "symbolName": "M3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "symbolId": 530,
      "leaf": true,
      "approximate": false
    },
    "Motor1": {
      "featureDefinition": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE"
      ],
      "symbolName": "M2W",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3741,
      "symbolId": 1012,
      "leaf": true,
      "approximate": false
    },
    "MotorDc": {
      "featureDefinition": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u65E0PE\u548C\u7ED5\u7EC4\u7684\u7535\u673A,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE"
      ],
      "symbolName": "M2AIR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "symbolId": 528,
      "leaf": true,
      "approximate": false
    },
    "FrequencyConverter": {
      "featureDefinition": "\u53D8\u9891\u5668\uFF0C\u5E38\u89C4\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u9891\u5668",
        "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
        "\u53D8\u9891\u5668\uFF0C\u5E38\u89C4\uFF0C\u53EF\u53D8"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3995,
      "symbolId": 0,
      "leaf": true,
      "approximate": false
    },
    "SoftStarter": {
      "featureDefinition": "\u53D8\u9891\u5668\uFF0C\u5E38\u89C4\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u9891\u5668",
        "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
        "\u53D8\u9891\u5668\uFF0C\u5E38\u89C4\uFF0C\u53EF\u53D8"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3995,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "Heater": {
      "featureDefinition": "\u52A0\u70ED\u5668\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u52A0\u70ED\u5668",
        "\u52A0\u70ED\u5668\uFF0C\u53EF\u53D8",
        "\u52A0\u70ED\u5668\uFF0C\u5E26PE\uFF0C\u53EF\u53D8"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4131,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "SocketOutlet": {
      "featureDefinition": "\u63D2\u5EA7\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5EA7",
        "\u63D2\u5EA7\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5EA7\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "XU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3898,
      "symbolId": 1061,
      "leaf": true,
      "approximate": false
    },
    "Signal": {
      "featureDefinition": "\u706F\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u4FE1\u53F7\u706F",
        "\u706F\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u706F\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3670,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "Meter": {
      "featureDefinition": "\u6307\u793A\u4EEA\u8868\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u6307\u793A\u4EEA\u8868",
        "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6307\u793A\u4EEA\u8868\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3731,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "PowerSupply": {
      "featureDefinition": "\u6574\u6D41\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3174,
      "symbolId": 0,
      "leaf": false,
      "approximate": true
    },
    "Transformer": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE"
      ],
      "symbolName": "T11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3736,
      "symbolId": 987,
      "leaf": true,
      "approximate": false
    },
    "CurrentTransformer": {
      "featureDefinition": "\u53D8\u538B\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3172,
      "symbolId": 0,
      "leaf": false,
      "approximate": true
    },
    "Battery": {
      "featureDefinition": "\u7535\u538B\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u538B\u6E90\u548C\u53D1\u7535\u673A",
        "\u7535\u538B\u6E90"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3298,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "PvGenerator": {
      "featureDefinition": "\u53D1\u7535\u673A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u538B\u6E90\u548C\u53D1\u7535\u673A",
        "\u53D1\u7535\u673A"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3297,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "Terminal": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "X2_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "symbolId": 215,
      "leaf": true,
      "approximate": false
    },
    "PlcInput": {
      "featureDefinition": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5",
        "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "symbolName": "PLC_CBOX_CON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "symbolId": 315,
      "leaf": true,
      "approximate": false
    },
    "PlcOutput": {
      "featureDefinition": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5",
        "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "symbolName": "PLC_CBOX_CON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "symbolId": 315,
      "leaf": true,
      "approximate": false
    },
    "PlcAnalogInput": {
      "featureDefinition": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5",
        "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "symbolName": "PLC_CBOX_CON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "symbolId": 315,
      "leaf": true,
      "approximate": false
    },
    "PlcAnalogOutput": {
      "featureDefinition": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5",
        "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "symbolName": "PLC_CBOX_CON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "symbolId": 315,
      "leaf": true,
      "approximate": false
    },
    "Valve": {
      "featureDefinition": "\u9600\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u9600",
        "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u9600\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4098,
      "symbolId": 0,
      "leaf": true,
      "approximate": false
    },
    "Actuator": {
      "featureDefinition": "\u6267\u884C\u5668",
      "featurePath": [
        "\u6D41\u4F53",
        "\u6267\u884C\u5668\uFF0C\u52A0\u70ED\u5668\u548C\u70ED\u4EA4\u6362\u5668",
        "\u6267\u884C\u5668"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4211,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "DirectionalValve": {
      "featureDefinition": "\u9600\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u9600",
        "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u9600\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4098,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    },
    "Cylinder": {
      "featureDefinition": "\u6C14\u7F38",
      "featurePath": [
        "\u6D41\u4F53",
        "\u6267\u884C\u5668\uFF0C\u52A0\u70ED\u5668\u548C\u70ED\u4EA4\u6362\u5668",
        "\u6C14\u7F38"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4212,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "Pump": {
      "featureDefinition": "\u6CF5",
      "featurePath": [
        "\u6D41\u4F53",
        "\u6CF5\u548C\u538B\u529B\u589E\u5F3A\u5668",
        "\u6CF5"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4215,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "FluidComponent": {
      "featureDefinition": "\u6D41\u4F53",
      "featurePath": [
        "\u6D41\u4F53"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 4185,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    },
    "PlugPin": {
      "featureDefinition": "\u63D2\u9488\uFF0C\u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u9488\uFF0C\u5E38\u89C4"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3866,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    }
  };
  var KEYWORD_TARGETS = [
    {
      "id": "overunder",
      "keywords": [
        "\u8FC7\u6B20\u538B",
        "\u8FC7/\u6B20\u538B",
        "\u8FC7\u538B\u6B20\u538B",
        "over/undervoltage",
        "over and undervoltage",
        "over- and undervoltage",
        "overvoltage and undervoltage",
        "undervoltage and overvoltage",
        "over/under voltage",
        "\xFCberspannung und unterspannung",
        "\xFCber- und unterspannung"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9"
        ],
        "symbolName": "KUB",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3636,
        "symbolId": 659,
        "leaf": true,
        "approximate": true
      }
    },
    {
      "id": "shunt",
      "keywords": [
        "\u5206\u52B1",
        "shunt"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
          "\u7EBF\u5708",
          "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD"
        ],
        "symbolName": "K",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3435,
        "symbolId": 325,
        "leaf": true,
        "approximate": true
      }
    },
    {
      "id": "under",
      "keywords": [
        "\u6B20\u7535\u538B",
        "\u6B20\u538B",
        "undervoltage",
        "under voltage"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9"
        ],
        "symbolName": "KUN",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3637,
        "symbolId": 660,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "over",
      "keywords": [
        "\u8FC7\u7535\u538B",
        "\u8FC7\u538B",
        "overvoltage",
        "over voltage"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668",
          "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9"
        ],
        "symbolName": "KUB",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3636,
        "symbolId": 659,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "busbar",
      "keywords": [
        "\u6C47\u6D41\u6392",
        "\u6BCD\u6392",
        "\u6BCD\u7EBF",
        "busbar"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
          "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF\u5B9A\u4E49",
          "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF\u5B9A\u4E49",
          "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3770,
        "symbolId": 0,
        "leaf": true,
        "approximate": true
      }
    },
    {
      "id": "mech",
      "keywords": [
        "\u6302\u9501",
        "\u624B\u67C4\u9501\u5B9A",
        "\u9501\u5B9A\u673A\u6784",
        "\u65CB\u8F6C\u64CD\u4F5C\u624B\u67C4",
        "\u64CD\u4F5C\u624B\u67C4",
        "\u65CB\u8F6C\u624B\u67C4",
        "padlock",
        "padlocking",
        "handle lock",
        "locking mechanism",
        "rotary operating handle",
        "operating handle",
        "rotary handle",
        "drehantrieb",
        "h\xE4ngeschloss",
        "verriegelung"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u7CFB\u7EDF\u9644\u4EF6",
        "featurePath": [
          "\u673A\u68B0",
          "\u7CFB\u7EDF\u9644\u4EF6"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3622,
        "symbolId": 0,
        "leaf": false,
        "approximate": true
      }
    },
    {
      "id": "aux",
      "keywords": [
        "\u8F85\u52A9\u89E6\u70B9",
        "auxiliary contact"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
          "\u5E38\u5F00\u89E6\u70B9",
          "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
          "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
        ],
        "symbolName": "O_EL",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3543,
        "symbolId": 395,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "alarm",
      "keywords": [
        "\u6545\u969C\u4FE1\u53F7",
        "\u4FE1\u53F7\u89E6\u70B9",
        "\u62A5\u8B66\u89E6\u70B9",
        "fault signal",
        "signal contact",
        "alarm contact",
        "fault contact",
        "st\xF6rmeldung",
        "meldekontakt"
      ],
      "byPoleCount": {},
      "default": {
        "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
          "\u8F6C\u6362\u89E6\u70B9",
          "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
          "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
        ],
        "symbolName": "W2",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3582,
        "symbolId": 454,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "breaker",
      "keywords": [
        "\u5C0F\u578B\u65AD\u8DEF\u5668",
        "\u5FAE\u578B\u65AD\u8DEF\u5668",
        "\u65AD\u8DEF\u5668",
        "MCB",
        "circuit breaker"
      ],
      "byPoleCount": {
        "1": {
          "featureDefinition": "\u65AD\u8DEF\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u65AD\u8DEF\u5668"
          ],
          "symbolName": "",
          "symbolLibraryName": "",
          "featureId": 3210,
          "symbolId": 0,
          "leaf": false,
          "approximate": false
        },
        "2": {
          "featureDefinition": "\u65AD\u8DEF\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u65AD\u8DEF\u5668"
          ],
          "symbolName": "",
          "symbolLibraryName": "",
          "featureId": 3210,
          "symbolId": 0,
          "leaf": false,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u65AD\u8DEF\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u65AD\u8DEF\u5668"
          ],
          "symbolName": "",
          "symbolLibraryName": "",
          "featureId": 3210,
          "symbolId": 0,
          "leaf": false,
          "approximate": false
        },
        "4": {
          "featureDefinition": "\u65AD\u8DEF\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u65AD\u8DEF\u5668"
          ],
          "symbolName": "",
          "symbolLibraryName": "",
          "featureId": 3210,
          "symbolId": 0,
          "leaf": false,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u65AD\u8DEF\u5668",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u65AD\u8DEF\u5668"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3210,
        "symbolId": 0,
        "leaf": false,
        "approximate": false
      }
    },
    {
      "id": "rcd",
      "keywords": [
        "\u6F0F\u7535",
        "\u5269\u4F59\u7535\u6D41",
        "RCD",
        "RCBO"
      ],
      "byPoleCount": {
        "2": {
          "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781"
          ],
          "symbolName": "FILS_02_01",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3633,
          "symbolId": 651,
          "leaf": true,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E09\u6781",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E09\u6781"
          ],
          "symbolName": "",
          "symbolLibraryName": "",
          "featureId": 3634,
          "symbolId": 0,
          "leaf": true,
          "approximate": false
        },
        "4": {
          "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
            "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781"
          ],
          "symbolName": "FI_4_01",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3635,
          "symbolId": 656,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
          "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
          "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781"
        ],
        "symbolName": "FILS_02_01",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3633,
        "symbolId": 651,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "overload",
      "keywords": [
        "\u70ED\u8FC7\u8F7D",
        "\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "overload"
      ],
      "byPoleCount": {
        "1": {
          "featureDefinition": "\u5355\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
            "\u6563\u70ED\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
            "\u5355\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09"
          ],
          "symbolName": "FT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3628,
          "symbolId": 647,
          "leaf": true,
          "approximate": false
        },
        "2": {
          "featureDefinition": "\u4E24\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
            "\u6563\u70ED\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
            "\u4E24\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09"
          ],
          "symbolName": "FT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3629,
          "symbolId": 648,
          "leaf": true,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
            "\u6563\u70ED\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
            "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
          ],
          "symbolName": "FT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3630,
          "symbolId": 649,
          "leaf": true,
          "approximate": false
        },
        "4": {
          "featureDefinition": "\u56DB\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
            "\u6563\u70ED\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
            "\u56DB\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
          ],
          "symbolName": "FT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3631,
          "symbolId": 650,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
          "\u6563\u70ED\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
          "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
        ],
        "symbolName": "FT3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3630,
        "symbolId": 649,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "fuse",
      "keywords": [
        "\u7194\u65AD",
        "fuse"
      ],
      "byPoleCount": {
        "1": {
          "featureDefinition": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u7194\u65AD\u5668",
            "\u5355\u76F8\u5B89\u5168\u7194\u65AD\u5668",
            "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
          ],
          "symbolName": "FLTR1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3548,
          "symbolId": 368,
          "leaf": true,
          "approximate": false
        },
        "2": {
          "featureDefinition": "\u4E24\u6781\u7194\u65AD\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u7194\u65AD\u5668",
            "\u4E24\u6781\u65AD\u7194\u5668",
            "\u4E24\u6781\u7194\u65AD\u5668"
          ],
          "symbolName": "F2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3594,
          "symbolId": 489,
          "leaf": true,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u4E09\u6781\u7194\u65AD\u5668",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u7194\u65AD\u5668",
            "\u4E09\u6781\u65AD\u7194\u5668",
            "\u4E09\u6781\u7194\u65AD\u5668"
          ],
          "symbolName": "F3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3598,
          "symbolId": 497,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u7194\u65AD\u5668",
          "\u5355\u76F8\u5B89\u5168\u7194\u65AD\u5668",
          "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
        ],
        "symbolName": "FLTR1",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3548,
        "symbolId": 368,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "spd",
      "keywords": [
        "\u907F\u96F7",
        "\u6D6A\u6D8C",
        "surge",
        "SPD"
      ],
      "byPoleCount": {
        "1": {
          "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u5355\u6781",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u907F\u96F7\u5668",
            "\u907F\u96F7\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
            "\u907F\u96F7\u5668\uFF0C\u5355\u6781"
          ],
          "symbolName": "USP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3642,
          "symbolId": 725,
          "leaf": true,
          "approximate": false
        },
        "2": {
          "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u4E8C\u6781\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u907F\u96F7\u5668",
            "\u907F\u96F7\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
            "\u907F\u96F7\u5668\uFF0C\u4E8C\u6781\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
          ],
          "symbolName": "USP_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3645,
          "symbolId": 726,
          "leaf": true,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u4E09\u6781\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u907F\u96F7\u5668",
            "\u907F\u96F7\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
            "\u907F\u96F7\u5668\uFF0C\u4E09\u6781\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
          ],
          "symbolName": "USP_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3649,
          "symbolId": 727,
          "leaf": true,
          "approximate": false
        },
        "4": {
          "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u56DB\u6781\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u5B89\u5168\u8BBE\u5907",
            "\u907F\u96F7\u5668",
            "\u907F\u96F7\u5668\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
            "\u907F\u96F7\u5668\uFF0C\u56DB\u6781\uFF0C8\u4E2A\u8FDE\u63A5\u70B9"
          ],
          "symbolName": "USP_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3650,
          "symbolId": 728,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u5355\u6781",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u5B89\u5168\u8BBE\u5907",
          "\u907F\u96F7\u5668",
          "\u907F\u96F7\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
          "\u907F\u96F7\u5668\uFF0C\u5355\u6781"
        ],
        "symbolName": "USP",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3642,
        "symbolId": 725,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "terminal",
      "keywords": [
        "\u7AEF\u5B50",
        "terminal"
      ],
      "byPoleCount": {
        "1": {
          "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u7AEF\u5B50\u548C\u63D2\u5934",
            "\u7AEF\u5B50",
            "\u7AEF\u5B50,1\u4E2A\u8FDE\u63A5\u70B9",
            "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C1\u4E2A\u8FDE\u63A5\u70B9"
          ],
          "symbolName": "X1_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3447,
          "symbolId": 213,
          "leaf": true,
          "approximate": false
        },
        "2": {
          "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u7AEF\u5B50\u548C\u63D2\u5934",
            "\u7AEF\u5B50",
            "\u7AEF\u5B50,2\u4E2A\u8FDE\u63A5\u70B9",
            "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
          ],
          "symbolName": "X2_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3450,
          "symbolId": 215,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7AEF\u5B50\u548C\u63D2\u5934",
          "\u7AEF\u5B50",
          "\u7AEF\u5B50,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
        ],
        "symbolName": "X2_NB",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3450,
        "symbolId": 215,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "motor",
      "keywords": [
        "\u7535\u673A",
        "motor"
      ],
      "byPoleCount": {
        "2": {
          "featureDefinition": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
            "\u7535\u673A",
            "\u65E0PE\u548C\u7ED5\u7EC4\u7684\u7535\u673A,2\u4E2A\u8FDE\u63A5\u70B9",
            "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE"
          ],
          "symbolName": "M2AIR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3616,
          "symbolId": 528,
          "leaf": true,
          "approximate": false
        },
        "3": {
          "featureDefinition": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
            "\u7535\u673A",
            "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
            "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE"
          ],
          "symbolName": "M2W",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3741,
          "symbolId": 1012,
          "leaf": true,
          "approximate": false
        },
        "4": {
          "featureDefinition": "\u4E09\u76F8\u7535\u673A",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
            "\u7535\u673A",
            "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
            "\u4E09\u76F8\u7535\u673A"
          ],
          "symbolName": "M3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3618,
          "symbolId": 530,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u4E09\u76F8\u7535\u673A",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
          "\u7535\u673A",
          "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
          "\u4E09\u76F8\u7535\u673A"
        ],
        "symbolName": "M3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3618,
        "symbolId": 530,
        "leaf": true,
        "approximate": false
      }
    },
    {
      "id": "contactor",
      "keywords": [
        "\u63A5\u89E6\u5668",
        "contactor"
      ],
      "byPoleCount": {
        "3": {
          "featureDefinition": "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
          "featurePath": [
            "\u7535\u6C14\u5DE5\u7A0B",
            "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
            "\u5E38\u5F00\u89E6\u70B9",
            "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
            "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9"
          ],
          "symbolName": "SL3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "featureId": 3551,
          "symbolId": 417,
          "leaf": true,
          "approximate": false
        }
      },
      "default": {
        "featureDefinition": "\u7EBF\u5708,\u5E38\u89C4",
        "featurePath": [
          "\u7535\u6C14\u5DE5\u7A0B",
          "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
          "\u7EBF\u5708",
          "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
          "\u7EBF\u5708,\u5E38\u89C4"
        ],
        "symbolName": "KP",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3511,
        "symbolId": 327,
        "leaf": true,
        "approximate": false
      }
    }
  ];

  // packages/ads-mapper/dist/pin-codes.js
  var norm = (pins) => pins.map((p) => String(p ?? "").trim()).filter(Boolean);
  var key = (pins) => norm(pins).join(" ");
  var EXACT = {
    "A1 A2": "coil",
    "13 14": "no",
    "23 24": "no",
    "33 34": "no",
    "43 44": "no",
    "53 54": "no",
    "63 64": "no",
    "21 22": "nc",
    "31 32": "nc",
    "41 42": "nc",
    "51 52": "nc",
    "61 62": "nc",
    "11 12 14": "co",
    "21 22 24": "co",
    "11 12": "nc",
    "11 14": "no",
    "95 96": "overloadNc",
    "97 98": "overloadNo",
    "1 2": "main",
    "3 4": "main",
    "5 6": "main",
    "7 8": "main",
    "1 2 3 4": "main",
    "1 2 3 4 5 6": "main",
    "1 2 3 4 5 6 7 8": "main",
    N: "neutral",
    "N.": "neutral",
    PE: "pe"
  };
  function pinSemantics(pins) {
    const ps = norm(pins);
    if (!ps.length)
      return null;
    const exact = EXACT[key(ps)];
    if (exact)
      return { kind: exact, via: "exact", pins: ps };
    if (ps.length === 2 && ps.every((p) => /^\d{2}$/.test(p))) {
      const [a, b] = ps.map(Number);
      if (Math.floor(a / 10) === Math.floor(b / 10)) {
        const la = a % 10;
        const lb = b % 10;
        if (la === 1 && lb === 2)
          return { kind: "nc", via: "suffix", pins: ps };
        if (la === 3 && lb === 4)
          return { kind: "no", via: "suffix", pins: ps };
      }
    }
    if (ps.length === 3 && ps.every((p) => /^\d{2}$/.test(p))) {
      const ns = ps.map(Number);
      const tens = new Set(ns.map((n2) => Math.floor(n2 / 10)));
      const units = ns.map((n2) => n2 % 10).sort((x, y) => x - y);
      if (tens.size === 1 && units.join(",") === "1,2,4")
        return { kind: "co", via: "suffix", pins: ps };
    }
    return null;
  }
  function declaredContacts(text) {
    const s = String(text ?? "");
    const re = /(\d+)\s*(NO|NC)\b/gi;
    const order = [];
    let no2 = 0;
    let nc2 = 0;
    let m;
    while (m = re.exec(s)) {
      const n2 = Number(m[1]);
      const k = m[2].toUpperCase() === "NO" ? "no" : "nc";
      if (!Number.isFinite(n2) || n2 <= 0)
        continue;
      if (k === "no")
        no2 += n2;
      else
        nc2 += n2;
      for (let i = 0; i < n2; i++)
        order.push(k);
    }
    if (!no2 && !nc2)
      return null;
    return { no: no2, nc: nc2, order };
  }
  function auxPinGroups(decl) {
    const out = [];
    let noIdx = 1;
    let ncIdx = 2;
    for (const k of decl.order) {
      if (k === "no") {
        out.push([`${noIdx}3`, `${noIdx}4`]);
        noIdx++;
      } else {
        out.push([`${ncIdx}1`, `${ncIdx}2`]);
        ncIdx++;
      }
      if (noIdx > 9 || ncIdx > 9)
        break;
    }
    return out;
  }

  // packages/ads-mapper/dist/feature-map.js
  var SYSTEM_SYMBOL_LIBRARIES = {
    IEC: "IEC_SYS_Symbol",
    SPECIAL: "SPECIAL",
    GRAPHICS: "GRAPHICS",
    PNE: "PNE1_ACE"
  };
  var FN_KIND_TARGETS = KIND_TARGETS;
  var KEYWORD_RULES = KEYWORD_TARGETS.map((r) => ({
    id: r.id,
    keywords: r.keywords,
    byPoleCount: Object.fromEntries(Object.entries(r.byPoleCount).map(([p, t]) => [Number(p), t])),
    default: r.default
  }));
  var BLACK_BOX_UNAVAILABLE = true;
  var PIN_KIND_NAMES = {
    no: "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
    nc: "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
    co: "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
    coil: "\u7EBF\u5708,\u5E38\u89C4",
    overloadNc: "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
    overloadNo: "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
  };
  var PIN_TARGETS = (() => {
    const byName = /* @__PURE__ */ new Map();
    for (const t of Object.values(KIND_TARGETS))
      byName.set(t.featureDefinition, t);
    for (const r of KEYWORD_TARGETS) {
      byName.set(r.default.featureDefinition, r.default);
      for (const t of Object.values(r.byPoleCount))
        byName.set(t.featureDefinition, t);
    }
    const out = {};
    for (const [k, name] of Object.entries(PIN_KIND_NAMES)) {
      const t = byName.get(name);
      if (t)
        out[k] = t;
    }
    return out;
  })();
  function inferFeature(ctx) {
    const kind = ctx.kind ?? "";
    if (kind && kind !== "Generic" && FN_KIND_TARGETS[kind]) {
      const target = FN_KIND_TARGETS[kind];
      return { target, via: "kind", approximate: target.approximate === true };
    }
    if (ctx.pins?.length) {
      const sem = pinSemantics(ctx.pins);
      const t = sem ? PIN_TARGETS[sem.kind] : void 0;
      if (t)
        return { target: t, via: "pin", approximate: t.approximate === true };
    }
    const text = ctx.text.toLowerCase();
    for (const rule of KEYWORD_RULES) {
      if (!rule.keywords.some((k) => text.includes(k.toLowerCase())))
        continue;
      const target = rule.byPoleCount?.[ctx.poleCount] ?? rule.default;
      return { target, via: "keyword", approximate: target.approximate === true };
    }
    return { target: null, via: "none", approximate: false };
  }
  function poleCountFromPins(pins) {
    const numeric = pins.filter((p) => /^\d+$/.test(p.trim()));
    if (numeric.length >= 2)
      return Math.max(1, Math.min(4, Math.floor(numeric.length / 2)));
    const hasN = pins.some((p) => /^N\.?$/i.test(p.trim()));
    return hasN ? 1 : Math.max(1, Math.min(4, pins.length));
  }
  function isNameUnique(name, allNames) {
    return allNames.filter((n2) => n2 === name).length === 1;
  }

  // packages/ads-mapper/dist/macro-map-data.js
  var MACRO_TARGETS = {
    "2986": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u4E09\u6781\u5F00\u5173/\u6309\u94AE\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "Q1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 877,
          "variant": "A"
        },
        {
          "symbolName": "Q3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 878,
          "variant": "A"
        },
        {
          "symbolName": "Q3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 879,
          "variant": "A"
        },
        {
          "symbolName": "QL3_6",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 880,
          "variant": "A"
        },
        {
          "symbolName": "QL3_7ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 881,
          "variant": "A"
        },
        {
          "symbolName": "QLTR3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 882,
          "variant": "A"
        },
        {
          "symbolName": "QTR3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 883,
          "variant": "A"
        },
        {
          "symbolName": "QTR3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 884,
          "variant": "A"
        },
        {
          "symbolName": "QTR4_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 890,
          "variant": "A"
        }
      ]
    },
    "3382": {
      "featureDefinition": "\u7535\u4F4D\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7279\u6B8A\u7B26\u53F7",
        "\u7279\u6B8A",
        "\u7535\u4F4D",
        "\u7535\u4F4D\u8FDE\u63A5\u70B9",
        "\u7535\u4F4D\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "PCP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 137,
          "variant": "A"
        }
      ]
    },
    "3389": {
      "featureDefinition": "2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7279\u6B8A\u7B26\u53F7",
        "\u7279\u6B8A",
        "\u4E2D\u65AD\u70B9",
        "\u4E2D\u65AD\u70B9",
        "2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 7,
      "symbols": [
        {
          "symbolName": "BP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 138,
          "variant": "A"
        }
      ]
    },
    "3420": {
      "featureDefinition": "\u8BBE\u5907\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 3,
      "symbols": [
        {
          "symbolName": "DCP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 160,
          "variant": "A"
        }
      ]
    },
    "3421": {
      "featureDefinition": "\u8BBE\u5907\u8FDE\u63A5\u70B9,2 \u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9,2 \u4E2A\u8FDE\u63A5\u70B9",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9,2 \u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "DCP2",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 161,
          "variant": "A"
        }
      ]
    },
    "3424": {
      "featureDefinition": "\u6BCD\u7EBF\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u6BCD\u7EBF",
        "\u6BCD\u7EBF\u8FDE\u63A5\u70B9",
        "\u6BCD\u7EBF\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "BCP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 162,
          "variant": "A"
        }
      ]
    },
    "3429": {
      "featureDefinition": "\u82AF\u7EBF/\u5BFC\u7EBF",
      "featurePath": [
        "\u7279\u6B8A\u7B26\u53F7",
        "\u7279\u6B8A",
        "\u8FDE\u63A5",
        "\u8FDE\u63A5\u5B9A\u4E49\u70B9",
        "\u82AF\u7EBF/\u5BFC\u7EBF"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "CDP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 176,
          "variant": "A"
        }
      ]
    },
    "3431": {
      "featureDefinition": "\u7535\u4F4D\u5B9A\u4E49\u70B9",
      "featurePath": [
        "\u7279\u6B8A\u7B26\u53F7",
        "\u7279\u6B8A",
        "\u7535\u4F4D",
        "\u7535\u4F4D\u5B9A\u4E49\u70B9",
        "\u7535\u4F4D\u5B9A\u4E49\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "PDP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 166,
          "variant": "A"
        }
      ]
    },
    "3435": {
      "featureDefinition": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "K",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 325,
          "variant": "A"
        },
        {
          "symbolName": "KRES",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 338,
          "variant": "A"
        },
        {
          "symbolName": "KS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 340,
          "variant": "A"
        },
        {
          "symbolName": "KS2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 341,
          "variant": "A"
        },
        {
          "symbolName": "KST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 342,
          "variant": "A"
        },
        {
          "symbolName": " KWU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 372,
          "variant": "A"
        }
      ]
    },
    "3437": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 397,
          "variant": "A"
        },
        {
          "symbolName": "SLA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 398,
          "variant": "A"
        },
        {
          "symbolName": "SL-EL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 399,
          "variant": "A"
        }
      ]
    },
    "3447": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,1\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C1\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X1_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 213,
          "variant": "A"
        }
      ]
    },
    "3448": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C1\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X1_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 214,
          "variant": "A"
        }
      ]
    },
    "3450": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X2_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 215,
          "variant": "A"
        },
        {
          "symbolName": "XF",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 216,
          "variant": "A"
        },
        {
          "symbolName": "XFD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 217,
          "variant": "A"
        },
        {
          "symbolName": "XTR1_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 218,
          "variant": "A"
        },
        {
          "symbolName": "XTR2_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 219,
          "variant": "A"
        },
        {
          "symbolName": "XTR_SCH",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 220,
          "variant": "A"
        }
      ]
    },
    "3451": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 194,
          "variant": "A"
        },
        {
          "symbolName": "X2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 221,
          "variant": "A"
        },
        {
          "symbolName": "X2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 223,
          "variant": "A"
        },
        {
          "symbolName": "X2_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 224,
          "variant": "A"
        },
        {
          "symbolName": "X2_BU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 225,
          "variant": "A"
        },
        {
          "symbolName": "X2_BU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 226,
          "variant": "A"
        },
        {
          "symbolName": "X2_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 227,
          "variant": "A"
        },
        {
          "symbolName": "X2_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 228,
          "variant": "A"
        },
        {
          "symbolName": "X2_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 229,
          "variant": "A"
        },
        {
          "symbolName": "X2_ST2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 230,
          "variant": "A"
        },
        {
          "symbolName": "X2_STBU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 231,
          "variant": "A"
        },
        {
          "symbolName": "X2_STBU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 232,
          "variant": "A"
        },
        {
          "symbolName": "X3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 233,
          "variant": "A"
        },
        {
          "symbolName": "X3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 234,
          "variant": "A"
        },
        {
          "symbolName": "X4_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 235,
          "variant": "A"
        },
        {
          "symbolName": "X4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 236,
          "variant": "A"
        },
        {
          "symbolName": "XTR3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 237,
          "variant": "A"
        }
      ]
    },
    "3453": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X3_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 238,
          "variant": "A"
        }
      ]
    },
    "3455": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X3_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 239,
          "variant": "A"
        },
        {
          "symbolName": "X3_BU1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 240,
          "variant": "A"
        },
        {
          "symbolName": "X3_BU12",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 241,
          "variant": "A"
        },
        {
          "symbolName": "X3_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 242,
          "variant": "A"
        },
        {
          "symbolName": "X3_ST1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 243,
          "variant": "A"
        },
        {
          "symbolName": "X3_ST12",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 244,
          "variant": "A"
        }
      ]
    },
    "3457": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X4_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 245,
          "variant": "A"
        },
        {
          "symbolName": "X4_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 246,
          "variant": "A"
        }
      ]
    },
    "3459": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X3_BU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 247,
          "variant": "A"
        },
        {
          "symbolName": "X3_BU22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 248,
          "variant": "A"
        },
        {
          "symbolName": "X3_ST2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 249,
          "variant": "A"
        },
        {
          "symbolName": "X3_ST22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 250,
          "variant": "A"
        },
        {
          "symbolName": "X3_STBU1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251,
          "variant": "A"
        },
        {
          "symbolName": "X3_STBU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 252,
          "variant": "A"
        },
        {
          "symbolName": "X4_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 253,
          "variant": "A"
        },
        {
          "symbolName": "X4_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 254,
          "variant": "A"
        },
        {
          "symbolName": "X4_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 255,
          "variant": "A"
        },
        {
          "symbolName": "XT1_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 256,
          "variant": "A"
        },
        {
          "symbolName": "XT2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 257,
          "variant": "A"
        },
        {
          "symbolName": "XT3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 258,
          "variant": "A"
        },
        {
          "symbolName": "XT4OL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 259,
          "variant": "A"
        },
        {
          "symbolName": "XT4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 260,
          "variant": "A"
        }
      ]
    },
    "3461": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,6\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X6_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 261,
          "variant": "A"
        },
        {
          "symbolName": "X6_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 262,
          "variant": "A"
        }
      ]
    },
    "3463": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X6_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 263,
          "variant": "A"
        },
        {
          "symbolName": "X6_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 264,
          "variant": "A"
        },
        {
          "symbolName": "X6_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 265,
          "variant": "A"
        }
      ]
    },
    "3465": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,8\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C8\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X8_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 266,
          "variant": "A"
        },
        {
          "symbolName": "X8_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 267,
          "variant": "A"
        }
      ]
    },
    "3467": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X8_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 268,
          "variant": "A"
        },
        {
          "symbolName": "X8_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 269,
          "variant": "A"
        },
        {
          "symbolName": "X8_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 270,
          "variant": "A"
        }
      ]
    },
    "3469": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,5\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C5\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X5_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 271,
          "variant": "A"
        },
        {
          "symbolName": "X5_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 272,
          "variant": "A"
        }
      ]
    },
    "3470": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X5_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 275,
          "variant": "A"
        },
        {
          "symbolName": "X5_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 276,
          "variant": "A"
        },
        {
          "symbolName": "X5_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 277,
          "variant": "A"
        }
      ]
    },
    "3473": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,7\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C7\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X7_NB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 278,
          "variant": "A"
        },
        {
          "symbolName": "X7_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 279,
          "variant": "A"
        }
      ]
    },
    "3474": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X7_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 280,
          "variant": "A"
        },
        {
          "symbolName": "X7_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 281,
          "variant": "A"
        },
        {
          "symbolName": "X7_B_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 282,
          "variant": "A"
        }
      ]
    },
    "3477": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C9\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u5E26\u6709\u978D\u5F62\u8DF3\u7EBF\u7684\u7AEF\u5B50\uFF0C9\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C9\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X9_B_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 286,
          "variant": "A"
        }
      ]
    },
    "3478": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C9\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,9\u4E2A\u8FDE\u63A5\u70B9",
        "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C9\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X9_NB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 283,
          "variant": "A"
        }
      ]
    },
    "3481": {
      "featureDefinition": "\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "XBD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 294,
          "variant": "A"
        },
        {
          "symbolName": "XBD2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 295,
          "variant": "A"
        }
      ]
    },
    "3482": {
      "featureDefinition": "SH\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "SH\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XBKOAX_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 296,
          "variant": "A"
        }
      ]
    },
    "3483": {
      "featureDefinition": "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "XBS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 297,
          "variant": "A"
        },
        {
          "symbolName": "XBSK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298,
          "variant": "A"
        },
        {
          "symbolName": "XBS_SK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 299,
          "variant": "A"
        }
      ]
    },
    "3484": {
      "featureDefinition": "\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "XSD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 300,
          "variant": "A"
        },
        {
          "symbolName": "XSD2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 301,
          "variant": "A"
        }
      ]
    },
    "3485": {
      "featureDefinition": "SH\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u9488",
        "\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "SH\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XSKOAX_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 302,
          "variant": "A"
        }
      ]
    },
    "3488": {
      "featureDefinition": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0CI/O\uFF0C1\u8FDE\u63A5",
        "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "PLC_CBOX_CON",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 315,
          "variant": "A"
        },
        {
          "symbolName": "PLC_CBOX_PCON_PLUG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 324,
          "variant": "A"
        },
        {
          "symbolName": "PLC_CBOX_PCON_PLUG_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 344,
          "variant": "A"
        },
        {
          "symbolName": "PLC_CBOX_PCON_PLUG_FEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 345,
          "variant": "A"
        },
        {
          "symbolName": "PLC_CBOX_PCON_PLUG_M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 347,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1085,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_PLUG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1087,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_PLUG_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1088,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_PLUG_FEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1089,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_PLUG_M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1090,
          "variant": "A"
        },
        {
          "symbolName": "PLC_CBOX_LEFT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1091,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_LEFT_PLUG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1093,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_LEFT_PLUG_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1094,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_LEFT_PLUG_FEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1095,
          "variant": "A"
        },
        {
          "symbolName": " PLC_CBOX_LEFT_PLUG_M     ",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1096,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1097,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_PLUG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1098,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_PLUG_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1099,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_PLUG_FEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1100,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_PLUG_M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1101,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_LEFT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1102,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_LEFT_PLUG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1103,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_LEFT_PLUG_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1104,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_LEFT_PLUG_FEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1105,
          "variant": "A"
        },
        {
          "symbolName": " PLC_S_CBOX_LEFT_PLUG_M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1106,
          "variant": "A"
        },
        {
          "symbolName": "PLCCP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 310,
          "variant": "A"
        }
      ]
    },
    "3496": {
      "featureDefinition": "\u7F51\u7EDC\u7535\u7F06\u8FDE\u63A5\u70B9/\u603B\u7EBF\u7535\u7F06\u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "PLC/\u603B\u7EBF",
        "PLC\u8FDE\u63A5\u70B9",
        "PLC\u8FDE\u63A5\u70B9\uFF0C\u7F51\u7EDC/\u603B\u7EBF\u7535\u7F06",
        "\u7F51\u7EDC\u7535\u7F06\u8FDE\u63A5\u70B9/\u603B\u7EBF\u7535\u7F06\u8FDE\u63A5\u70B9, \u5E38\u89C4"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "NWB1CPPOJIC",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 314,
          "variant": "A"
        }
      ]
    },
    "3506": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KA2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 330,
          "variant": "A"
        }
      ]
    },
    "3507": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KAR2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 333,
          "variant": "A"
        }
      ]
    },
    "3508": {
      "featureDefinition": "\u7EBF\u5708,\u7535\u6D41\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u7535\u6D41\u65AD\u8DEF\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KF1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 334,
          "variant": "A"
        }
      ]
    },
    "3509": {
      "featureDefinition": "\u7EBF\u5708,\u81EA\u6291\u5236\u7EE7\u7535\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u81EA\u6291\u5236\u7EE7\u7535\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KL2S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 335,
          "variant": "A"
        },
        {
          "symbolName": "KRM2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 339,
          "variant": "A"
        }
      ]
    },
    "3510": {
      "featureDefinition": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KM2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 337,
          "variant": "A"
        }
      ]
    },
    "3511": {
      "featureDefinition": "\u7EBF\u5708,\u5E38\u89C4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5E38\u89C4"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 327,
          "variant": "A"
        }
      ]
    },
    "3512": {
      "featureDefinition": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KR2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 332,
          "variant": "A"
        }
      ]
    },
    "3513": {
      "featureDefinition": "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 370,
          "variant": "A"
        }
      ]
    },
    "3514": {
      "featureDefinition": "\u7EBF\u5708,\u4EA4\u6D41",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u4EA4\u6D41"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 371,
          "variant": "A"
        }
      ]
    },
    "3517": {
      "featureDefinition": "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "K_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 373,
          "variant": "A"
        },
        {
          "symbolName": " KS3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 380,
          "variant": "A"
        },
        {
          "symbolName": " KST3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 381,
          "variant": "A"
        }
      ]
    },
    "3518": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KA3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 383,
          "variant": "A"
        }
      ]
    },
    "3519": {
      "featureDefinition": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KR3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 378,
          "variant": "A"
        }
      ]
    },
    "3520": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KAR3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 376,
          "variant": "A"
        }
      ]
    },
    "3521": {
      "featureDefinition": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KM3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 377,
          "variant": "A"
        }
      ]
    },
    "3522": {
      "featureDefinition": "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 382,
          "variant": "A"
        }
      ]
    },
    "3523": {
      "featureDefinition": "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KRM3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 379,
          "variant": "A"
        }
      ]
    },
    "3525": {
      "featureDefinition": "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "K_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 384,
          "variant": "A"
        },
        {
          "symbolName": "KS4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 393,
          "variant": "A"
        },
        {
          "symbolName": "KST4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 394,
          "variant": "A"
        }
      ]
    },
    "3526": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KA4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 385,
          "variant": "A"
        }
      ]
    },
    "3527": {
      "featureDefinition": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KR4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 386,
          "variant": "A"
        }
      ]
    },
    "3528": {
      "featureDefinition": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": " KAR4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 387,
          "variant": "A"
        }
      ]
    },
    "3529": {
      "featureDefinition": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": " KM4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 391,
          "variant": "A"
        }
      ]
    },
    "3531": {
      "featureDefinition": "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u7EBF\u5708",
        "\u7EBF\u5708\u5E26\u6709\u7279\u6B8A\u9A71\u52A8\u88C5\u7F6E,4\u4E2A\u8FDE\u63A5\u70B9",
        "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KL4S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 388,
          "variant": "A"
        },
        {
          "symbolName": "KRM4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 392,
          "variant": "A"
        }
      ]
    },
    "3535": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u5F39\u7C27\u590D\u4F4D",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u5F39\u7C27\u590D\u4F4D"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSTR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 404,
          "variant": "A"
        }
      ]
    },
    "3536": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SOV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 402,
          "variant": "A"
        }
      ]
    },
    "3537": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSOV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 403,
          "variant": "A"
        }
      ]
    },
    "3538": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u6EDE\u540E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u6EDE\u540E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SNE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 401,
          "variant": "A"
        }
      ]
    },
    "3539": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SWR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 412,
          "variant": "A"
        }
      ]
    },
    "3540": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SWL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 411,
          "variant": "A"
        }
      ]
    },
    "3541": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SWB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 410,
          "variant": "A"
        }
      ]
    },
    "3542": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u8D85\u524D",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u8D85\u524D"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SVE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 408,
          "variant": "A"
        }
      ]
    },
    "3543": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "O_EL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 395,
          "variant": "A"
        },
        {
          "symbolName": "S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 396,
          "variant": "A"
        },
        {
          "symbolName": "SMW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 400,
          "variant": "A"
        },
        {
          "symbolName": "S_EL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 413,
          "variant": "A"
        },
        {
          "symbolName": "S_EL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 415,
          "variant": "A"
        }
      ]
    },
    "3544": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 407,
          "variant": "A"
        }
      ]
    },
    "3545": {
      "featureDefinition": "\u5E38\u5F00\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u5F00\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 406,
          "variant": "A"
        }
      ]
    },
    "3547": {
      "featureDefinition": "\u7194\u65AD\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u5355\u76F8\u5B89\u5168\u7194\u65AD\u5668",
        "\u7194\u65AD\u5668"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "F1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 367,
          "variant": "A"
        }
      ]
    },
    "3548": {
      "featureDefinition": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u5355\u76F8\u5B89\u5168\u7194\u65AD\u5668",
        "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FLTR1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 368,
          "variant": "A"
        },
        {
          "symbolName": "FLTR_DU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 481,
          "variant": "A"
        },
        {
          "symbolName": "FTR1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 484,
          "variant": "A"
        },
        {
          "symbolName": "FS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 485,
          "variant": "A"
        },
        {
          "symbolName": "FS1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 486,
          "variant": "A"
        },
        {
          "symbolName": "FTR_DU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 487,
          "variant": "A"
        },
        {
          "symbolName": "F_SNH_1P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 488,
          "variant": "A"
        }
      ]
    },
    "3549": {
      "featureDefinition": "\u4E24\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u4E24\u6781\u5E38\u5F00\u89E6\u70B9\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E24\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SL2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 416,
          "variant": "A"
        }
      ]
    },
    "3551": {
      "featureDefinition": "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u5F00\u89E6\u70B9",
        "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SL3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 417,
          "variant": "A"
        }
      ]
    },
    "3555": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u4E3B\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "OL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 420,
          "variant": "A"
        },
        {
          "symbolName": "OL_EL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 421,
          "variant": "A"
        }
      ]
    },
    "3559": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "OOV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 424,
          "variant": "A"
        }
      ]
    },
    "3560": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "OSOV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 427,
          "variant": "A"
        }
      ]
    },
    "3561": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u6EDE\u540E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u6EDE\u540E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "ONE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 423,
          "variant": "A"
        }
      ]
    },
    "3565": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u8D85\u524D",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u8D85\u524D"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "OVE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 431,
          "variant": "A"
        }
      ]
    },
    "3566": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "O",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 419,
          "variant": "A"
        },
        {
          "symbolName": "OMW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 422,
          "variant": "A"
        },
        {
          "symbolName": "OSTR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 429,
          "variant": "A"
        },
        {
          "symbolName": "OT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 430,
          "variant": "A"
        },
        {
          "symbolName": "O_EL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 432,
          "variant": "A"
        },
        {
          "symbolName": "O_SP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 433,
          "variant": "A"
        }
      ]
    },
    "3567": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FTH",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 418,
          "variant": "A"
        }
      ]
    },
    "3568": {
      "featureDefinition": "\u5E38\u95ED\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u5E38\u95ED\u89E6\u70B9",
        "\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5E38\u95ED\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "OSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 428,
          "variant": "A"
        }
      ]
    },
    "3575": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2RV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 435,
          "variant": "A"
        },
        {
          "symbolName": "W2RV_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 436,
          "variant": "A"
        },
        {
          "symbolName": "W3RV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 461,
          "variant": "A"
        }
      ]
    },
    "3576": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2ARV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 437,
          "variant": "A"
        },
        {
          "symbolName": "W2ARV_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 438,
          "variant": "A"
        },
        {
          "symbolName": "W3ARV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 460,
          "variant": "A"
        }
      ]
    },
    "3577": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u6EDE\u540E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u6EDE\u540E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_NES_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 457,
          "variant": "A"
        },
        {
          "symbolName": "W3_NES_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 469,
          "variant": "A"
        }
      ]
    },
    "3578": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_SWR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 452,
          "variant": "A"
        },
        {
          "symbolName": "W2_SWR_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 453,
          "variant": "A"
        },
        {
          "symbolName": "W3_SWR_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 468,
          "variant": "A"
        }
      ]
    },
    "3579": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_SWL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 449,
          "variant": "A"
        },
        {
          "symbolName": "W2_SWL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 451,
          "variant": "A"
        },
        {
          "symbolName": "W3_SWL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 467,
          "variant": "A"
        }
      ]
    },
    "3580": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_SWB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 447,
          "variant": "A"
        },
        {
          "symbolName": "W2_SWB_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 448,
          "variant": "A"
        },
        {
          "symbolName": "W3_SWB_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 466,
          "variant": "A"
        }
      ]
    },
    "3581": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_VES_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 458,
          "variant": "A"
        },
        {
          "symbolName": "W3_VES_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 470,
          "variant": "A"
        }
      ]
    },
    "3582": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 454,
          "variant": "A"
        },
        {
          "symbolName": "W2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 455,
          "variant": "A"
        },
        {
          "symbolName": "W3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 459,
          "variant": "A"
        },
        {
          "symbolName": "W3CO",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 463,
          "variant": "A"
        }
      ]
    },
    "3583": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2TA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 443,
          "variant": "A"
        },
        {
          "symbolName": "W3TA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 464,
          "variant": "A"
        }
      ]
    },
    "3584": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2AV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 440,
          "variant": "A"
        },
        {
          "symbolName": "W2AV_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 442,
          "variant": "A"
        },
        {
          "symbolName": "W3AV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 462,
          "variant": "A"
        }
      ]
    },
    "3585": {
      "featureDefinition": "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D\u548C\u6EDE\u540E",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u8F6C\u6362\u89E6\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,3\u4E2A\u8FDE\u63A5\u70B9",
        "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D\u548C\u6EDE\u540E"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "W2_OU_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 456,
          "variant": "A"
        }
      ]
    },
    "3588": {
      "featureDefinition": "\u4FDD\u62A4\u7535\u8DEF",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF,2\u8FDE\u63A5\u70B9",
        "\u4FDD\u62A4\u7535\u8DEF"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "F_AB_1P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 471,
          "variant": "A"
        }
      ]
    },
    "3589": {
      "featureDefinition": "\u4FDD\u62A4\u7535\u8DEF,RC\u7F51\u7EDC",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF,2\u8FDE\u63A5\u70B9",
        "\u4FDD\u62A4\u7535\u8DEF,RC\u7F51\u7EDC"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "RCK2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 472,
          "variant": "A"
        },
        {
          "symbolName": "SCHB4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 476,
          "variant": "A"
        }
      ]
    },
    "3590": {
      "featureDefinition": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF,2\u8FDE\u63A5\u70B9",
        "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SCHB1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 473,
          "variant": "A"
        },
        {
          "symbolName": "SCHB7",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 477,
          "variant": "A"
        },
        {
          "symbolName": "SCHB5",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 478,
          "variant": "A"
        },
        {
          "symbolName": "SCHB6",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 479,
          "variant": "A"
        },
        {
          "symbolName": "SCHB8",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 480,
          "variant": "A"
        }
      ]
    },
    "3591": {
      "featureDefinition": "\u4FDD\u62A4\u7535\u8DEF,\u538B\u654F\u7535\u963B",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF,2\u8FDE\u63A5\u70B9",
        "\u4FDD\u62A4\u7535\u8DEF,\u538B\u654F\u7535\u963B"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SCHB3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 475,
          "variant": "A"
        }
      ]
    },
    "3593": {
      "featureDefinition": "\u4FDD\u62A4\u7535\u8DEF,\u7A33\u538B\u4E8C\u6781\u7BA1",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7EBF\u5708\uFF0C\u89E6\u70B9\u548C\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF",
        "\u4FDD\u62A4\u7535\u8DEF,2\u8FDE\u63A5\u70B9",
        "\u4FDD\u62A4\u7535\u8DEF,\u7A33\u538B\u4E8C\u6781\u7BA1"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SCHB2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 474,
          "variant": "A"
        }
      ]
    },
    "3594": {
      "featureDefinition": "\u4E24\u6781\u7194\u65AD\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u4E24\u6781\u65AD\u7194\u5668",
        "\u4E24\u6781\u7194\u65AD\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "F2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 489,
          "variant": "A"
        },
        {
          "symbolName": "F22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 490,
          "variant": "A"
        }
      ]
    },
    "3597": {
      "featureDefinition": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u4E24\u6781\u65AD\u7194\u5668",
        "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FLTR2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 491,
          "variant": "A"
        },
        {
          "symbolName": "FLTR_DU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 492,
          "variant": "A"
        },
        {
          "symbolName": "FS2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 493,
          "variant": "A"
        },
        {
          "symbolName": "FTR2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 494,
          "variant": "A"
        },
        {
          "symbolName": "FTR22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 495,
          "variant": "A"
        },
        {
          "symbolName": "FTRNTS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 496,
          "variant": "A"
        },
        {
          "symbolName": "F_SNH_2P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 505,
          "variant": "A"
        }
      ]
    },
    "3598": {
      "featureDefinition": "\u4E09\u6781\u7194\u65AD\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u4E09\u6781\u65AD\u7194\u5668",
        "\u4E09\u6781\u7194\u65AD\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "F3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 497,
          "variant": "A"
        }
      ]
    },
    "3600": {
      "featureDefinition": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u4E09\u6781\u65AD\u7194\u5668",
        "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FLTR3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 498,
          "variant": "A"
        },
        {
          "symbolName": "FLTR31",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 499,
          "variant": "A"
        },
        {
          "symbolName": "FLTR_DU3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 500,
          "variant": "A"
        },
        {
          "symbolName": "FLTR_DU31",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 501,
          "variant": "A"
        },
        {
          "symbolName": "FS3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 502,
          "variant": "A"
        },
        {
          "symbolName": "FTR3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 503,
          "variant": "A"
        },
        {
          "symbolName": "FTR_DU3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 504,
          "variant": "A"
        },
        {
          "symbolName": "F_SNH_3P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 506,
          "variant": "A"
        },
        {
          "symbolName": "FTR2NTS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 507,
          "variant": "A"
        }
      ]
    },
    "3603": {
      "featureDefinition": "\u56DB\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7194\u65AD\u5668",
        "\u56DB\u6781\u65AD\u7194\u5668",
        "\u56DB\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FTR3NTS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 508,
          "variant": "A"
        }
      ]
    },
    "3604": {
      "featureDefinition": "\u5355\u76F8\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668",
        "\u5355\u76F8\u65AD\u8DEF\u5668",
        "\u5355\u76F8\u65AD\u8DEF\u5668"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "FA1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 510,
          "variant": "A"
        },
        {
          "symbolName": "FAH1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 511,
          "variant": "A"
        },
        {
          "symbolName": "QL1_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 512,
          "variant": "A"
        },
        {
          "symbolName": "QL1_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 513,
          "variant": "A"
        }
      ]
    },
    "3605": {
      "featureDefinition": "\u4E24\u6781\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668",
        "\u4E24\u6781\u65AD\u8DEF\u5668",
        "\u4E24\u6781\u65AD\u8DEF\u5668"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "FA2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 514,
          "variant": "A"
        },
        {
          "symbolName": "FA2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 515,
          "variant": "A"
        },
        {
          "symbolName": "FAH2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 516,
          "variant": "A"
        },
        {
          "symbolName": "FAH2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 517,
          "variant": "A"
        }
      ]
    },
    "3606": {
      "featureDefinition": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KAS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 642,
          "variant": "A"
        },
        {
          "symbolName": "QL1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 643,
          "variant": "A"
        },
        {
          "symbolName": "QL1_5",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 644,
          "variant": "A"
        }
      ]
    },
    "3607": {
      "featureDefinition": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E24\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E24\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 645,
          "variant": "A"
        },
        {
          "symbolName": "QL2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 646,
          "variant": "A"
        }
      ]
    },
    "3611": {
      "featureDefinition": "\u4E09\u6781\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668",
        "\u4E09\u6781\u65AD\u8DEF\u5668",
        "\u4E09\u6781\u65AD\u8DEF\u5668"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "FA3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 522,
          "variant": "A"
        },
        {
          "symbolName": "FAH3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 523,
          "variant": "A"
        }
      ]
    },
    "3612": {
      "featureDefinition": "\u56DB\u6781\u65AD\u8DEF\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u65AD\u8DEF\u5668",
        "\u56DB\u6781\u65AD\u8DEF\u5668",
        "\u56DB\u6781\u65AD\u8DEF\u5668"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "FA4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 520,
          "variant": "A"
        },
        {
          "symbolName": "FAH4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 521,
          "variant": "A"
        },
        {
          "symbolName": "FAH4-Copy",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 164780,
          "variant": "A"
        }
      ]
    },
    "3614": {
      "featureDefinition": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 524,
          "variant": "A"
        },
        {
          "symbolName": "QL3M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 525,
          "variant": "A"
        },
        {
          "symbolName": "QL3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 527,
          "variant": "A"
        },
        {
          "symbolName": "QL3_7",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 578,
          "variant": "A"
        },
        {
          "symbolName": "QL3_8",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 633,
          "variant": "A"
        },
        {
          "symbolName": "QL4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 634,
          "variant": "A"
        },
        {
          "symbolName": "QLIM11",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 635,
          "variant": "A"
        },
        {
          "symbolName": "QLIM11_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 636,
          "variant": "A"
        },
        {
          "symbolName": "QLIM12",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 637,
          "variant": "A"
        },
        {
          "symbolName": "QLIM21",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 638,
          "variant": "A"
        },
        {
          "symbolName": "QLIM22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 639,
          "variant": "A"
        },
        {
          "symbolName": "QL3_7",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1181,
          "variant": "A"
        },
        {
          "symbolName": "QL3_8",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1182,
          "variant": "A"
        }
      ]
    },
    "3615": {
      "featureDefinition": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u56DB\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u56DB\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL4_1ML",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 640,
          "variant": "A"
        },
        {
          "symbolName": "QL4_1OL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 641,
          "variant": "A"
        }
      ]
    },
    "3616": {
      "featureDefinition": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u65E0PE\u548C\u7ED5\u7EC4\u7684\u7535\u673A,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M2AIR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 528,
          "variant": "A"
        },
        {
          "symbolName": "M2AIRDC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 529,
          "variant": "A"
        },
        {
          "symbolName": "M2G",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1003,
          "variant": "A"
        },
        {
          "symbolName": "M2GN",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1004,
          "variant": "A"
        },
        {
          "symbolName": "M2GR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1005,
          "variant": "A"
        },
        {
          "symbolName": "M2G_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1006,
          "variant": "A"
        },
        {
          "symbolName": "M2G_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1007,
          "variant": "A"
        },
        {
          "symbolName": "M2G_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1008,
          "variant": "A"
        },
        {
          "symbolName": "M2W_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1010,
          "variant": "A"
        }
      ]
    },
    "3618": {
      "featureDefinition": "\u4E09\u76F8\u7535\u673A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u76F8\u7535\u673A"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 530,
          "variant": "A"
        },
        {
          "symbolName": "M3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 531,
          "variant": "A"
        },
        {
          "symbolName": "M3_STELL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1014,
          "variant": "A"
        },
        {
          "symbolName": "M3_VE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1015,
          "variant": "A"
        }
      ]
    },
    "3619": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "BSD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 729,
          "variant": "A"
        },
        {
          "symbolName": "BSK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 730,
          "variant": "A"
        },
        {
          "symbolName": "BSP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 731,
          "variant": "A"
        },
        {
          "symbolName": "BSSW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 732,
          "variant": "A"
        },
        {
          "symbolName": "BST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 733,
          "variant": "A"
        },
        {
          "symbolName": "BSTA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 734,
          "variant": "A"
        },
        {
          "symbolName": "BST_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 735,
          "variant": "A"
        },
        {
          "symbolName": "QLS1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 736,
          "variant": "A"
        },
        {
          "symbolName": "QLTR1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 737,
          "variant": "A"
        },
        {
          "symbolName": "QTR1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 738,
          "variant": "A"
        },
        {
          "symbolName": "SREED",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 740,
          "variant": "A"
        },
        {
          "symbolName": "SS3P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 741,
          "variant": "A"
        },
        {
          "symbolName": "SS4P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 742,
          "variant": "A"
        },
        {
          "symbolName": "SSAR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 745,
          "variant": "A"
        },
        {
          "symbolName": "SSBE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 746,
          "variant": "A"
        },
        {
          "symbolName": "SSDR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 749,
          "variant": "A"
        },
        {
          "symbolName": "SSMNO",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 751,
          "variant": "A"
        },
        {
          "symbolName": "SSNE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 752,
          "variant": "A"
        },
        {
          "symbolName": "SSNEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 753,
          "variant": "A"
        },
        {
          "symbolName": "SSROL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 759,
          "variant": "A"
        },
        {
          "symbolName": "SSRR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 760,
          "variant": "A"
        },
        {
          "symbolName": "SSRW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 761,
          "variant": "A"
        },
        {
          "symbolName": "SSSPEED",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 763,
          "variant": "A"
        },
        {
          "symbolName": "SSSR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 764,
          "variant": "A"
        },
        {
          "symbolName": "SSSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 765,
          "variant": "A"
        },
        {
          "symbolName": "SSTO",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 766,
          "variant": "A"
        },
        {
          "symbolName": "SSXP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 767,
          "variant": "A"
        },
        {
          "symbolName": "SSZ2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 769,
          "variant": "A"
        },
        {
          "symbolName": "STRS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 770,
          "variant": "A"
        }
      ]
    },
    "3628": {
      "featureDefinition": "\u5355\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "\u6563\u70ED\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5355\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 647,
          "variant": "A"
        }
      ]
    },
    "3629": {
      "featureDefinition": "\u4E24\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "\u6563\u70ED\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E24\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 648,
          "variant": "A"
        }
      ]
    },
    "3630": {
      "featureDefinition": "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "\u6563\u70ED\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 649,
          "variant": "A"
        }
      ]
    },
    "3631": {
      "featureDefinition": "\u56DB\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u70ED\u8FC7\u8F7D\u7EE7\u7535\u5668",
        "\u6563\u70ED\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u56DB\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 650,
          "variant": "A"
        }
      ]
    },
    "3633": {
      "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FILS_02_01",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 651,
          "variant": "A"
        },
        {
          "symbolName": "FI_2_01",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 652,
          "variant": "A"
        },
        {
          "symbolName": "FI_2_02",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 653,
          "variant": "A"
        },
        {
          "symbolName": "FI_2_03",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 654,
          "variant": "A"
        },
        {
          "symbolName": "FI_2_04",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 655,
          "variant": "A"
        },
        {
          "symbolName": "FI_4_04",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 658,
          "variant": "A"
        }
      ]
    },
    "3635": {
      "featureDefinition": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u6F0F\u7535\u7535\u6D41\u578B\u65AD\u8DEF\u5668",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "FI_4_01",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 656,
          "variant": "A"
        },
        {
          "symbolName": "FI_4_02",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 657,
          "variant": "A"
        }
      ]
    },
    "3636": {
      "featureDefinition": "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668",
        "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KUB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 659,
          "variant": "A"
        },
        {
          "symbolName": "KUB1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 661,
          "variant": "A"
        }
      ]
    },
    "3637": {
      "featureDefinition": "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668",
        "\u7535\u538B\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "KUN",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 660,
          "variant": "A"
        },
        {
          "symbolName": "KUN1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 662,
          "variant": "A"
        }
      ]
    },
    "3638": {
      "featureDefinition": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u5B89\u5168\u5F00\u5173",
        "\u5B89\u5168\u5F00\u5173\uFF0C2\u8FDE\u63A5\u70B9",
        "\u5355\u6781\u5B89\u5168\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL1_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 663,
          "variant": "A"
        },
        {
          "symbolName": "QLS1_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 664,
          "variant": "A"
        },
        {
          "symbolName": "QLT1_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 665,
          "variant": "A"
        },
        {
          "symbolName": "Q_1L",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 666,
          "variant": "A"
        },
        {
          "symbolName": "Q_1LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 667,
          "variant": "A"
        },
        {
          "symbolName": "Q_1LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 668,
          "variant": "A"
        },
        {
          "symbolName": "Q_1L_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 669,
          "variant": "A"
        }
      ]
    },
    "3639": {
      "featureDefinition": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u5B89\u5168\u5F00\u5173",
        "\u5B89\u5168\u5F00\u5173\uFF0C4\u8FDE\u63A5\u70B9",
        "\u4E24\u6781\u5B89\u5168\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QLS2_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 670,
          "variant": "A"
        },
        {
          "symbolName": "QLS2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 671,
          "variant": "A"
        },
        {
          "symbolName": "QLS2_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 672,
          "variant": "A"
        },
        {
          "symbolName": "QLS2_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 673,
          "variant": "A"
        },
        {
          "symbolName": "QLT2_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 674,
          "variant": "A"
        },
        {
          "symbolName": "QLT2_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 675,
          "variant": "A"
        },
        {
          "symbolName": "QLT2_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 676,
          "variant": "A"
        },
        {
          "symbolName": "QLT2_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 677,
          "variant": "A"
        },
        {
          "symbolName": "Q_2L",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 678,
          "variant": "A"
        },
        {
          "symbolName": "Q_2LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 679,
          "variant": "A"
        },
        {
          "symbolName": "Q_2LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 680,
          "variant": "A"
        },
        {
          "symbolName": "Q_2LSIG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 681,
          "variant": "A"
        },
        {
          "symbolName": "Q_2LSIG_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 682,
          "variant": "A"
        },
        {
          "symbolName": "Q_2LSIG_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 683,
          "variant": "A"
        }
      ]
    },
    "3640": {
      "featureDefinition": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u5B89\u5168\u5F00\u5173",
        "\u5B89\u5168\u5F00\u5173\uFF0C6\u8FDE\u63A5\u70B9",
        "\u4E09\u6781\u5B89\u5168\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 684,
          "variant": "A"
        },
        {
          "symbolName": "QL3_3ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 685,
          "variant": "A"
        },
        {
          "symbolName": "QL3_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 686,
          "variant": "A"
        },
        {
          "symbolName": "QLS3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 687,
          "variant": "A"
        },
        {
          "symbolName": "QLT3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 688,
          "variant": "A"
        },
        {
          "symbolName": "QLTR3_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 689,
          "variant": "A"
        },
        {
          "symbolName": "QL_3L",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 690,
          "variant": "A"
        },
        {
          "symbolName": "QL_3LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 691,
          "variant": "A"
        },
        {
          "symbolName": "QL_3LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 692,
          "variant": "A"
        },
        {
          "symbolName": "QL_3L_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 694,
          "variant": "A"
        },
        {
          "symbolName": "QSF3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 695,
          "variant": "A"
        },
        {
          "symbolName": "Q_3L",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 696,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 697,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 698,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LSI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 699,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LSIG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 700,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LSIG_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 701,
          "variant": "A"
        },
        {
          "symbolName": "Q_3LSI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 702,
          "variant": "A"
        },
        {
          "symbolName": "Q_3L_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 703,
          "variant": "A"
        }
      ]
    },
    "3641": {
      "featureDefinition": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u5B89\u5168\u5F00\u5173",
        "\u5B89\u5168\u5F00\u5173\uFF0C8\u8FDE\u63A5\u70B9",
        "\u56DB\u6781\u5B89\u5168\u5F00\u5173"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "QL4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 704,
          "variant": "A"
        },
        {
          "symbolName": "QL4_3ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 705,
          "variant": "A"
        },
        {
          "symbolName": "QL4_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 708,
          "variant": "A"
        },
        {
          "symbolName": "QL4_5",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 709,
          "variant": "A"
        },
        {
          "symbolName": "QLS4_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 710,
          "variant": "A"
        },
        {
          "symbolName": "QLS4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 711,
          "variant": "A"
        },
        {
          "symbolName": "QLS4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 712,
          "variant": "A"
        },
        {
          "symbolName": "QL_4LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 713,
          "variant": "A"
        },
        {
          "symbolName": "QL_4LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 714,
          "variant": "A"
        },
        {
          "symbolName": "QL_4L_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 715,
          "variant": "A"
        },
        {
          "symbolName": "QSF4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 716,
          "variant": "A"
        },
        {
          "symbolName": "Q_4L",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 717,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 718,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 719,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LSI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 720,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LSIG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 721,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LSIG_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 722,
          "variant": "A"
        },
        {
          "symbolName": "Q_4LSI_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 723,
          "variant": "A"
        },
        {
          "symbolName": "Q_4L_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 724,
          "variant": "A"
        }
      ]
    },
    "3642": {
      "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u5355\u6781",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u907F\u96F7\u5668",
        "\u907F\u96F7\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u907F\u96F7\u5668\uFF0C\u5355\u6781"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "USP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 725,
          "variant": "A"
        }
      ]
    },
    "3645": {
      "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u4E8C\u6781\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u907F\u96F7\u5668",
        "\u907F\u96F7\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u907F\u96F7\u5668\uFF0C\u4E8C\u6781\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "USP_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 726,
          "variant": "A"
        }
      ]
    },
    "3649": {
      "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u4E09\u6781\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u907F\u96F7\u5668",
        "\u907F\u96F7\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u907F\u96F7\u5668\uFF0C\u4E09\u6781\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "USP_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 727,
          "variant": "A"
        }
      ]
    },
    "3650": {
      "featureDefinition": "\u907F\u96F7\u5668\uFF0C\u56DB\u6781\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u5B89\u5168\u8BBE\u5907",
        "\u907F\u96F7\u5668",
        "\u907F\u96F7\u5668\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u907F\u96F7\u5668\uFF0C\u56DB\u6781\uFF0C8\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "USP_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 728,
          "variant": "A"
        }
      ]
    },
    "3653": {
      "featureDefinition": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 743,
          "variant": "A"
        },
        {
          "symbolName": "SSD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 747,
          "variant": "A"
        },
        {
          "symbolName": "SSF",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 750,
          "variant": "A"
        },
        {
          "symbolName": "SSNOT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 754,
          "variant": "A"
        },
        {
          "symbolName": "SSNOT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 755,
          "variant": "A"
        },
        {
          "symbolName": "SSNOT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 756,
          "variant": "A"
        },
        {
          "symbolName": "SSNOT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 757,
          "variant": "A"
        },
        {
          "symbolName": "SSR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 758,
          "variant": "A"
        },
        {
          "symbolName": "SSS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 762,
          "variant": "A"
        },
        {
          "symbolName": "SSZ",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 768,
          "variant": "A"
        },
        {
          "symbolName": "SSA-Copy",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1079,
          "variant": "A"
        }
      ]
    },
    "3654": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SOTS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 739,
          "variant": "A"
        },
        {
          "symbolName": "BOD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 771,
          "variant": "A"
        },
        {
          "symbolName": "BOK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 772,
          "variant": "A"
        },
        {
          "symbolName": "BOP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 773,
          "variant": "A"
        },
        {
          "symbolName": "BOSW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 774,
          "variant": "A"
        },
        {
          "symbolName": "BOT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 775,
          "variant": "A"
        },
        {
          "symbolName": "BOTA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 776,
          "variant": "A"
        },
        {
          "symbolName": "BOT_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 777,
          "variant": "A"
        },
        {
          "symbolName": "SCORD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 778,
          "variant": "A"
        },
        {
          "symbolName": "SO3P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 779,
          "variant": "A"
        },
        {
          "symbolName": "SO4P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 780,
          "variant": "A"
        },
        {
          "symbolName": "SOAR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 782,
          "variant": "A"
        },
        {
          "symbolName": "SOBE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 783,
          "variant": "A"
        },
        {
          "symbolName": "SODR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 785,
          "variant": "A"
        },
        {
          "symbolName": "SONE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 787,
          "variant": "A"
        },
        {
          "symbolName": "SONEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 788,
          "variant": "A"
        },
        {
          "symbolName": "SOROL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 794,
          "variant": "A"
        },
        {
          "symbolName": "SORR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 795,
          "variant": "A"
        },
        {
          "symbolName": "SORW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 796,
          "variant": "A"
        },
        {
          "symbolName": "SOSPEED",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 798,
          "variant": "A"
        },
        {
          "symbolName": "SOSR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 799,
          "variant": "A"
        },
        {
          "symbolName": "SOXP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 800,
          "variant": "A"
        },
        {
          "symbolName": "SOZ2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 802,
          "variant": "A"
        }
      ]
    },
    "3657": {
      "featureDefinition": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SOA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 781,
          "variant": "A"
        },
        {
          "symbolName": "SOD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 784,
          "variant": "A"
        },
        {
          "symbolName": "SOF",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 786,
          "variant": "A"
        },
        {
          "symbolName": "SONOT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 789,
          "variant": "A"
        },
        {
          "symbolName": "SONOT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 790,
          "variant": "A"
        },
        {
          "symbolName": "SONOT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 791,
          "variant": "A"
        },
        {
          "symbolName": "SONOT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 792,
          "variant": "A"
        },
        {
          "symbolName": "SOR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 793,
          "variant": "A"
        },
        {
          "symbolName": "SOS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 797,
          "variant": "A"
        },
        {
          "symbolName": "SOZ",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 801,
          "variant": "A"
        }
      ]
    },
    "3658": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "BW3D",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 803,
          "variant": "A"
        },
        {
          "symbolName": "BW3P",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 804,
          "variant": "A"
        },
        {
          "symbolName": "BW3SW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 805,
          "variant": "A"
        },
        {
          "symbolName": "BWD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 806,
          "variant": "A"
        },
        {
          "symbolName": "BWK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 807,
          "variant": "A"
        },
        {
          "symbolName": "BWP_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 808,
          "variant": "A"
        },
        {
          "symbolName": "BWSW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 809,
          "variant": "A"
        },
        {
          "symbolName": "BWT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 810,
          "variant": "A"
        },
        {
          "symbolName": "SW2AR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 813,
          "variant": "A"
        },
        {
          "symbolName": "SW2AR_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 814,
          "variant": "A"
        },
        {
          "symbolName": "SW2A_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 815,
          "variant": "A"
        },
        {
          "symbolName": "SW2BE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 816,
          "variant": "A"
        },
        {
          "symbolName": "SW2BE_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 817,
          "variant": "A"
        },
        {
          "symbolName": "SW2DR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 819,
          "variant": "A"
        },
        {
          "symbolName": "SW2DR_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 820,
          "variant": "A"
        },
        {
          "symbolName": "SW2D_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 821,
          "variant": "A"
        },
        {
          "symbolName": "SW2F_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 823,
          "variant": "A"
        },
        {
          "symbolName": "SW2G_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 824,
          "variant": "A"
        },
        {
          "symbolName": "SW2HB_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 825,
          "variant": "A"
        },
        {
          "symbolName": "SW2NE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 826,
          "variant": "A"
        },
        {
          "symbolName": "SW2NEFe_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 827,
          "variant": "A"
        },
        {
          "symbolName": "SW2NEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 829,
          "variant": "A"
        },
        {
          "symbolName": "SW2NEM_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 830,
          "variant": "A"
        },
        {
          "symbolName": "SW2NE_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 831,
          "variant": "A"
        },
        {
          "symbolName": "SW2N_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 837,
          "variant": "A"
        },
        {
          "symbolName": "SW2PI_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 838,
          "variant": "A"
        },
        {
          "symbolName": "SW2ROL_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 840,
          "variant": "A"
        },
        {
          "symbolName": "SW2RR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 841,
          "variant": "A"
        },
        {
          "symbolName": "SW2RR_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 842,
          "variant": "A"
        },
        {
          "symbolName": "SW2RW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 843,
          "variant": "A"
        },
        {
          "symbolName": "SW2R_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 844,
          "variant": "A"
        },
        {
          "symbolName": "SW2SPEED_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 846,
          "variant": "A"
        },
        {
          "symbolName": "SW2SR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 847,
          "variant": "A"
        },
        {
          "symbolName": "SW2SR_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 848,
          "variant": "A"
        },
        {
          "symbolName": "SW2S_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 849,
          "variant": "A"
        },
        {
          "symbolName": "SW2UHR_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 850,
          "variant": "A"
        },
        {
          "symbolName": "SW2XP_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 851,
          "variant": "A"
        },
        {
          "symbolName": "SW2Z_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 853,
          "variant": "A"
        },
        {
          "symbolName": "SW3AR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 855,
          "variant": "A"
        },
        {
          "symbolName": "SW3BE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 856,
          "variant": "A"
        },
        {
          "symbolName": "SW3DR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 858,
          "variant": "A"
        },
        {
          "symbolName": "SW3NE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 860,
          "variant": "A"
        },
        {
          "symbolName": "SW3NEM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 861,
          "variant": "A"
        },
        {
          "symbolName": "SW3RR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 868,
          "variant": "A"
        },
        {
          "symbolName": "SW3RW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 869,
          "variant": "A"
        },
        {
          "symbolName": "SW3SR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 871,
          "variant": "A"
        },
        {
          "symbolName": "SWSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 874,
          "variant": "A"
        }
      ]
    },
    "3660": {
      "featureDefinition": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SW2A",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 812,
          "variant": "A"
        },
        {
          "symbolName": "SW2D",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 818,
          "variant": "A"
        },
        {
          "symbolName": "SW2F",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 822,
          "variant": "A"
        },
        {
          "symbolName": "SW2NOT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 832,
          "variant": "A"
        },
        {
          "symbolName": "SW2NOT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 833,
          "variant": "A"
        },
        {
          "symbolName": "SW2NOT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 834,
          "variant": "A"
        },
        {
          "symbolName": "SW2NOT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 835,
          "variant": "A"
        },
        {
          "symbolName": "SW2R",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 839,
          "variant": "A"
        },
        {
          "symbolName": "SW2S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 845,
          "variant": "A"
        },
        {
          "symbolName": "SW2Z",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 852,
          "variant": "A"
        },
        {
          "symbolName": "SW3A",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 854,
          "variant": "A"
        },
        {
          "symbolName": "SW3D",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 857,
          "variant": "A"
        },
        {
          "symbolName": "SW3F",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 859,
          "variant": "A"
        },
        {
          "symbolName": "SW3NOT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 862,
          "variant": "A"
        },
        {
          "symbolName": "SW3NOT2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 863,
          "variant": "A"
        },
        {
          "symbolName": "SW3NOT3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 864,
          "variant": "A"
        },
        {
          "symbolName": "SW3NOT4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 865,
          "variant": "A"
        },
        {
          "symbolName": "SW3R",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 866,
          "variant": "A"
        },
        {
          "symbolName": "SW3RCO",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 867,
          "variant": "A"
        },
        {
          "symbolName": "SW3S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 870,
          "variant": "A"
        },
        {
          "symbolName": "SW3Z",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 872,
          "variant": "A"
        }
      ]
    },
    "3662": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u4E24\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u4E24\u6781\u5F00\u5173/\u6309\u94AE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u4E24\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "Q2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 875,
          "variant": "A"
        },
        {
          "symbolName": "Q22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 876,
          "variant": "A"
        }
      ]
    },
    "3665": {
      "featureDefinition": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5F00\u5173/\u6309\u94AE",
        "\u56DB\u6781\u5F00\u5173/\u6309\u94AE\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
        "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "Q4_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 885,
          "variant": "A"
        },
        {
          "symbolName": "Q4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 886,
          "variant": "A"
        },
        {
          "symbolName": "QL4_6",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 887,
          "variant": "A"
        },
        {
          "symbolName": "QL4_7ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 888,
          "variant": "A"
        },
        {
          "symbolName": "QLTR4_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 889,
          "variant": "A"
        }
      ]
    },
    "3667": {
      "featureDefinition": "\u706F\uFF0C\u5355\u4E2A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u4FE1\u53F7\u706F",
        "\u706F\uFF0C\u5355\u4E2A",
        "\u706F\uFF0C\u5355\u4E2A"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "H",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 948,
          "variant": "A"
        },
        {
          "symbolName": "HB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 949,
          "variant": "A"
        },
        {
          "symbolName": "HG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 950,
          "variant": "A"
        },
        {
          "symbolName": "HLED",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 951,
          "variant": "A"
        },
        {
          "symbolName": "HRL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 952,
          "variant": "A"
        },
        {
          "symbolName": "HT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 953,
          "variant": "A"
        },
        {
          "symbolName": "HT1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 954,
          "variant": "A"
        }
      ]
    },
    "3669": {
      "featureDefinition": "\u706F\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u4FE1\u53F7\u706F",
        "\u706F\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u706F\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 4,
      "symbols": [
        {
          "symbolName": "H4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 955,
          "variant": "A"
        }
      ]
    },
    "3671": {
      "featureDefinition": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5149\u6805",
        "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SLS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 892,
          "variant": "A"
        },
        {
          "symbolName": "SLS_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 893,
          "variant": "A"
        }
      ]
    },
    "3672": {
      "featureDefinition": "\u5149\u6805\uFF0C\u53D1\u5C04\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5149\u6805",
        "\u5149\u6805\uFF0C\u53D1\u9001\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u5149\u6805\uFF0C\u53D1\u5C04\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SLSAC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 894,
          "variant": "A"
        },
        {
          "symbolName": "SLSAC_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 895,
          "variant": "A"
        },
        {
          "symbolName": "SLSDC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 896,
          "variant": "A"
        },
        {
          "symbolName": "SLSDC_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 897,
          "variant": "A"
        }
      ]
    },
    "3673": {
      "featureDefinition": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5149\u6805",
        "\u5149\u6805\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SLEDC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 898,
          "variant": "A"
        },
        {
          "symbolName": "SLEDC_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 900,
          "variant": "A"
        },
        {
          "symbolName": "SSLR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 903,
          "variant": "A"
        },
        {
          "symbolName": "SSLRX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 904,
          "variant": "A"
        }
      ]
    },
    "3675": {
      "featureDefinition": "\u5149\u6805\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u5149\u6805",
        "\u5149\u6805\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u5149\u6805\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SOLRX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 901,
          "variant": "A"
        },
        {
          "symbolName": "SOLR_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 906,
          "variant": "A"
        }
      ]
    },
    "3677": {
      "featureDefinition": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u63A5\u8FD1\u5F00\u5173",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSNS1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 907,
          "variant": "A"
        },
        {
          "symbolName": "SSNS1_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 908,
          "variant": "A"
        }
      ]
    },
    "3678": {
      "featureDefinition": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u63A5\u89E6\u64CD\u4F5C",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u63A5\u8FD1\u5F00\u5173",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u63A5\u89E6\u64CD\u4F5C"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SONS1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 909,
          "variant": "A"
        },
        {
          "symbolName": "SONS1_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 910,
          "variant": "A"
        }
      ]
    },
    "3679": {
      "featureDefinition": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u63A5\u8FD1\u5F00\u5173",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSNS2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 915,
          "variant": "A"
        },
        {
          "symbolName": "SSNS2X",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 916,
          "variant": "A"
        },
        {
          "symbolName": "SSUS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 917,
          "variant": "A"
        },
        {
          "symbolName": "SSUS_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 918,
          "variant": "A"
        }
      ]
    },
    "3680": {
      "featureDefinition": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u63A5\u8FD1\u5F00\u5173",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SONS2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 911,
          "variant": "A"
        },
        {
          "symbolName": "SONS2X",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 912,
          "variant": "A"
        },
        {
          "symbolName": "SOUS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 913,
          "variant": "A"
        },
        {
          "symbolName": "SOUS_ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 914,
          "variant": "A"
        }
      ]
    },
    "3687": {
      "featureDefinition": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u89C4",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SODS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 920,
          "variant": "A"
        },
        {
          "symbolName": "SODSX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 921,
          "variant": "A"
        }
      ]
    },
    "3688": {
      "featureDefinition": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u89C4",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSDS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 922,
          "variant": "A"
        },
        {
          "symbolName": "SSDSX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 925,
          "variant": "A"
        }
      ]
    },
    "3711": {
      "featureDefinition": "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u6A21\u62DF\u4F20\u611F\u5668",
        "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "BT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 929,
          "variant": "A"
        },
        {
          "symbolName": "RNTC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 930,
          "variant": "A"
        },
        {
          "symbolName": "RPTC",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 931,
          "variant": "A"
        }
      ]
    },
    "3720": {
      "featureDefinition": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u673A\u68B0\u7684",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SSEND",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 933,
          "variant": "A"
        },
        {
          "symbolName": "SSG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 934,
          "variant": "A"
        },
        {
          "symbolName": "SSM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 935,
          "variant": "A"
        },
        {
          "symbolName": "SSN",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 936,
          "variant": "A"
        }
      ]
    },
    "3721": {
      "featureDefinition": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u673A\u68B0\u7684",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SOEND",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 937,
          "variant": "A"
        },
        {
          "symbolName": "SOG",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 938,
          "variant": "A"
        },
        {
          "symbolName": "SOM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 939,
          "variant": "A"
        },
        {
          "symbolName": "SON",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 940,
          "variant": "A"
        }
      ]
    },
    "3722": {
      "featureDefinition": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4F20\u611F\u5668\uFF0C\u5F00\u5173\u548C\u6309\u94AE",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u673A\u68B0\u7684",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SW2END_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 941,
          "variant": "A"
        },
        {
          "symbolName": "SW2G",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 942,
          "variant": "A"
        },
        {
          "symbolName": "SW2M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 943,
          "variant": "A"
        },
        {
          "symbolName": "SW2N",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 944,
          "variant": "A"
        },
        {
          "symbolName": "SW3G",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 945,
          "variant": "A"
        },
        {
          "symbolName": "SW3M",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 946,
          "variant": "A"
        },
        {
          "symbolName": "SW3N",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 947,
          "variant": "A"
        }
      ]
    },
    "3726": {
      "featureDefinition": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "HLSMK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 956,
          "variant": "A"
        },
        {
          "symbolName": "HLSP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 958,
          "variant": "A"
        },
        {
          "symbolName": "HMIK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 959,
          "variant": "A"
        },
        {
          "symbolName": "HP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 962,
          "variant": "A"
        },
        {
          "symbolName": "HSI",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 963,
          "variant": "A"
        },
        {
          "symbolName": "HSU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 964,
          "variant": "A"
        },
        {
          "symbolName": "HU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 965,
          "variant": "A"
        },
        {
          "symbolName": "HW",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 966,
          "variant": "A"
        },
        {
          "symbolName": "HWSS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 967,
          "variant": "A"
        }
      ]
    },
    "3730": {
      "featureDefinition": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u5149\u548C\u53D1\u58F0",
        "\u6307\u793A\u4EEA\u8868",
        "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 4,
      "symbols": [
        {
          "symbolName": "HUH",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 968,
          "variant": "A"
        },
        {
          "symbolName": "PA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 969,
          "variant": "A"
        },
        {
          "symbolName": "PV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 970,
          "variant": "A"
        },
        {
          "symbolName": "PVAR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 971,
          "variant": "A"
        },
        {
          "symbolName": "PZAMP75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 972,
          "variant": "A"
        },
        {
          "symbolName": "PZBSTD75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 973,
          "variant": "A"
        },
        {
          "symbolName": "PZIMP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 974,
          "variant": "A"
        },
        {
          "symbolName": "PZMAX75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 975,
          "variant": "A"
        },
        {
          "symbolName": "PZVAR75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 977,
          "variant": "A"
        },
        {
          "symbolName": "PZVARH75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 979,
          "variant": "A"
        },
        {
          "symbolName": "PZWATT75",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 980,
          "variant": "A"
        },
        {
          "symbolName": "PZO",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 981,
          "variant": "A"
        },
        {
          "symbolName": "PZS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 982,
          "variant": "A"
        }
      ]
    },
    "3734": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "TS11",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 983,
          "variant": "A"
        },
        {
          "symbolName": "TS11SP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 984,
          "variant": "A"
        },
        {
          "symbolName": "TS12",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 985,
          "variant": "A"
        },
        {
          "symbolName": "TV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 986,
          "variant": "A"
        }
      ]
    },
    "3735": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "SPT3ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 989,
          "variant": "A"
        },
        {
          "symbolName": "TS3DRDR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 990,
          "variant": "A"
        },
        {
          "symbolName": "TS3DRST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 991,
          "variant": "A"
        },
        {
          "symbolName": "TS3DRSTSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 992,
          "variant": "A"
        },
        {
          "symbolName": "TS3STDR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 993,
          "variant": "A"
        },
        {
          "symbolName": "TS3STST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 994,
          "variant": "A"
        },
        {
          "symbolName": "TS3STSTSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 995,
          "variant": "A"
        }
      ]
    },
    "3736": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "T11",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 987,
          "variant": "A"
        },
        {
          "symbolName": "TV1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 2191,
          "variant": "A"
        }
      ]
    },
    "3737": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u65E0PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u65E0PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "TS11M1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 988,
          "variant": "A"
        }
      ]
    },
    "3739": {
      "featureDefinition": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u538B\u5668",
        "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SPTS3ST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 996,
          "variant": "A"
        },
        {
          "symbolName": "T3DRDR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 997,
          "variant": "A"
        },
        {
          "symbolName": "T3DRSTSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 998,
          "variant": "A"
        },
        {
          "symbolName": "T3DRST_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 999,
          "variant": "A"
        },
        {
          "symbolName": "T3STDR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1e3,
          "variant": "A"
        },
        {
          "symbolName": "T3STST",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1001,
          "variant": "A"
        },
        {
          "symbolName": "T3STSTSV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1002,
          "variant": "A"
        },
        {
          "symbolName": "TS11M11",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1233,
          "variant": "A"
        }
      ]
    },
    "3741": {
      "featureDefinition": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M2W",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1012,
          "variant": "A"
        },
        {
          "symbolName": "M2W_VE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1013,
          "variant": "A"
        }
      ]
    },
    "3746": {
      "featureDefinition": "\u4EA4\u6D41\u7535\u673A\uFF0C\u53CC\u5411",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u5E26\u6709PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u4EA4\u6D41\u7535\u673A\uFF0C\u53CC\u5411"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "MSTELL_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1016,
          "variant": "A"
        }
      ]
    },
    "3747": {
      "featureDefinition": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u65E0PE\u548C\u7ED5\u7EC4\u7684\u7535\u673A,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M2W_VE_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1011,
          "variant": "A"
        }
      ]
    },
    "3751": {
      "featureDefinition": "\u76F4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u65E0PE\u548C\u7ED5\u7EC4\u7684\u7535\u673A,2\u4E2A\u8FDE\u63A5\u70B9",
        "\u76F4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M2G_VE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1009,
          "variant": "A"
        }
      ]
    },
    "3754": {
      "featureDefinition": "\u6B65\u8FDB\u7535\u673A",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u65E0PE\u7684\u7535\u673A \uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u6B65\u8FDB\u7535\u673A"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M_STEPP_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1017,
          "variant": "A"
        },
        {
          "symbolName": "M_STEPP_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1018,
          "variant": "A"
        }
      ]
    },
    "3760": {
      "featureDefinition": "\u5929\u7EBF",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u7F06/\u5929\u7EBF",
        "\u5929\u7EBF",
        "\u5929\u7EBF",
        "\u5929\u7EBF"
      ],
      "leaf": true,
      "nameCount": 3,
      "symbols": [
        {
          "symbolName": "ANT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1019,
          "variant": "A"
        }
      ]
    },
    "3763": {
      "featureDefinition": "\u5C4F\u853D\uFF0C\u7535\u7F06\u5B9A\u4E49",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u7F06/\u5929\u7EBF",
        "\u5C4F\u853D",
        "\u5C4F\u853D",
        "\u5C4F\u853D\uFF0C\u7535\u7F06\u5B9A\u4E49"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "SH",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 185,
          "variant": "A"
        }
      ]
    },
    "3764": {
      "featureDefinition": "\u7535\u7F06\u5B9A\u4E49",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u7F06/\u5929\u7EBF",
        "\u7535\u7F06",
        "\u7535\u7F06",
        "\u7535\u7F06\u5B9A\u4E49"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "CABDL",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 186,
          "variant": "A"
        }
      ]
    },
    "3770": {
      "featureDefinition": "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF\u5B9A\u4E49",
        "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF\u5B9A\u4E49",
        "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "PHSDL",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 191,
          "variant": "A"
        }
      ]
    },
    "3772": {
      "featureDefinition": "PE \u8BBE\u5907\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9",
        "\u8BBE\u5907\u8FDE\u63A5\u70B9",
        "PE \u8BBE\u5907\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "ERDE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1022,
          "variant": "A"
        },
        {
          "symbolName": "ERDE1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1023,
          "variant": "A"
        },
        {
          "symbolName": "ERDE2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1024,
          "variant": "A"
        }
      ]
    },
    "3774": {
      "featureDefinition": "\u7535\u611F\uFF0C\u5355\u76F8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u7535\u611F",
        "\u7535\u611F\uFF0C\u5355\u76F8",
        "\u7535\u611F\uFF0C\u5355\u76F8"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "FRTR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1025,
          "variant": "A"
        },
        {
          "symbolName": "L1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1026,
          "variant": "A"
        },
        {
          "symbolName": "LM1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1027,
          "variant": "A"
        },
        {
          "symbolName": "LM2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1028,
          "variant": "A"
        },
        {
          "symbolName": "L1_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1030,
          "variant": "A"
        },
        {
          "symbolName": "LMV1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 246193,
          "variant": "A"
        }
      ]
    },
    "3858": {
      "featureDefinition": "\u7AEF\u5B50\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50",
        "\u7AEF\u5B50,\u53EF\u53D8",
        "\u7AEF\u5B50\uFF0C\u53EF\u53D8"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "X13_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 223277,
          "variant": "A"
        },
        {
          "symbolName": "X19_B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 223279,
          "variant": "A"
        }
      ]
    },
    "3885": {
      "featureDefinition": "\u63D2\u5934\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5934",
        "\u63D2\u5934\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5934\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU2S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1056,
          "variant": "A"
        }
      ]
    },
    "3888": {
      "featureDefinition": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5934",
        "\u63D2\u5934\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5934\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XUS",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1058,
          "variant": "A"
        }
      ]
    },
    "3891": {
      "featureDefinition": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5934",
        "\u63D2\u5934\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5934\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU4S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1059,
          "variant": "A"
        }
      ]
    },
    "3892": {
      "featureDefinition": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5934",
        "\u63D2\u5934\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5934\uFF0C\u5E26PE\uFF0C5\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU5S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1060,
          "variant": "A"
        }
      ]
    },
    "3898": {
      "featureDefinition": "\u63D2\u5EA7\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5EA7",
        "\u63D2\u5EA7\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5EA7\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1061,
          "variant": "A"
        }
      ]
    },
    "3901": {
      "featureDefinition": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5EA7",
        "\u63D2\u5EA7\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1067,
          "variant": "A"
        },
        {
          "symbolName": "XU_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1069,
          "variant": "A"
        }
      ]
    },
    "3904": {
      "featureDefinition": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5EA7",
        "\u63D2\u5EA7\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "XU4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1068,
          "variant": "A"
        },
        {
          "symbolName": "XU5",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1071,
          "variant": "A"
        }
      ]
    },
    "3910": {
      "featureDefinition": "\u7AEF\u5B50\u6392\u5B9A\u4E49",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u7AEF\u5B50\u6392\u5B9A\u4E49",
        "\u7AEF\u5B50\u6392\u5B9A\u4E49",
        "\u7AEF\u5B50\u6392\u5B9A\u4E49"
      ],
      "leaf": true,
      "nameCount": 3,
      "symbols": [
        {
          "symbolName": "TDEF",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 1082,
          "variant": "A"
        }
      ]
    },
    "3913": {
      "featureDefinition": "\u63D2\u5934\u5B9A\u4E49\uFF0C\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7AEF\u5B50\u548C\u63D2\u5934",
        "\u63D2\u5934\u5B9A\u4E49",
        "\u63D2\u5934\u5B9A\u4E49",
        "\u63D2\u5934\u5B9A\u4E49\uFF0C\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "PDEF",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 1083,
          "variant": "A"
        }
      ]
    },
    "3932": {
      "featureDefinition": "\u90E8\u4EF6\u5B9A\u4E49",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u90E8\u4EF6",
        "\u90E8\u4EF6\u5B9A\u4E49",
        "\u90E8\u4EF6\u5B9A\u4E49"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "ADP",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 1084,
          "variant": "A"
        }
      ]
    },
    "3987": {
      "featureDefinition": "\u53D1\u7535\u673A\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u538B\u6E90\u548C\u53D1\u7535\u673A",
        "\u53D1\u7535\u673A",
        "\u53D1\u7535\u673A\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u53D1\u7535\u673A\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "G2GNR",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1387,
          "variant": "A"
        }
      ]
    },
    "3989": {
      "featureDefinition": "\u7535\u538B\u6E90\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u538B\u6E90\u548C\u53D1\u7535\u673A",
        "\u7535\u538B\u6E90",
        "\u7535\u538B\u6E90\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u538B\u6E90\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "BAT",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1386,
          "variant": "A"
        }
      ]
    },
    "3994": {
      "featureDefinition": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u53D8\u9891\u5668",
        "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
        "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "A3FILTER",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 4203,
          "variant": "A"
        },
        {
          "symbolName": "LSW1C",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 4209,
          "variant": "A"
        },
        {
          "symbolName": "LSW1B",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20497,
          "variant": "A"
        },
        {
          "symbolName": "LSW1A",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20498,
          "variant": "A"
        },
        {
          "symbolName": "AFILTER",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 120923,
          "variant": "A"
        }
      ]
    },
    "4035": {
      "featureDefinition": "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u534A\u5BFC\u4F53",
        "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "V",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 92584,
          "variant": "A"
        },
        {
          "symbolName": "VZ",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 92585,
          "variant": "A"
        },
        {
          "symbolName": "PHD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 92587,
          "variant": "A"
        }
      ]
    },
    "4036": {
      "featureDefinition": "\u534A\u5BFC\u4F53\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u534A\u5BFC\u4F53",
        "\u534A\u5BFC\u4F53\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u534A\u5BFC\u4F53\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "VTHY3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 92586,
          "variant": "A"
        }
      ]
    },
    "4061": {
      "featureDefinition": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u7535\u5BB9\u5668",
        "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
        "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "C",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20490,
          "variant": "A"
        },
        {
          "symbolName": "C4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20491,
          "variant": "A"
        },
        {
          "symbolName": "C5",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20492,
          "variant": "A"
        },
        {
          "symbolName": "C6",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20493,
          "variant": "A"
        },
        {
          "symbolName": "C3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20495,
          "variant": "A"
        },
        {
          "symbolName": "CU_MSP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 20496,
          "variant": "A"
        }
      ]
    },
    "4062": {
      "featureDefinition": "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u7535\u963B",
        "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "RP2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1260,
          "variant": "A"
        },
        {
          "symbolName": "RP4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1261,
          "variant": "A"
        }
      ]
    },
    "4063": {
      "featureDefinition": "\u7535\u963B\uFF0C\u5355\u76F8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u7535\u963B",
        "\u7535\u963B\uFF0C\u5355\u76F8",
        "\u7535\u963B\uFF0C\u5355\u76F8"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "R",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1250,
          "variant": "A"
        },
        {
          "symbolName": "RA",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1251,
          "variant": "A"
        },
        {
          "symbolName": "RCK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1252,
          "variant": "A"
        },
        {
          "symbolName": "RCP",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1253,
          "variant": "A"
        },
        {
          "symbolName": "RF",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1254,
          "variant": "A"
        },
        {
          "symbolName": "RP1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1255,
          "variant": "A"
        },
        {
          "symbolName": "RP3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1256,
          "variant": "A"
        },
        {
          "symbolName": "RST1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1257,
          "variant": "A"
        },
        {
          "symbolName": "RST2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1258,
          "variant": "A"
        },
        {
          "symbolName": "RV",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1259,
          "variant": "A"
        }
      ]
    },
    "4089": {
      "featureDefinition": "\u8026\u5408\u5668\uFF0C\u5355\u5411",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u8026\u5408\u5668",
        "\u8026\u5408\u5668\uFF0C\u5355\u5411",
        "\u8026\u5408\u5668\uFF0C\u5355\u5411"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "YK",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298853,
          "variant": "A"
        }
      ]
    },
    "4092": {
      "featureDefinition": "\u95F8\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u65E0PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u95F8",
        "\u95F8\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u95F8\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u65E0PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "YB3_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298852,
          "variant": "A"
        }
      ]
    },
    "4094": {
      "featureDefinition": "\u95F8\uFF0C\u5355\u5411",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u95F8",
        "\u95F8\uFF0C\u5355\u5411",
        "\u95F8\uFF0C\u5355\u5411"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "YB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298851,
          "variant": "A"
        }
      ]
    },
    "4096": {
      "featureDefinition": "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u6709PE",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u9600",
        "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
        "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u6709PE"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "Y1PE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298844,
          "variant": "A"
        }
      ]
    },
    "4099": {
      "featureDefinition": "\u9600\uFF0C\u5355\u5411",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u9600",
        "\u9600\uFF0C\u5355\u5411",
        "\u9600\uFF0C\u5355\u5411"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "Y1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 2073,
          "variant": "A"
        },
        {
          "symbolName": "Y11",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298841,
          "variant": "A"
        },
        {
          "symbolName": "Y11X",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298842,
          "variant": "A"
        },
        {
          "symbolName": "YX",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298843,
          "variant": "A"
        }
      ]
    },
    "4100": {
      "featureDefinition": "\u9600\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u9600\uFF0C\u95F8\u548C\u8026\u5408\u5668",
        "\u9600",
        "\u9600\uFF0C\u53EF\u53D8",
        "\u9600\uFF0C\u53EF\u53D8"
      ],
      "leaf": true,
      "nameCount": 3,
      "symbols": [
        {
          "symbolName": "Y2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298845,
          "variant": "A"
        },
        {
          "symbolName": "Y2X",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298846,
          "variant": "A"
        },
        {
          "symbolName": "Y_2Y_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298847,
          "variant": "A"
        },
        {
          "symbolName": "Y_2Y_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298848,
          "variant": "A"
        },
        {
          "symbolName": "Y_2Y_3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298849,
          "variant": "A"
        },
        {
          "symbolName": "Y_2Y_4",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 298850,
          "variant": "A"
        }
      ]
    },
    "4107": {
      "featureDefinition": "\u7EBF\u8DEF\u8FDE\u63A5\u5668",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8FDE\u63A5\u5206\u7EBF\u5668/\u7EBF\u8DEF\u8FDE\u63A5\u5668",
        "\u8FDE\u63A5\u5206\u7EBF\u5668/\u7EBF\u8DEF\u8FDE\u63A5\u5668",
        "\u7EBF\u8DEF\u8FDE\u63A5\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u7EBF\u8DEF\u8FDE\u63A5\u5668"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "LPE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 2808,
          "variant": "A"
        }
      ]
    },
    "4120": {
      "featureDefinition": "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u706F",
        "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "EH2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1114,
          "variant": "A"
        },
        {
          "symbolName": "EH3",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1115,
          "variant": "A"
        },
        {
          "symbolName": "EHX2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1116,
          "variant": "A"
        },
        {
          "symbolName": "EHX1_2",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1117,
          "variant": "A"
        }
      ]
    },
    "4127": {
      "featureDefinition": "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u52A0\u70ED\u5668",
        "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
        "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 4,
      "symbols": [
        {
          "symbolName": "RE",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1118,
          "variant": "A"
        },
        {
          "symbolName": "RE_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1119,
          "variant": "A"
        }
      ]
    },
    "4135": {
      "featureDefinition": "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "G22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1194,
          "variant": "A"
        },
        {
          "symbolName": "GBOX22",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1221,
          "variant": "A"
        }
      ]
    },
    "4138": {
      "featureDefinition": "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
        "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "G23",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1208,
          "variant": "A"
        },
        {
          "symbolName": "G32",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1209,
          "variant": "A"
        },
        {
          "symbolName": "GBOX23",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1222,
          "variant": "A"
        },
        {
          "symbolName": "GBOX32",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1223,
          "variant": "A"
        }
      ]
    },
    "4140": {
      "featureDefinition": "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u53D8\u9891\u5668\uFF0C\u53D8\u538B\u5668\u548C\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668",
        "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
        "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "G33",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1220,
          "variant": "A"
        },
        {
          "symbolName": "GBOX33",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1224,
          "variant": "A"
        }
      ]
    },
    "4142": {
      "featureDefinition": "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u5B50\u548C\u903B\u8F91\u7EC4\u4EF6",
        "\u7535\u963B",
        "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
        "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "RM",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1262,
          "variant": "A"
        },
        {
          "symbolName": "RM1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 1263,
          "variant": "A"
        }
      ]
    },
    "4170": {
      "featureDefinition": "\u6BCD\u7EBF",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u7535\u6C14\u5DE5\u7A0B\u7684\u7279\u6B8A\u529F\u80FD",
        "\u6BCD\u7EBF\u5B9A\u4E49",
        "\u6BCD\u7EBF\u5B9A\u4E49",
        "\u6BCD\u7EBF"
      ],
      "leaf": true,
      "nameCount": 2,
      "symbols": [
        {
          "symbolName": "BBDEF",
          "symbolLibraryName": "SPECIAL",
          "symbolId": 2252,
          "variant": "A"
        }
      ]
    },
    "4447": {
      "featureDefinition": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "featurePath": [
        "\u7535\u6C14\u5DE5\u7A0B",
        "\u8017\u7535\u8BBE\u5907\uFF08\u7535\u673A\uFF0C\u52A0\u70ED\u5668\uFF0C\u706F\uFF09",
        "\u7535\u673A",
        "\u7535\u673A\uFF0C\u53EF\u53D8",
        "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8"
      ],
      "leaf": true,
      "nameCount": 1,
      "symbols": [
        {
          "symbolName": "M2M_2STB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 106863,
          "variant": "A"
        },
        {
          "symbolName": "M2S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251920,
          "variant": "A"
        },
        {
          "symbolName": "M2W_2T",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251921,
          "variant": "A"
        },
        {
          "symbolName": "M2YD",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251922,
          "variant": "A"
        },
        {
          "symbolName": "M2YD_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251923,
          "variant": "A"
        },
        {
          "symbolName": "M3S",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251924,
          "variant": "A"
        },
        {
          "symbolName": "M3_1STB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251925,
          "variant": "A"
        },
        {
          "symbolName": "M3_1T",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251926,
          "variant": "A"
        },
        {
          "symbolName": "M6",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251927,
          "variant": "A"
        },
        {
          "symbolName": "M6SCHL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251928,
          "variant": "A"
        },
        {
          "symbolName": "M6SCHL_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251929,
          "variant": "A"
        },
        {
          "symbolName": "M6_1",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251930,
          "variant": "A"
        },
        {
          "symbolName": "M6_1STB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251938,
          "variant": "A"
        },
        {
          "symbolName": "M6_1T",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251941,
          "variant": "A"
        },
        {
          "symbolName": "M9SCHL",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251942,
          "variant": "A"
        },
        {
          "symbolName": "M9SCHL_T",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251943,
          "variant": "A"
        },
        {
          "symbolName": "M9_2STB",
          "symbolLibraryName": "IEC_SYS_Symbol",
          "symbolId": 251944,
          "variant": "A"
        }
      ]
    }
  };

  // packages/ads-mapper/dist/macro-map.js
  var VERIFIED_PIN_COUNT = {
    K: 2,
    // sid 325  A1[0,-25] A2[0,25]
    S: 2,
    // sid 396  13[0,-25] 14[0,25]
    O: 2,
    // sid 419
    QL3: 6,
    // sid 524  极间距 40mm
    Q1: 6,
    // sid 877
    // ---- variant-content-batch-2.json（在线实测，变体 A–H 逐变体 pin 数一致）----
    FA1: 2,
    // sid 510  offset [-36.815,-20]  idx 1,2
    FA2: 4,
    // sid 514  offset [-36.815,-20]  idx 1..4  极间距 80mm
    FA3: 6,
    // sid 522  offset [-36.815,-20]  idx 1..6  极间距 40mm
    FA4: 8,
    // sid 520  offset [-36.815,-20]  idx 1..8  极间距 40mm
    KUB: 2,
    // sid 659  offset [-20,-20]      idx 1,2
    KUN: 2,
    // sid 660  offset [-20,-20]      idx 1,2
    /**
     * PHSDL（并联相间母线定义，sid 191，只有变体 A）**没有连接点**，
     * 实测 `pins=[]`、offset [0,0]。这里记 0 而不是省略：
     * 省略会走 `verified == null` 分支报 SYSTEM_DEFAULT（把「已确认无引脚」
     * 误报成「未取到」）。0 参与比较时判定用 `verified == null` 而非真值判断，
     * 故 0 不会被当成缺测；EDZ 若给了非空代号则正确报 COUNT_MISMATCH。
     */
    PHSDL: 0
  };
  var SYMBOL_WHITELIST = {
    // 断路器：极数语义已由目标本身表达，取基础形
    \u5355\u76F8\u65AD\u8DEF\u5668: "FA1",
    \u4E24\u6781\u65AD\u8DEF\u5668: "FA2",
    \u4E09\u6781\u65AD\u8DEF\u5668: "FA3",
    \u56DB\u6781\u65AD\u8DEF\u5668: "FA4",
    // 触点
    "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9": "S",
    "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9": "O",
    "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9": "W2",
    // 线圈
    "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD": "K",
    "\u7EBF\u5708,\u5E38\u89C4": "KP",
    // 注意：KUN/KUB 属「欠压/过压脱扣」，不是 4 连接点线圈。
    // 4 连接点线圈在库内只有带前导空格的别名（" KAR4" / " KM4"）。
    "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9": "KAR4",
    "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,4\u4E2A\u8FDE\u63A5\u70B9": "KM4",
    "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9": "KUN",
    "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9": "KUB",
    // 开关
    "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9": "Q1",
    "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781": "QL3",
    "\u4E09\u6781\u5B89\u5168\u5F00\u5173": "Q_3L",
    // 库内无裸 `Q4`，四极常开只有 Q4_1 / Q4_2 等派生形
    "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9": "Q4_1",
    "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9": "BSD",
    "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9": "BOD",
    // 保护
    "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781": "FI_2_01",
    "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781": "FI_4_01",
    // 其它
    \u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF: "PHSDL",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "XF",
    /* ---- #35 固化：92 个启发式多符号目标的官方裁定 ----
     *
     * 判据：平台符号快照（system-symbols.json，725 符号）里每个符号带
     * 官方 `featureName` 绑定。启发式选中的符号若其绑定 == 目标功能定义，
     * 即「官方背书」，选择正确，固化进白名单消除启发式不确定性。
     * 取证脚本：.scratch/audit-whitelist-verdict.mjs（可重跑）。
     * 结果：91 条官方背书 + 1 条 SPECIAL 库裁定（PLCCP），0 条无解。
     * 原「34 个可疑长名」全部被官方绑定证明是正确选择（如 X4_B 的官方
     * 绑定就是「端子，常规，带有鞍型跳线，4个连接点」，库内无裸 X4）。
     */
    "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9": "SOA",
    "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9": "SSA",
    "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9": "SW2A",
    "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "V",
    "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1": "SCHB1",
    "\u4FDD\u62A4\u7535\u8DEF,RC\u7F51\u7EDC": "RCK2",
    "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8": "LSW1A",
    "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "TV",
    "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE": "T11",
    "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9": "SPT3ST",
    "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE": "T3DRDR",
    "\u6B65\u8FDB\u7535\u673A": "M_STEPP_1",
    "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9": "XU",
    "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "XU4",
    "\u5E38\u95ED\u89E6\u70B9,\u4E3B\u89E6\u70B9": "OL",
    "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9": "SL",
    "\u5355\u6781\u5B89\u5168\u5F00\u5173": "Q_1L",
    "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173": "FS",
    "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE": "M2G",
    "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "EH2",
    "\u706F\uFF0C\u5355\u4E2A": "H",
    "\u7535\u611F\uFF0C\u5355\u76F8": "L1",
    "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8": "M6",
    "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781": "KAS",
    "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E24\u6781": "QL2",
    "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u56DB\u6781": "QL4_1ML",
    "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8": "C",
    "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9": "RP2",
    "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "RM",
    "\u7535\u963B\uFF0C\u5355\u76F8": "R",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "X4_NB",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C5\u4E2A\u8FDE\u63A5\u70B9": "X5_NB",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C6\u4E2A\u8FDE\u63A5\u70B9": "X6_NB",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C7\u4E2A\u8FDE\u63A5\u70B9": "X7_NB",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C8\u4E2A\u8FDE\u63A5\u70B9": "X8_NB",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "X",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9": "X3_B",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "X4_B",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9": "X5_B",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9": "X6_B",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9": "X7_B",
    "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9": "X8_B",
    "\u7AEF\u5B50\uFF0C\u53EF\u53D8": "X13_B",
    "\u9600\uFF0C\u5355\u5411": "Y1",
    "\u9600\uFF0C\u53EF\u53D8": "Y2",
    "\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "XSD",
    "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488": "XBS",
    "\u5149\u6805\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SOLRX",
    "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9": "SLS",
    "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SSLR",
    "\u5149\u6805\uFF0C\u53D1\u5C04\u5668": "SLSAC",
    "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "RE",
    "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE": "M2W",
    "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SOUS",
    "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u63A5\u89E6\u64CD\u4F5C": "SONS1",
    "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9": "SSNS1",
    "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SSUS",
    "\u5F00\u5173\uFF0C\u4E24\u6781\u5E38\u5F00\u89E6\u70B9": "Q2",
    "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9": "BWD",
    "\u4E24\u6781\u5B89\u5168\u5F00\u5173": "Q_2L",
    "\u4E24\u6781\u7194\u65AD\u5668": "F2",
    "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173": "FS2",
    "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,4\u4E2A\u8FDE\u63A5\u70B9": "KL4S",
    "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "BT",
    "\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "XBD",
    "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173": "FS3",
    "\u4E09\u76F8\u7535\u673A": "M3",
    "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SODS",
    "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90": "SSDS",
    "\u56DB\u6781\u5B89\u5168\u5F00\u5173": "Q_4L",
    "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9": "K_3",
    "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9": "K_4",
    "\u7EBF\u5708,\u81EA\u6291\u5236\u7EE7\u7535\u5668": "KL2S",
    "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9": "SOG",
    "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9": "SSG",
    "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9": "SW2G",
    "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A": "HP",
    "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9": "G22",
    "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9": "G23",
    "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9": "G33",
    "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9": "PA",
    "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6": "W2AV",
    "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D": "W2_VES_1",
    "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6": "W2RV",
    "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6": "W2ARV",
    "\u8F6C\u6362\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E": "W2TA",
    "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408": "W2_SWR",
    "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408": "W2_SWL",
    "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408": "W2_SWB",
    "\u8F6C\u6362\u89E6\u70B9,\u6EDE\u540E": "W2_NES_1",
    "PE \u8BBE\u5907\u8FDE\u63A5\u70B9": "ERDE",
    // PLC 连接点：PLCCP 属 SPECIAL 库（平台菜单 graphName，featureId 3487-3495 官方引用）；
    // IEC 快照只覆盖 IEC_SYS_Symbol 故无绑定记录，但平台菜单确证其为官方 PLC 连接点图形。
    "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4": "PLCCP"
  };
  function isTrimmedAlias(name) {
    return name !== name.trim();
  }
  function poleCountFromTokens(pins) {
    const toks = [
      ...new Set(pins.map((s) => String(s ?? "").trim()).filter((s) => /^\d+(\/\d+)?$/.test(s)))
    ];
    if (!toks.length)
      return 0;
    const slash = toks.some((s) => s.includes("/"));
    const n2 = slash ? toks.length : Math.floor(toks.length / 2);
    return Math.max(0, Math.min(4, n2));
  }
  var POLE_BY_DEFINITION = {
    \u5355\u76F8\u65AD\u8DEF\u5668: 1,
    \u4E24\u6781\u65AD\u8DEF\u5668: 2,
    \u4E09\u6781\u65AD\u8DEF\u5668: 3,
    \u56DB\u6781\u65AD\u8DEF\u5668: 4
  };
  var DEFINITION_BY_POLE = {
    1: "\u5355\u76F8\u65AD\u8DEF\u5668",
    2: "\u4E24\u6781\u65AD\u8DEF\u5668",
    3: "\u4E09\u6781\u65AD\u8DEF\u5668",
    4: "\u56DB\u6781\u65AD\u8DEF\u5668"
  };
  var BY_ID = new Map(Object.entries(MACRO_TARGETS));
  var BY_NAME = /* @__PURE__ */ new Map();
  for (const t of Object.values(MACRO_TARGETS)) {
    const list = BY_NAME.get(t.featureDefinition) ?? [];
    list.push(t);
    BY_NAME.set(t.featureDefinition, list);
  }
  function macroTargetByName(name) {
    const list = BY_NAME.get(name);
    if (!list?.length)
      return null;
    if (list.length === 1)
      return list[0];
    return null;
  }
  function macroTargetById(featureId) {
    return BY_ID.get(String(featureId)) ?? null;
  }
  function tokensOf(row2) {
    const s = row2.linkPointIndex;
    if (!s)
      return [];
    return String(s).split(/[\s¶]+/).map((x) => x.trim()).filter(Boolean);
  }
  function chooseSymbol(target, policy) {
    const usable = target.symbols.filter((s) => s.symbolName.trim().length > 0);
    if (!usable.length) {
      return {
        choice: null,
        note: {
          code: "MACRO_NO_SYMBOL",
          message: `\u529F\u80FD\u300C${target.featureDefinition}\u300D\u5728\u7CFB\u7EDF\u5E93\u4E2D\u65E0\u53EF\u7528\u7B26\u53F7`
        }
      };
    }
    const want = SYMBOL_WHITELIST[target.featureDefinition];
    if (want) {
      const hit = usable.find((s) => s.symbolName.trim() === want);
      if (hit)
        return { choice: toChoice(hit, "whitelist") };
      return {
        choice: null,
        note: {
          code: "MACRO_WHITELIST_MISS",
          message: `\u529F\u80FD\u300C${target.featureDefinition}\u300D\u767D\u540D\u5355\u7B26\u53F7 ${want} \u4E0D\u5728\u8BE5\u76EE\u6807\u7684\u7B26\u53F7\u5217\u8868\u4E2D`,
          detail: { available: usable.map((s) => s.symbolName) }
        }
      };
    }
    if (policy === "whitelist-only") {
      return {
        choice: null,
        note: {
          code: "MACRO_SYMBOL_NOT_WHITELISTED",
          message: `\u529F\u80FD\u300C${target.featureDefinition}\u300D\u672A\u5217\u5165\u7B26\u53F7\u767D\u540D\u5355\uFF08\u7B56\u7565 whitelist-only\uFF09`
        }
      };
    }
    if (usable.length === 1)
      return { choice: toChoice(usable[0], "unique") };
    if (policy === "unique-only") {
      return {
        choice: null,
        note: {
          code: "MACRO_SYMBOL_AMBIGUOUS",
          message: `\u529F\u80FD\u300C${target.featureDefinition}\u300D\u6709 ${usable.length} \u4E2A\u5019\u9009\u7B26\u53F7\uFF08\u7B56\u7565 unique-only\uFF09`,
          detail: { candidates: usable.map((s) => s.symbolName) }
        }
      };
    }
    const clean = usable.filter((s) => !isTrimmedAlias(s.symbolName));
    const pool = clean.length ? clean : usable;
    const sorted = [...pool].sort((a, b) => a.symbolName.length - b.symbolName.length || a.symbolName.localeCompare(b.symbolName));
    const pick = sorted[0];
    return {
      choice: toChoice(pick, "shortest"),
      note: {
        code: "MACRO_SYMBOL_HEURISTIC",
        message: `\u529F\u80FD\u300C${target.featureDefinition}\u300D\u6709 ${usable.length} \u4E2A\u5019\u9009\u7B26\u53F7\uFF0C\u6309\u6700\u77ED\u540D\u9009 ${pick.symbolName}\uFF0C\u5BFC\u5165\u524D\u8BF7\u786E\u8BA4`,
        detail: { picked: pick.symbolName, candidates: usable.map((s) => s.symbolName) }
      }
    };
  }
  function toChoice(s, via) {
    return {
      // 库内别名带前导空格；客户端两侧都 trim，写 trim 后的名更稳
      symbolName: s.symbolName.trim(),
      symbolLibraryName: s.symbolLibraryName,
      variant: s.variant,
      via
    };
  }
  function planMacro(featureRows, options = {}) {
    const symbolPolicy = options.symbolPolicy ?? "shortest";
    const pinPolicy = options.pinPolicy ?? "override-verified";
    const blockers = [];
    const rows = [];
    if (!featureRows.length) {
      return {
        eligible: false,
        rows: [],
        blockers: [{ code: "MACRO_NO_FEATURE_ROWS", message: "\u90E8\u4EF6\u65E0\u529F\u80FD\u884C\uFF0C\u65E0\u6CD5\u4EA7\u5B8F" }]
      };
    }
    if (featureRows.some((row2) => isDevicePoint(row2.featureDefinition) || row2.symbolLibraryName === "SPECIAL" && row2.symbolName === "DCP2")) {
      return {
        eligible: false,
        rows: [],
        blockers: [{ code: "MACRO_DEVICE_POINTS", message: "\u4FDD\u7559\u8BBE\u5907\u8FDE\u63A5\u70B9\u4EE3\u53F7\uFF0C\u8DF3\u8FC7\u4F1A\u8986\u76D6\u529F\u80FD\u884C\u7684\u5408\u6210\u5B8F" }]
      };
    }
    if (featureRows.some((row2) => row2.symbolLibraryName === "SPECIAL" && row2.symbolName === "CDP" && row2.cableColor)) {
      return {
        eligible: false,
        rows: [],
        blockers: [{ code: "MACRO_SOURCE_POINTS", message: "\u4FDD\u7559\u7535\u7F06\u82AF\u7EBF\u989C\u8272\u3001\u622A\u9762\u79EF\u548C\u5355\u4F4D\uFF0C\u8DF3\u8FC7\u4F1A\u8986\u76D6\u529F\u80FD\u884C\u7684\u5408\u6210\u5B8F" }]
      };
    }
    if (featureRows.some((row2) => isConnectorDefinition(row2.featureDefinition))) {
      return {
        eligible: false,
        rows: [],
        blockers: [{ code: "MACRO_SOURCE_POINTS", message: "\u4FDD\u7559\u63D2\u5934\u5B9A\u4E49\u548C\u63D2\u9488\u4EE3\u53F7\uFF0C\u8DF3\u8FC7\u4F1A\u8986\u76D6\u529F\u80FD\u884C\u7684\u5408\u6210\u5B8F" }]
      };
    }
    if (featureRows.some((row2) => !row2.symbolName && isSourcePoint(row2.featureDefinition))) {
      return {
        eligible: false,
        rows: [],
        blockers: [{ code: "MACRO_SOURCE_POINTS", message: "\u4FDD\u7559 PLC \u6216\u7279\u6B8A\u89E6\u70B9\u4EE3\u53F7\u53CA\u63CF\u8FF0\uFF0C\u8DF3\u8FC7\u53EF\u80FD\u8986\u76D6\u529F\u80FD\u884C\u7684\u5408\u6210\u5B8F" }]
      };
    }
    featureRows.forEach((row2, i) => {
      const original = String(row2.featureDefinition ?? "").trim();
      if (!original) {
        blockers.push({
          code: "MACRO_ROW_NO_DEFINITION",
          message: `\u7B2C ${i + 1} \u884C\u529F\u80FD\u65E0\u529F\u80FD\u5B9A\u4E49\u540D`
        });
        return;
      }
      const sourcePins = tokensOf(row2);
      const notes = [];
      let target = macroTargetByName(original);
      let refined = false;
      if (!target && original === "\u65AD\u8DEF\u5668") {
        const pole = options.poleCount || poleCountFromTokens(sourcePins);
        const nm = DEFINITION_BY_POLE[pole];
        target = nm ? macroTargetByName(nm) : null;
        if (target) {
          refined = true;
          notes.push({
            code: "MACRO_POLE_REFINED",
            message: `\u529F\u80FD\u300C\u65AD\u8DEF\u5668\u300D\u6309 ${pole} \u6781\u7EC6\u5316\u4E3A\u300C${nm}\u300D`,
            detail: { poleCount: pole, from: original, to: nm }
          });
        } else {
          blockers.push({
            code: "MACRO_POLE_UNKNOWN",
            message: `\u529F\u80FD\u300C\u65AD\u8DEF\u5668\u300D\u65E0\u6CD5\u5224\u5B9A\u6781\u6570\uFF08pole=${pole}\uFF09\uFF0C\u4E0D\u4EA7\u5B8F`,
            detail: { pins: sourcePins }
          });
          return;
        }
      }
      if (!target) {
        blockers.push({
          code: "MACRO_TARGET_UNRESOLVED",
          message: `\u529F\u80FD\u300C${original}\u300D\u65E0\u5BF9\u5E94\u5B8F\u76EE\u6807\uFF08\u91CD\u540D\u6216\u4E0D\u5728\u7CFB\u7EDF\u529F\u80FD\u6811\uFF09`
        });
        return;
      }
      const { choice, note } = chooseSymbol(target, symbolPolicy);
      if (note) {
        if (!choice)
          blockers.push(note);
        else
          notes.push(note);
      }
      if (!choice)
        return;
      let pins = null;
      const verified = VERIFIED_PIN_COUNT[choice.symbolName];
      if (pinPolicy !== "system" && sourcePins.length) {
        if (pinPolicy === "override-all") {
          pins = sourcePins;
          if (verified != null && sourcePins.length > verified) {
            notes.push({
              code: "MACRO_PINS_TRUNCATED",
              message: `\u7B26\u53F7 ${choice.symbolName} \u7CFB\u7EDF\u4EC5 ${verified} \u4E2A\u8FDE\u63A5\u70B9\uFF0CEDZ \u7ED9\u51FA ${sourcePins.length} \u4E2A\uFF0C\u8D85\u51FA\u90E8\u5206\u88AB\u5E73\u53F0\u9759\u9ED8\u4E22\u5F03`,
              detail: { system: verified, source: sourcePins.length }
            });
          }
        } else if (verified == null) {
          notes.push({
            code: "MACRO_PINS_SYSTEM_DEFAULT",
            message: `\u7B26\u53F7 ${choice.symbolName} \u7684\u7CFB\u7EDF\u8FDE\u63A5\u70B9\u6570\u79BB\u7EBF\u672A\u53D6\u5230\uFF0C\u4FDD\u7559\u7CFB\u7EDF\u9ED8\u8BA4\u4EE3\u53F7\uFF08EDZ \u539F\u503C\u8BB0\u5165\u6269\u5C55\u5907\u6CE8\uFF09`,
            detail: { sourcePins }
          });
        } else if (sourcePins.length !== verified) {
          notes.push({
            code: "MACRO_PINS_COUNT_MISMATCH",
            message: `\u7B26\u53F7 ${choice.symbolName} \u7CFB\u7EDF ${verified} \u4E2A\u8FDE\u63A5\u70B9\uFF0CEDZ \u7ED9\u51FA ${sourcePins.length} \u4E2A\uFF0C\u6570\u91CF\u4E0D\u7B49\u6545\u4E0D\u8986\u76D6`,
            detail: { system: verified, sourcePins }
          });
        } else {
          pins = sourcePins;
        }
      } else if (sourcePins.length && pinPolicy === "system") {
        notes.push({
          code: "MACRO_PINS_SYSTEM_DEFAULT",
          message: `\u6309\u7B56\u7565\u4FDD\u7559\u7B26\u53F7 ${choice.symbolName} \u7684\u7CFB\u7EDF\u9ED8\u8BA4\u8FDE\u63A5\u70B9\u4EE3\u53F7\uFF08EDZ \u539F\u503C\u8BB0\u5165\u6269\u5C55\u5907\u6CE8\uFF09`,
          detail: { sourcePins }
        });
      }
      rows.push({
        featureDefinition: target.featureDefinition,
        featurePath: target.featurePath,
        featureId: Number(Object.entries(MACRO_TARGETS).find(([, t]) => t === target)?.[0] ?? 0),
        symbol: choice,
        pins,
        sourcePins,
        isMain: row2.isMainFunction === true || i === 0 && !featureRows.some((r) => r.isMainFunction),
        originalDefinition: refined ? original : target.featureDefinition,
        notes
      });
    });
    if (blockers.length)
      return { eligible: false, rows, blockers };
    const mainIdx = rows.findIndex((r) => r.isMain);
    if (mainIdx > 0) {
      const [m] = rows.splice(mainIdx, 1);
      rows.unshift(m);
    } else if (mainIdx < 0 && rows.length) {
      rows[0].isMain = true;
    }
    return { eligible: true, rows, blockers: [] };
  }
  function breakerDefinition(pole) {
    return DEFINITION_BY_POLE[pole] ?? null;
  }
  function poleOfDefinition(name) {
    return POLE_BY_DEFINITION[name] ?? 0;
  }

  // packages/ads-mapper/dist/cable.js
  function cableTemplates(part, features) {
    const source = part.eplan_source;
    if (!source)
      return;
    const records = sourceTemplates(part);
    const codes = records.map((t) => t.definition.join("/"));
    if (!codes.length || codes.some((c) => c !== "400/1/1" && c !== "4/1/4"))
      return;
    const attrs = new Map([...source.part.attributes, ...source.variant?.attributes ?? []]);
    const count = attrs.get("P_ARTICLE_CABLEWIRECOUNT")?.trim();
    if (codes.length < 2 || codes[0] !== "400/1/1" || records[0].raw.trim() || records[0].plug || count !== String(records.length - 1) || features.length !== records.length - 1)
      return [];
    const size = attrs.get("P_ARTICLE_CABLEWIRECROSSSECTION")?.trim() ?? "";
    const unit = attrs.get("P_ARTICLE_WIRECROSSSECTION_UNIT")?.trim();
    const designation = attrs.get("P_ARTICLE_CABLEDESIGNATION") ?? "";
    if (size) {
      const spec = designation.match(/\b(\d+)[Gx](\d+(?:[.,]\d+)?)\s*mm²/i);
      if (unit !== "1" || !spec || spec[1] !== count || spec[2] !== size || !(Number(size.replace(",", ".")) > 0))
        return [];
    } else if (unit && unit !== "0")
      return [];
    const result = [];
    for (const [i, t] of records.entries()) {
      const target = MACRO_TARGETS[i === 0 ? "3764" : "3429"];
      if (!t.unique || target?.nameCount !== 1 || target.symbols.length !== 1)
        return [];
      const { symbolName, symbolLibraryName } = target.symbols[0];
      const row2 = {
        id: i + 1,
        isMainFunction: i === 0 && !t.forbidMain,
        linkPointIndex: null,
        featureDefinition: target.featureDefinition,
        symbolName,
        symbolLibraryName
      };
      if (t.description)
        row2.featureDesc = t.description;
      if (t.desc)
        row2.linkPointDesc = t.desc;
      if (i > 0) {
        const color = t.raw.trim();
        const f = features[i - 1];
        if (codes[i] !== "4/1/4" || !/^[A-Za-z0-9]+$/.test(color) || t.plug !== size || f.index !== i - 1 || !verifiedTemplate(f, i, t) || f.pins?.length !== 1 || f.pins[0] !== (size ? size + "." + color : color))
          return [];
        row2.cableColor = color;
        if (size) {
          row2.cabDiameter = size;
          row2.cabUnit = "mm\xB2";
        }
      }
      result.push({ row: row2, target });
    }
    return result;
  }

  // packages/ads-mapper/dist/ema-connections.js
  function pinGraph(symbol, matched, topology, routeRows) {
    const pins = symbol.pins ?? [];
    const bridges = symbol.bridges ?? [];
    const isPin = (index) => Number.isInteger(index) && index >= 0 && index < pins.length;
    const valid = bridges.filter(([a, b]) => isPin(a) && isPin(b) && a !== b);
    return {
      pins: pins.map((p, i) => ({
        label: p.label,
        pos: p.pos,
        internal: p.internal,
        object: p.source_object ?? topology?.ports[i].object ?? matched?.[i].object,
        slot: p.source_slot ?? topology?.ports[i].slot,
        direction: topology?.ports[i].direction,
        featureRowId: routeRows?.get(i),
        description: p.description,
        unnamed: p.unnamed
      })),
      // Zero-based indices reference this array, including internal pins.
      bridges: valid,
      invalidBridgeCount: bridges.length - valid.length
    };
  }
  function groupedPorts(part) {
    const result = /* @__PURE__ */ new Map();
    const candidates = /* @__PURE__ */ new Map();
    const signature = (view, source) => JSON.stringify([view.macro_source?.path, source.designations, source.descriptions]);
    for (const view of part.variants ?? []) {
      if (view.function_type !== 1 || !view.macro_source?.path)
        continue;
      for (const { applied, source, slots } of view.library_anchors ?? []) {
        if (!applied || !/^SPECIAL\/(260|264|265)\/6$/.test(source.master) || source.designations.length !== slots.length || !view.ema_functions?.some((r) => r.object === source.object && r.definition.join("/") === "300/4/1"))
          continue;
        const key3 = signature(view, source);
        const list = candidates.get(key3) ?? [];
        list.push({ object: source.object, variant: view.variant_id, plug: source.plug });
        candidates.set(key3, list);
      }
    }
    if (!candidates.size)
      return result;
    const templates = templateTargets(part);
    const labels = /* @__PURE__ */ new Map();
    for (const f of part.features) {
      if (f.feature_type !== "function-template" || f.pins?.length !== 1)
        continue;
      const label2 = f.pins[0];
      labels.set(label2, !labels.has(label2) && templates.get(f)?.definition === "300/4/1");
    }
    for (const view of part.variants ?? []) {
      const expected = view.function_type === 2 ? "SPECIAL/236/2" : view.function_type === 4 ? "SPECIAL/13/7" : null;
      if (!expected)
        continue;
      for (const { source, slots, applied } of view.library_anchors ?? []) {
        if (applied || source.master !== expected || !source.plug || slots.length !== 1 || source.designations.length < 2 || source.designations.some((n2) => !n2 || /^\.+$/.test(n2)))
          continue;
        const matches = candidates.get(signature(view, source))?.filter((m) => !m.plug || m.plug === source.plug);
        const terminals = source.designations.map((n2) => source.plug + "." + n2);
        if (matches?.length !== 1 || terminals.some((t) => !labels.get(t)) || new Set(terminals).size !== terminals.length)
          continue;
        const links = result.get(view) ?? [];
        links.push({
          object: source.object,
          plug: source.plug,
          terminals,
          multilineObject: matches[0].object,
          multilineVariant: matches[0].variant
        });
        result.set(view, links);
      }
    }
    return result;
  }
  function routeRowLookup(part, rows) {
    const unique = (map, key3, value) => map.set(key3, map.has(key3) ? void 0 : value);
    const targets = /* @__PURE__ */ new Map();
    for (const [feature, match] of templateTargets(part)) {
      if (!feature.pins?.length || !match.target || !match.definition.startsWith("1302/"))
        continue;
      const label2 = feature.pins.flatMap((p) => p.split("\xB6")).filter(Boolean).join(" ");
      unique(targets, label2, match.definition);
    }
    const byLabel = /* @__PURE__ */ new Map();
    for (const row2 of rows)
      if (row2.linkPointIndex)
        unique(byLabel, row2.linkPointIndex, row2);
    return (view, graph, all = false) => {
      if (!all && !graph.routes?.length)
        return;
      const objects = /* @__PURE__ */ new Map();
      const matches = /* @__PURE__ */ new Map();
      for (const f of view.ema_functions ?? []) {
        if (!f.special || f.plug || !f.designation)
          continue;
        const slots = f.designation.split(";").map((s) => s.trim());
        const label2 = slots[0];
        if (!label2 || /^\.+$/.test(label2) || slots.some((n2) => n2 && n2 !== label2))
          continue;
        const [category, group, id] = f.definition;
        if (category !== "1302" || !(group === "1" && f.master === "17" && slots.length === 1 || group === "2" && f.master === "22" && slots.length <= 2))
          continue;
        unique(objects, label2, f.object);
        const index = slots.filter(Boolean).join(" ");
        const row2 = byLabel.get(index);
        const dual = group === "2" && row2?.symbolLibraryName === "SPECIAL" && row2.symbolName === "DCP2" && (id === "1" ? !row2.featureDesc : !!row2.featureDesc && row2.featureDesc === dualDescription(id));
        if (targets.get(index) === f.definition.join("/") && row2?.id != null && (dual || row2.featureDefinition === devicePointName([category, "1", id])))
          matches.set(f.object, row2.id);
      }
      const result = /* @__PURE__ */ new Map();
      const indices = all ? graph.ports.keys() : graph.routes.flatMap((r) => [r.from, r.to]);
      for (const i of indices) {
        const pin = view.symbol.pins[i];
        const port = graph.ports[i];
        if (!pin?.label || pin.unnamed || !port || objects.get(pin.label) !== port.object)
          continue;
        const id = matches.get(port.object);
        if (id != null)
          result.set(i, id);
      }
      return result;
    };
  }
  function emaConnections(part, rows, linkWindow, dual, plc2, ports = groupedPorts(part)) {
    const linkRoutes = dual || part.variants?.some((v) => v.topology?.routes?.length) ? routeRowLookup(part, rows) : void 0;
    return (part.variants ?? []).flatMap((v) => {
      const { symbol, connection_markers: markers, transfers, connections, unresolved } = v;
      if (!symbol)
        return [];
      const devices2 = v.devices?.filter((d) => d.symbol.bridges?.length).map((d) => ({
        tag: d.tag,
        position: d.position,
        ...pinGraph(d.symbol)
      }));
      const objects = v.ema_functions;
      const graph = v.topology?.ports.length === symbol.pins?.length ? v.topology : void 0;
      if (!(symbol.bridges?.length || devices2?.length || markers?.length || transfers?.length || connections || graph || objects?.length || unresolved?.length || v.library_anchors?.length))
        return [];
      const window = plc2?.get(v);
      const complex = dual?.view === v ? dual : void 0;
      const plan = window?.plan ?? complex;
      const rowMap = graph && linkRoutes?.(v, graph, !!complex);
      const routed = complex ? new Set(graph?.routes?.flatMap((r) => [r.from, r.to])) : void 0;
      const routeRows = routed && rowMap ? new Map([...rowMap].filter(([pin]) => routed.has(pin))) : rowMap;
      const windowPins = complex ? complex.links.map((l) => ({
        ...l,
        primaryPin: l.pin,
        featureRowId: rowMap?.get(l.pin),
        matchingRowCount: rowMap?.has(l.pin) ? 1 : 0
      })) : window?.links ?? linkWindow?.(v);
      return [{
        path: v.macro_source?.path,
        functionType: v.function_type,
        variantId: v.variant_id,
        ...pinGraph(symbol, devicePins(v), graph, routeRows),
        objects,
        markers,
        transfers,
        connections,
        unresolved,
        devices: devices2,
        libraryAnchors: v.library_anchors,
        groupedPorts: ports.get(v),
        windowPins,
        plcFrames: window?.frames,
        plcBoxCount: window?.boxCount,
        plcKind: window?.kind,
        plcOriginShift: window?.originShift,
        hiddenPlcPin: window?.hiddenPin,
        foldedPins: complex?.foldedPins,
        isolatedBreaks: complex?.isolatedBreaks,
        nativeJunctions: plan?.nativeJunctions,
        wireIssues: window?.plan?.issues ?? complex?.wireIssues,
        nativeWires: plan?.nativeWires,
        windowOriginShift: complex?.originShift ?? (window?.plan && window.originShift),
        topology: graph && {
          junctionLinks: graph.junction_links,
          transferPins: graph.transfer_pins,
          candidates: graph.candidates,
          blocked: graph.blocked,
          routes: graph.routes,
          untraced: graph.untraced
        }
      }];
    });
  }
  function applyEmaDescriptions(part, rows) {
    const views = (part.variants ?? []).filter((v) => v.function_type === 1);
    const full = views.filter((v) => v.variant_id === 0);
    if (full.length !== 1 || !full[0].macro_source?.path || rows.length !== part.features.filter((f) => f.feature_type === "function-template").length)
      return 0;
    const primary = full[0];
    const points = devicePins(primary);
    if (!points)
      return 0;
    rows = matchingRows(points, rows);
    if (points.length !== rows.length)
      return 0;
    const names2 = /* @__PURE__ */ new Map();
    const counts = /* @__PURE__ */ new Map();
    const key3 = (label2, definition) => JSON.stringify([label2, definition]);
    for (const [i, point] of points.entries()) {
      const label2 = primary.symbol.pins[i].label;
      const k = key3(label2, devicePointName(point.definition));
      counts.set(k, (counts.get(k) ?? 0) + 1);
      names2.set(label2, names2.has(label2) ? "" : point.description);
    }
    for (const row2 of rows) {
      const k = key3(row2.linkPointIndex ?? "", row2.featureDefinition);
      const count = counts.get(k);
      if (!count)
        return 0;
      counts.set(k, count - 1);
    }
    for (const v of views) {
      if (v === primary)
        continue;
      const other = devicePins(v);
      if (!other || v.macro_source?.path !== primary.macro_source?.path)
        return 0;
      for (const [i, point] of other.entries()) {
        const label2 = v.symbol.pins[i].label;
        if (point.description && names2.get(label2) !== point.description)
          names2.delete(label2);
      }
    }
    let added = 0;
    for (const row2 of rows) {
      const description = names2.get(row2.linkPointIndex ?? "");
      if (description && !row2.linkPointDesc) {
        row2.linkPointDesc = description;
        added++;
      }
    }
    return added;
  }

  // packages/ads-mapper/dist/ema-components.js
  var vertical = [[0, 4, 1], [0, -4, 4]];
  var components = {
    "IEC_symbol/1/0": { name: "S", definition: "201/1/2", slots: vertical },
    "IEC_symbol/2/0": { name: "O", definition: "202/1/2", slots: vertical },
    "IEC_symbol/35/0": { name: "SSD", definition: "600/1/2", slots: vertical },
    "IEC_symbol/50/0": { name: "F1", definition: "500/1/1", slots: vertical },
    "IEC_symbol/119/0": { name: "RST2", definition: "1203/1/1", slots: vertical },
    "IEC_symbol/99/0": { name: "VTHY3", definition: "1204/2/1", slots: [[8, 4, 1], [8, -4, 4], [0, -4, 4]] },
    "IEC_symbol/1012/0": { name: "W3", definition: "203/1/2", slots: [[0, 4, 1], [4, -4, 4], [8, 4, 1]] },
    "IEC_symbol/57/0": { name: "G32", definition: "802/99/1", slots: [[0, 8, 1], [0, -8, 4], [8, 8, 1], [16, 8, 1], [16, -8, 4]] },
    "SPECIAL/236/2": { name: "NWBCP", definition: "300/4/1", slots: [[0, -4, 4]] }
  };
  function libraryComponent(v, t, pin, r, anchor) {
    if (!anchor?.applied || anchor.source.record !== "O17")
      return;
    const { source, slots, name } = anchor;
    const master = [r.special ? "SPECIAL" : "IEC_symbol", r.master, r.orientation].join("/");
    const rule = components[master];
    if (!rule || source.master !== master || name !== rule.name || rule.definition !== r.definition.join("/") || source.plug !== r.plug || Boolean(r.plug) !== r.special || source.designations.length !== slots.length || source.designations.join(";") !== r.designation || r.designation.replace(/;/g, "") || r.description.replace(/;/g, "") || JSON.stringify(rule.slots) !== JSON.stringify(slots))
      return;
    for (const [j, [x, y, dir]] of slots.entries()) {
      const p = v.symbol.pins[pin + j], port = t.ports[pin + j];
      if (!p?.unnamed || p.label || p.source_object !== r.object || p.source_slot !== j + 1 || port.direction !== (dir === 1 ? "Up" : "Down") || p.pos.x !== source.placement.x + x || p.pos.y !== source.placement.y - y)
        return;
    }
    return rule.name === "NWBCP" ? "NWB1CPPOJIC" : rule.name;
  }
  function placeholderPlugs(part) {
    const plugs = /* @__PURE__ */ new Set();
    for (const [f, m] of templateTargets(part)) {
      const label2 = f.pins?.join(" ");
      if (m.target === null && m.definition === "1302/2/1" && label2?.endsWith("..")) {
        const plug = label2.slice(0, -2);
        if (!plug || plugs.has(plug))
          return;
        plugs.add(plug);
      }
    }
    return plugs;
  }

  // packages/ads-mapper/dist/symbol-rename.js
  var LIB_SPECIAL = "SPECIAL";
  var LIB_IEC = "IEC_SYS_Symbol";
  var UNCONDITIONAL_RENAME = {
    DCPNG: "DCP",
    PLCCPOV: "PLCCP"
  };
  var VARIANT_ALWAYS_A = /* @__PURE__ */ new Set(["PLCC"]);
  var VARIANT_COMPRESS_NAMES = /* @__PURE__ */ new Set([
    "PLCCP",
    "PLCCP2",
    "PLCCPOV",
    "DCP2",
    "DCP"
  ]);
  var VARIANT_COMPRESS = {
    E: "A",
    F: "B",
    G: "C",
    H: "D"
  };
  var BREAK_NEAR_MM = 20;
  var BREAK_SYMBOLS = /* @__PURE__ */ new Set(["ACBP", "DCBR", "CBRK", "BRK"]);
  function isBreakByDefinition(def) {
    return typeof def === "string" && def.includes("\u65AD\u5F00");
  }
  function isSpecial(lib) {
    return String(lib ?? "").trim().toUpperCase() === LIB_SPECIAL;
  }
  function isPlcConnectionPoint(row2) {
    if (VARIANT_COMPRESS_NAMES.has(row2.symbolName.trim().toUpperCase()))
      return true;
    const def = String(row2.featureDefinition ?? "");
    return def.includes("PLC") && def.includes("\u8FDE\u63A5\u70B9");
  }
  function normalizeVariant(row2) {
    const name = row2.symbolName.trim().toUpperCase();
    const cur = String(row2.variant ?? "").trim().toUpperCase() || "A";
    if (VARIANT_ALWAYS_A.has(name)) {
      if (cur === "A")
        return { variant: "A" };
      return {
        variant: "A",
        decision: {
          id: row2.id,
          field: "variant",
          from: cur,
          to: "A",
          reason: `${name} \u7CFB\u7EDF\u53EA\u6709\u53D8\u4F53 A\uFF08\u6307\u5357\u7B2C 80 \u884C\uFF09`
        }
      };
    }
    if (isPlcConnectionPoint(row2) && VARIANT_COMPRESS[cur]) {
      const to = VARIANT_COMPRESS[cur];
      return {
        variant: to,
        decision: {
          id: row2.id,
          field: "variant",
          from: cur,
          to,
          reason: "PLC \u8FDE\u63A5\u70B9/DCP2 \u7684 E/F/G/H \u53D8\u91CF\u5199\u6210 A/B/C/D\uFF08\u6307\u5357\u7B2C 81 \u884C\uFF09"
        }
      };
    }
    return { variant: cur };
  }
  function variantSide(variant) {
    switch (String(variant ?? "").trim().toUpperCase()) {
      case "A":
        return "below";
      case "B":
        return "right";
      case "C":
        return "above";
      case "D":
        return "left";
      default:
        return null;
    }
  }
  function hasNearbyBreak(dcp2, others) {
    if (!dcp2.position)
      return null;
    const side = variantSide(dcp2.variant);
    if (!side)
      return null;
    let best = null;
    let bestDist = Infinity;
    for (const o of others) {
      if (o.id === dcp2.id)
        continue;
      const nm = o.symbolName.trim().toUpperCase();
      if (!BREAK_SYMBOLS.has(nm) && !isBreakByDefinition(o.featureDefinition))
        continue;
      if (!o.position)
        continue;
      const dx = o.position[0] - dcp2.position[0];
      const dy = o.position[1] - dcp2.position[1];
      const onSide = side === "below" ? dy > 0 : side === "above" ? dy < 0 : side === "right" ? dx > 0 : dx < 0;
      if (!onSide)
        continue;
      const d = Math.hypot(dx, dy);
      if (d > BREAK_NEAR_MM)
        continue;
      if (d < bestDist) {
        bestDist = d;
        best = o;
      }
    }
    return best;
  }
  function normalizeSymbolRows(rows) {
    const decisions = [];
    const stage1 = rows.map((r) => {
      const { variant, decision } = normalizeVariant(r);
      if (decision)
        decisions.push(decision);
      return { ...r, variant, position: r.position ? [...r.position] : void 0 };
    });
    const stage2 = stage1.map((r) => {
      const nm = r.symbolName.trim().toUpperCase();
      const to = UNCONDITIONAL_RENAME[nm];
      if (!to || !isSpecial(r.symbolLibraryName))
        return r;
      decisions.push({
        id: r.id,
        field: "name",
        from: r.symbolName,
        to,
        reason: `SPECIAL \u5E93 ${nm} \u5728 ADS \u4E0D\u5B58\u5728\uFF0C\u5199\u6210 ${to}\uFF08\u6307\u5357\u7B2C 78\u201379 \u884C\uFF09`
      });
      return { ...r, symbolName: to, symbolLibraryName: LIB_SPECIAL };
    });
    const out = stage2.map((r) => {
      if (r.symbolName.trim().toUpperCase() !== "DCP2")
        return r;
      const hit = hasNearbyBreak(r, stage2);
      if (!hit)
        return r;
      decisions.push({
        id: r.id,
        field: "name",
        from: r.symbolName,
        to: "DCP",
        reason: `\u53D8\u91CF ${r.variant} \u65B9\u5411 ${BREAK_NEAR_MM}mm \u5185\u6709\u65AD\u5F00\u7B26\u53F7 ${hit.symbolName}\uFF08\u6307\u5357\u7B2C 82 \u884C\uFF09`
      });
      return { ...r, symbolName: "DCP" };
    });
    return { rows: out, decisions };
  }

  // packages/ads-mapper/dist/ema-wire-models.js
  var targetIds = {
    PLCCP: 310,
    DCP: 160,
    DCP2: 161,
    S: 396,
    O: 419,
    F1: 367,
    G32: 1209,
    W3: 459,
    VTHY3: 92586,
    CO: 140,
    TLRU: 141,
    TOUR: 212
  };
  var directions = { up: "Up", down: "Down", left: "Left", right: "Right" };
  function readModel(content, variant) {
    if (typeof content === "string") {
      try {
        content = JSON.parse(content);
      } catch {
        return;
      }
    }
    const raw = content?.pins;
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 5)
      return;
    const pins = [];
    for (const p of raw) {
      if (!Number.isSafeInteger(p?.id) || p.id <= 0 || pins.some((q) => q.id === p.id) || !Array.isArray(p.offset) || p.offset.length !== 2 || !p.offset.every(Number.isFinite) || typeof p.direction !== "string" || !Object.hasOwn(directions, p.direction))
        return;
      pins.push({
        id: p.id,
        dir: directions[p.direction],
        x: p.offset[0],
        y: p.offset[1],
        transfer: p.transfer
      });
    }
    return { variant, pins };
  }
  function wireModels(rows) {
    const models = /* @__PURE__ */ new Map();
    for (const row2 of rows) {
      if (!row2 || typeof row2 !== "object" || !("symbolId" in row2) || !("name" in row2) || typeof row2.symbolId !== "number" || !Object.values(targetIds).includes(row2.symbolId) || typeof row2.name !== "string" || !/^[ABCD]$/.test(row2.name))
        continue;
      const key3 = row2.symbolId + row2.name;
      models.set(key3, !models.has(key3) && "content" in row2 ? readModel(row2.content, row2.name) : void 0);
    }
    return models;
  }
  function deviceModel(v, links, models, issues) {
    const { symbolName: name, variant } = links[0];
    if (!(name in targetIds)) {
      issues.add(name + " \u6682\u4E0D\u652F\u6301\u63A5\u7EBF");
      return;
    }
    const id = targetIds[name];
    const key3 = id + variant;
    const model = models.get(key3);
    const fail = () => {
      issues.add(`${name} #${id} ${variant}\uFF08${models.has(key3) ? "\u91CD\u590D\u6216\u5F15\u811A\u5E03\u5C40\u4E0D\u7B26" : "\u7F3A\u5C11\u6A21\u578B"}\uFF09`);
      return void 0;
    };
    if (!model || model.pins.length !== links.length)
      return fail();
    const source = links.map((l) => ({ link: l, dir: v.topology.ports[l.pin].direction, ...v.symbol.pins[l.pin].pos }));
    if (name === "PLCCP" || name === "DCP") {
      const p = model.pins[0];
      if (links.length !== 1 || p.dir !== source[0].dir || p.x !== 0 || p.y !== 0)
        return fail();
      return /* @__PURE__ */ new Map([[links[0].pin, p.id]]);
    }
    if (model.pins.length < 2)
      return fail();
    const compare = (a, b) => a.dir === b.dir ? a.x - b.x : a.dir === "Up" ? -1 : 1;
    const target = [...model.pins].sort(compare);
    source.sort(compare);
    for (const [i, p] of target.entries()) {
      if (source[i].dir !== p.dir || target.length === 2 && p.x !== 0)
        return fail();
      for (let j = 0; j < i; j++) {
        if (Math.sign(p.x - target[j].x) !== Math.sign(source[i].x - source[j].x) || Math.sign(p.y - target[j].y) !== Math.sign(source[i].y - source[j].y) || p.dir === target[j].dir && p.x === target[j].x)
          return fail();
      }
    }
    return new Map(source.map(({ link }, i) => [link.pin, target[i].id]));
  }
  var turn = (a, b) => [a, b].sort().join("/");
  function fitsJunction(pins, links) {
    const arms = new Set(links.flat());
    if (pins.length !== arms.size || new Set(pins.map((p) => p.dir)).size !== arms.size || pins.some((p) => !arms.has(p.dir)))
      return false;
    for (const { dir, x, y } of pins) {
      if (dir === "Up" || dir === "Down") {
        if (x !== 0 || (dir === "Up" ? y > 0 : y < 0))
          return false;
      } else if (y !== 0 || (dir === "Left" ? x > 0 : x < 0))
        return false;
    }
    if (pins.length === 2 && pins.every((p) => p.transfer == null))
      return true;
    const actual = /* @__PURE__ */ new Set();
    for (const p of pins) {
      if (!Array.isArray(p.transfer))
        return false;
      for (const id of p.transfer) {
        if (typeof id !== "number" && typeof id !== "string")
          return false;
        const other = pins.find((q) => String(q.id) === String(id));
        if (!other || other === p)
          return false;
        actual.add(turn(p.dir, other.dir));
      }
    }
    return actual.size === links.length && links.every(([a, b]) => actual.has(turn(a, b)));
  }
  function junctionModel(name, links, models, issues) {
    const id = targetIds[name];
    const variants = [..."ABCD"].map((v) => models.get(id + v)).filter((m) => !!m && fitsJunction(m.pins, links));
    if (variants.length !== 1) {
      const reason = variants.length ? "\u591A\u4E2A\u5339\u914D" : [..."ABCD"].some((v) => models.has(id + v)) ? "\u65B9\u5411\u6216\u4F20\u9012\u4E0D\u7B26" : "\u7F3A\u5C11\u6A21\u578B";
      issues.add(`${name} #${id} ${[...new Set(links.flat())].sort().join("+")}\uFF08${reason}\uFF09`);
      return;
    }
    const { variant, pins } = variants[0];
    return { variant, pins: new Map(pins.map((p) => [p.dir, p.id])) };
  }

  // packages/ads-mapper/dist/ema-wires.js
  var same = (a, b) => "pin" in a ? "pin" in b && a.pin === b.pin : "junction" in b && a.junction === b.junction;
  function segments(v, t, nodes) {
    if (!t.routes?.length || t.untraced?.length || nodes.length !== t.junction_links.length)
      return;
    const blocked = /* @__PURE__ */ new Set();
    for (const [a, b, stops] of t.blocked) {
      if (!stops.length || !("pin" in a) || !("pin" in b) || stops.some((i) => !v.connection_markers?.[i]))
        return;
      blocked.add(a.pin);
      blocked.add(b.pin);
    }
    const position = (end) => "pin" in end ? v.symbol.pins[end.pin]?.pos : nodes[end.junction]?.pos;
    const result = [];
    const arms = /* @__PURE__ */ new Set();
    const turns = /* @__PURE__ */ new Set();
    for (const [a, b] of t.candidates) {
      const p = position(a), q = position(b);
      if (!p || !q || ![p.x, p.y, q.x, q.y].every(Number.isFinite) || p.x === q.x === (p.y === q.y))
        return;
      if (v.connection_markers?.some(({ position: m }) => m.x >= Math.min(p.x, q.x) && m.x <= Math.max(p.x, q.x) && m.y >= Math.min(p.y, q.y) && m.y <= Math.max(p.y, q.y)))
        return;
      const edge = [];
      for (const end of [a, b]) {
        const [start, finish] = end === a ? [p, q] : [q, p];
        const dir = start.x === finish.x ? start.y < finish.y ? "Down" : "Up" : start.x < finish.x ? "Right" : "Left";
        const arm = "pin" in end ? "p" + end.pin : "j" + end.junction + dir;
        if (arms.has(arm) || "pin" in end && (blocked.has(end.pin) || t.ports[end.pin]?.direction !== dir))
          return;
        arms.add(arm);
        edge.push({ end, dir });
      }
      result.push({ arms: edge, routes: [] });
    }
    const paths = /* @__PURE__ */ new Set();
    for (const [index, { from, to, segments: walk }] of t.routes.entries()) {
      const pair = from + "/" + to;
      if (from >= to || !walk.length || paths.has(pair) || t.ports[from]?.object === t.ports[to]?.object)
        return;
      paths.add(pair);
      let current = { pin: from };
      let incoming;
      const visited = /* @__PURE__ */ new Set();
      for (const i of walk) {
        const segment = result[i];
        if (!segment || !Number.isSafeInteger(i))
          return;
        const [a, b] = segment.arms;
        const [start, finish] = same(a.end, current) ? [a, b] : [b, a];
        if (!same(start.end, current))
          return;
        if (incoming) {
          if (!("junction" in current) || visited.has(current.junction))
            return;
          const j = current.junction;
          visited.add(j);
          const key3 = turn(incoming, start.dir);
          if (!t.junction_links[j]?.some(([u, w]) => turn(u, w) === key3))
            return;
          turns.add(j + key3);
        }
        segment.routes.push(index);
        current = finish.end;
        incoming = finish.dir;
      }
      if (!same(current, { pin: to }))
        return;
    }
    if (result.some((s) => !s.routes.length) || t.junction_links.some((links, i) => links.some(([a, b]) => !turns.has(i + turn(a, b)))))
      return;
    return result;
  }
  function sourceJunctions(v, t, nodes) {
    const anchors = (v.library_anchors ?? []).filter((a) => a.source.record === "O42");
    const at = (p) => [p.x, p.y].join();
    const byPos = new Map(anchors.map((a) => [at(a.source.placement), a]));
    if (byPos.size !== anchors.length || byPos.size !== nodes.length || new Set(anchors.map((a) => a.source.object)).size !== anchors.length)
      return;
    const result = [];
    for (const [i, { pos, kind }] of nodes.entries()) {
      const anchor = byPos.get(at(pos));
      if (!anchor?.applied || !anchor.source.object)
        return;
      byPos.delete(at(pos));
      const { name, source, slots } = anchor;
      const links = t.junction_links[i];
      if (name === "CO") {
        if (kind !== "Corner" || !/^SPECIAL\/70\/[0-3]$/.test(source.master) || links.length !== 1)
          return;
      } else if (name === "TLRU" || name === "TOUR") {
        if (kind && kind !== "Tee" || source.master !== (name === "TLRU" ? "SPECIAL/64/0" : "SPECIAL/66/0") || links.length !== 2 || !links.every((pair) => pair.includes("Down")))
          return;
      } else
        return;
      const expected = name === "CO" ? [[2, 4], [2, 1], [8, 1], [8, 4]][Number(source.master.slice(-1))] : name === "TLRU" ? [4, 8, 2] : [4, 1, 2];
      if (slots.length !== expected.length || slots.some((slot, index) => slot[2] !== expected[index]))
        return;
      const directions3 = new Set(links.flat());
      const code = { Up: 1, Right: 2, Down: 4, Left: 8 };
      if (directions3.size !== links.length + 1 || slots.length !== directions3.size || ![...directions3].every((d) => slots.some(([x, y, k]) => k === code[d] && y === 0 && x === (name !== "CO" && d === "Right" ? 2 : 0))))
        return;
      result.push({ name, object: source.object });
    }
    return result;
  }
  function planWires(v, t, links, models, [dx, dy]) {
    const empty = { issues: [], wires: [], graphs: [], nativeJunctions: [], nativeWires: [] };
    if (!t.candidates.length)
      return empty;
    const nodes = v.connections?.junctions ?? [];
    const edges = segments(v, t, nodes);
    const anchors = edges && sourceJunctions(v, t, nodes);
    if (!edges || !anchors)
      return { ...empty, issues: ["\u8FDE\u63A5\u6BB5\u3001\u65AD\u70B9\u6216\u8F6C\u5411\u5173\u7CFB\u4E0D\u5B8C\u6574"] };
    const ports = new Map(links.map((l) => [l.pin, l]));
    const devices2 = /* @__PURE__ */ new Map();
    for (const link of links) {
      const group = devices2.get(link.graphId) ?? [];
      group.push(link);
      devices2.set(link.graphId, group);
    }
    const issues = /* @__PURE__ */ new Set();
    const active = new Set(edges.flatMap((s) => s.arms.flatMap((a) => "pin" in a.end ? [a.end.pin] : [])));
    const ids = /* @__PURE__ */ new Map();
    for (const group of devices2.values()) {
      if (!group.some((l) => active.has(l.pin)))
        continue;
      const pins = deviceModel(v, group, models, issues);
      if (pins) {
        for (const [i, id] of pins)
          if (active.has(i))
            ids.set(i, id);
      }
    }
    const junctions = anchors.map(({ name }, i) => junctionModel(name, t.junction_links[i], models, issues));
    if (issues.size)
      return { ...empty, issues: [...issues] };
    const plan = { issues: [], wires: [], graphs: [], nativeWires: [], nativeJunctions: [] };
    for (const [i, { name, object }] of anchors.entries()) {
      const { variant, pins } = junctions[i];
      const graphId = "Aj" + i;
      const { x, y } = nodes[i].pos;
      const symbolInfo = { symbolLibraryName: "SPECIAL", symbolName: name, variantName: variant, variant };
      plan.graphs.push({ id: graphId, type: "symbol", position: [x + dx, y + dy], rotation: 0, symbolInfo });
      plan.nativeJunctions.push({
        graphId,
        junction: i,
        object,
        symbolName: name,
        variant,
        pins: [...pins].map(([direction, adsPinId]) => ({ direction, adsPinId }))
      });
    }
    const resolve = ({ end, dir }) => "pin" in end ? { graphId: ports.get(end.pin)?.graphId, pin: ids.get(end.pin) } : { graphId: "Aj" + end.junction, pin: junctions[end.junction]?.pins.get(dir) };
    const order = nodes.length ? [...edges.keys()] : t.routes.map((r) => r.segments[0]);
    for (const [index, segment] of order.entries()) {
      const { arms: [a, b], routes } = edges[segment];
      const route = routes[0];
      const [from, to] = !nodes.length && !same(a.end, { pin: t.routes[route].from }) ? [b, a] : [a, b];
      const p = resolve(from), q = resolve(to);
      if (!p.graphId || !q.graphId || !p.pin || !q.pin || p.graphId === q.graphId)
        return { ...empty, issues: ["\u8FDE\u63A5\u6BB5\u7F3A\u5C11\u72EC\u7ACB\u7684\u56FE\u5143\u6216\u5F15\u811A"] };
      const wireId = "Aw" + index;
      plan.wires.push({ id: wireId, fromSymbol: p.graphId, fromPin: p.pin, toSymbol: q.graphId, toPin: q.pin });
      plan.nativeWires.push({ wireId, route, ...nodes.length && { segment, routes } });
    }
    for (const [pin, id] of ids)
      ports.get(pin).adsPinId = id;
    return plan;
  }

  // packages/ads-mapper/dist/ema-dual.js
  function contactDrawing(prims) {
    const index = /* @__PURE__ */ new Map();
    const removed = /* @__PURE__ */ new Set();
    const magenta = /* @__PURE__ */ new Set();
    const key3 = (kind, a, b) => [kind, a.x, a.y, b?.x, b?.y].join();
    prims.forEach((prim, i) => {
      const p = prim;
      let k;
      if ("Circle" in p && p.Circle.color?.join() === "255,0,255" && !p.Circle.fill && p.Circle.r === 1) {
        magenta.add(i);
        k = key3("ring", p.Circle.c);
      } else if ("Path" in p && p.Path.color?.join() === "255,0,255" && p.Path.pts.length === 2 && !p.Path.dashed && !p.Path.closed && !p.Path.fill && p.Path.width === 0.25) {
        magenta.add(i);
        k = key3("stem", p.Path.pts[0], p.Path.pts[1]);
      } else if ("Line" in p && !p.Line.dashed) {
        k = key3("line", p.Line.a, p.Line.b);
      } else
        return;
      index.set(k, index.has(k) ? null : i);
    });
    return {
      take(kind, a, b) {
        const i = index.get(key3(kind, a, b));
        if (i == null || removed.has(i))
          return false;
        removed.add(i);
        magenta.delete(i);
        return true;
      },
      remaining: () => magenta.size ? [] : prims.filter((p, i) => !removed.has(i) && !("Text" in p && p.Text.text === ""))
    };
  }
  function render(placements, [dx, dy], v) {
    const graphs = [];
    const visible = new Set(v.symbol.prims.flatMap((p) => "Text" in p ? [p.Text.text.trim()] : []));
    for (const { point, pin, name, variant, labels, source } of placements) {
      const symbolInfo = {
        symbolLibraryName: source.special ? LIB_SPECIAL : LIB_IEC,
        symbolName: name,
        variantName: variant,
        variant
      };
      const featureDefinition = name === "DCP" ? devicePointName(["1302", "1", source.definition[2]]) : void 0;
      const description = source.description.split(";").slice(0, name === "DCP" ? 1 : void 0);
      graphs.push({
        type: "symbol",
        id: "Ap" + pin,
        position: [point.x + dx, point.y + dy],
        rotation: 0,
        symbolInfo,
        fields: { mainFunction: false, featureDefinition },
        ...(labels.length || description.some(Boolean)) && { attributeRecord: {
          ...labels.length && { 3003: labels.join("\xB6") },
          ...description.some(Boolean) && { 3004: description.join("\xB6") }
        } }
      });
      const texts = source.plug && !visible.has(source.plug) ? [source.plug] : labels;
      for (const [j, label2] of texts.entries()) {
        if (!label2 || j && labels[0] === label2)
          continue;
        const { x, y } = v.symbol.pins[pin + j].pos;
        const up = v.topology.ports[pin + j].direction === "Up";
        graphs.push({
          id: "At" + (pin + j),
          type: "text",
          svg: `<text x="${x + dx}" y="${y + dy + (up ? -1 : 2.5)}" font-size="1.6" text-anchor="middle" fill="#000000">${escapeXml(label2)}</text>`
        });
      }
    }
    return graphs;
  }
  function dualWindow(part, rows, models) {
    const views = part.variants?.filter((v2) => v2.function_type === 1);
    if (views?.length !== 1)
      return;
    const [v] = views;
    const { symbol, topology, ema_functions: records, connection_markers: markers = [] } = v;
    if (v.variant_id !== 0 || !v.macro_source?.path?.toLowerCase().endsWith(".ema") || !symbol?.key?.startsWith("user:ema:") || v.unresolved?.length || v.devices?.length || !topology || topology.ports.length !== symbol.pins.length || !records?.some((r) => r.special && r.master === "22") || new Set(records.map((r) => r.object)).size !== records.length)
      return;
    const boxes = records.filter((r) => r.special && r.master === "0" && r.definition.join("/") === "1303/1/1" && !r.designation);
    if (boxes.length !== 1 || markers.some((m) => m.kind !== "autoconnect break point" || !m.object))
      return;
    const plugs = placeholderPlugs(part);
    if (!plugs || rows.length + plugs.size !== part.features.filter((f) => f.feature_type === "function-template").length || new Set(markers.map((m) => m.object)).size !== markers.length)
      return;
    const anchors = (v.library_anchors ?? []).filter((a) => a.source.record === "O17");
    const library = new Map(anchors.map((a) => [a.source.object, a]));
    if (library.size !== anchors.length)
      return;
    const active = new Set(topology.candidates.flat().flatMap((e) => "pin" in e ? [e.pin] : []));
    const usedMarkers = /* @__PURE__ */ new Set();
    const positions = /* @__PURE__ */ new Set();
    const drawing2 = contactDrawing(symbol.prims);
    const placements = [], links = [];
    const foldedPins = [];
    let pin = 0;
    for (const r of records) {
      if (!r.object || r.description.includes("\xB6"))
        return;
      if (r === boxes[0])
        continue;
      const variant = r.orientation === "0" ? "A" : r.orientation === "2" ? "C" : null;
      if (!variant)
        return;
      const d = variant === "A" ? 1 : -1;
      const def = r.definition.join("/");
      const auxiliary = !r.special || r.master === "236";
      const anchor = library.get(r.object);
      const count = auxiliary ? anchor?.slots.length : r.master === "17" ? 1 : 2;
      const labels = r.designation.split(";");
      const graphId = "Ap" + pin;
      const a = symbol.pins[pin]?.pos, b = symbol.pins[pin + 1]?.pos;
      if (!a || !count || labels.length !== count || r.description.split(";").length > count)
        return;
      for (let j = 0; j < count; j++) {
        const p = symbol.pins[pin + j], port = topology.ports[pin + j];
        if (!p || p.internal || !port || port.object !== r.object || port.slot !== j + 1 || p.source_object != null && (p.source_object !== r.object || p.source_slot !== j + 1) || !Number.isFinite(p.pos.x) || !Number.isFinite(p.pos.y))
          return;
        const key3 = [p.pos.x, p.pos.y].join();
        if (positions.has(key3))
          return;
        positions.add(key3);
      }
      if (auxiliary) {
        const name2 = libraryComponent(v, topology, pin, r, anchor);
        if (!anchor || !name2 || r.special && active.has(pin))
          return;
        library.delete(r.object);
        for (let j = 0; j < count; j++)
          links.push({ pin: pin + j, graphId, symbolName: name2, variant });
        placements.push({ pin, point: anchor.source.placement, name: name2, variant, labels: [], source: r });
        pin += count;
        continue;
      }
      const placeholder = r.plug && r.master === "22" && def === "1302/2/1" && r.designation === ".;" && plugs.delete(r.plug);
      if (r.plug && !placeholder)
        return;
      if (!labels[0] || !placeholder && labels.some((s) => s.trim() !== s || /^\.+$/.test(s) || s.includes("\xB6")) || !devicePointName(["1302", "1", r.definition[2]]) || !(count === 1 ? def.startsWith("1302/1/") : r.master === "22" && def.startsWith("1302/2/")))
        return;
      for (let j = 0; j < count; j++) {
        const p = symbol.pins[pin + j];
        if (p.unnamed || p.pos.x !== a.x || p.label !== (placeholder ? r.plug + ".." : labels[j] || labels[0]) || topology.ports[pin + j].direction !== ((j ? -d : d) === 1 ? "Up" : "Down"))
          return;
      }
      let point = a;
      let name = count === 1 ? "DCP" : "DCP2";
      if (anchor) {
        const { source, slots } = anchor;
        const expected = d > 0 ? [[0, 3, 1], [0, -1, 4]] : [[0, -4, 4], [0, 1, 1]];
        if (!anchor.applied || anchor.name !== name || count !== 2 || source.plug || source.designations.length !== count || source.master !== "SPECIAL/22/" + r.orientation || source.designations.join(";") !== r.designation || JSON.stringify(slots) !== JSON.stringify(expected) || source.placement.x !== a.x || source.placement.y - slots[0][1] !== a.y || source.placement.y - slots[1][1] !== b.y || !drawing2.take("line", a, b))
          return;
        library.delete(r.object);
        point = source.placement;
      } else {
        const at = (mm) => ({ x: a.x, y: a.y + mm * d });
        if (!drawing2.take("ring", at(4)) || !drawing2.take("stem", at(3), a))
          return;
        if (count === 2) {
          if (labels[1] && labels[1] !== labels[0] || b.y !== at(6).y || !drawing2.take("stem", at(5), b))
            return;
          point = at(4);
        }
      }
      if (name === "DCP2") {
        const hits = markers.filter((m) => m.position.x === b.x && d * (m.position.y - b.y) >= 0 && d * (m.position.y - point.y) <= BREAK_NEAR_MM);
        if (hits.length) {
          if (hits.length !== 1 || active.has(pin + 1) || usedMarkers.has(hits[0].object) || labels[1] && labels[1] !== labels[0])
            return;
          usedMarkers.add(hits[0].object);
          foldedPins.push({ pin: pin + 1, marker: hits[0].object, graphId });
          name = "DCP";
          point = a;
        }
      }
      const visible = name === "DCP" ? 1 : 2;
      for (let j = 0; j < visible; j++)
        links.push({ pin: pin + j, graphId, symbolName: name, variant });
      placements.push({ pin, point, name, variant, labels: placeholder ? [] : labels.slice(0, visible), source: r });
      pin += count;
    }
    if (library.size || plugs.size || pin !== symbol.pins.length)
      return;
    const isolatedBreaks = [];
    const stopped = /* @__PURE__ */ new Set();
    for (const m of markers) {
      if (usedMarkers.has(m.object))
        continue;
      const hits = links.filter((l) => {
        const p = symbol.pins[l.pin];
        const delta = (m.position.y - p.pos.y) * (topology.ports[l.pin].direction === "Up" ? -1 : 1);
        return p.unnamed && l.symbolName !== "NWB1CPPOJIC" && m.position.x === p.pos.x && delta >= 0 && delta <= 2;
      });
      if (hits.length !== 1 || active.has(hits[0].pin) || stopped.has(hits[0].pin))
        return;
      stopped.add(hits[0].pin);
      isolatedBreaks.push({ pin: hits[0].pin, marker: m.object, graphId: "Ab" + isolatedBreaks.length });
    }
    const prims = drawing2.remaining();
    if (!prims.some((p) => "Poly" in p && p.Poly.closed))
      return;
    const geo = symbolToEaShapes({ ...symbol, prims }, { prefix: "Ag" });
    if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some((s) => s.type === "picture"))
      return;
    const graphs = [...geo.shapes, ...render(placements, geo.originShift, v)];
    for (const { graphId, marker } of isolatedBreaks) {
      const { x, y } = markers.find((m) => m.object === marker).position;
      const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: "ACBP", variant: "A", variantName: "A" };
      graphs.push({
        type: "symbol",
        id: graphId,
        symbolInfo,
        rotation: 0,
        position: [x + geo.originShift[0], y + geo.originShift[1]]
      });
    }
    const plan = planWires(v, topology, links, models, geo.originShift);
    graphs.push(...plan.graphs);
    return {
      view: v,
      links,
      foldedPins,
      isolatedBreaks,
      originShift: geo.originShift,
      nativeWires: plan.nativeWires,
      nativeJunctions: plan.nativeJunctions,
      wireIssues: plan.issues,
      variant: {
        name: "A",
        type: "A",
        representationType: "Multi-line",
        content: JSON.stringify({ graphs, wires: plan.wires, linkInfos: [], defs: [] })
      }
    };
  }

  // packages/ads-mapper/dist/ema-plc-attribute.js
  function row(v) {
    return v != null && typeof v === "object" && !Array.isArray(v) ? v : void 0;
  }
  var normalize = (s) => typeof s === "string" ? s.replace(/\s+/g, "").toLowerCase() : "";
  var names = /* @__PURE__ */ new Set(["plc\u5730\u5740", "plc\u8FDE\u63A5\u70B9\u5730\u5740", "plcaddress", "plcconnectionpointaddress"]);
  var hosts = /* @__PURE__ */ new Set(["\u8BBE\u5907", "\u529F\u80FD", "device", "function"]);
  var otherProperties = /* @__PURE__ */ new Set([
    3e3,
    3001,
    3002,
    3003,
    3004,
    3005,
    3007,
    3008,
    3009,
    3093,
    3101,
    3102,
    3103,
    3116,
    3201,
    3202,
    3203,
    3205,
    3206,
    3301,
    3316,
    4e3,
    4001,
    20400,
    22001,
    22002,
    22003
  ]);
  function validPlcCode(code) {
    return Number.isSafeInteger(code) && code > 0 && !otherProperties.has(code) && (code < 4501 || code > 4514);
  }
  function attribute(r, binding) {
    const host = binding ? "\u8BBE\u5907" : r.sourceObjectName;
    if (typeof host !== "string" || !hosts.has(normalize(host)) || typeof r.name !== "string")
      return;
    const name = normalize(r.name);
    const category = normalize(r.categoryName);
    if (!names.has(name) && !(["\u5730\u5740", "address"].includes(name) && category === "plc"))
      return;
    if ([r.readOnly, r.isReadOnly, r.readonly].some((v) => v === true || v === 1 || v === "1" || v === "true"))
      return;
    const code = typeof r.code === "string" && /^[1-9]\d*$/.test(r.code) ? Number(r.code) : r.code;
    if (typeof code !== "number" || !validPlcCode(code))
      throw new Error("PLC \u5730\u5740\u5C5E\u6027\u7801\u65E0\u6548\u6216\u4E0E\u5DF2\u6709 ADS \u5C5E\u6027\u51B2\u7A81");
    return {
      code,
      name: r.name,
      sourceObjectName: host,
      ...typeof r.categoryName === "string" && { categoryName: r.categoryName }
    };
  }
  function bindings(content) {
    if (typeof content === "string") {
      try {
        content = JSON.parse(content);
      } catch {
        return [];
      }
    }
    const groups = row(content)?.attributeTextGroups;
    if (!Array.isArray(groups))
      return [];
    const result = [];
    for (const group of groups) {
      const texts = row(group)?.texts;
      if (!Array.isArray(texts))
        continue;
      for (const value of texts) {
        const text = row(value);
        if (text)
          result.push(text);
      }
    }
    return result;
  }
  function resolvePlcAttribute(input, models = []) {
    const matches = /* @__PURE__ */ new Map();
    const add = (r, binding = false) => {
      const a = attribute(r, binding);
      if (a)
        matches.set(a.code, a);
    };
    const fromModel = (r) => {
      if (r.symbolId !== 310 || !/^[ABCD]$/.test(String(r.name)))
        return;
      for (const b of bindings(r.content))
        add(b, true);
    };
    if (input != null) {
      const envelope = row(input);
      const rows = Array.isArray(input) ? input : envelope?.code === 200 ? envelope.data : null;
      if (!Array.isArray(rows))
        throw new Error("\u8BF7\u9009\u62E9 Eleace \u5C5E\u6027\u5B57\u5178\u6216 PLCCP \u53D8\u4F53 JSON \u6570\u7EC4");
      for (const value of rows) {
        const r = row(value);
        if (!r)
          continue;
        if (r.symbolId != null)
          fromModel(r);
        else
          add(r);
      }
      if (!matches.size)
        throw new Error("\u5C5E\u6027\u5B57\u5178\u4E2D\u672A\u627E\u5230\u53EF\u5199\u7684\u8BBE\u5907\u6216\u529F\u80FD PLC \u5730\u5740\uFF0C\u8BF7\u6838\u5BF9\u76EE\u6807\u5E73\u53F0\u7684\u5C5E\u6027\u5B9A\u4E49");
    }
    for (const model of models) {
      const r = row(model);
      if (r)
        fromModel(r);
    }
    if (matches.size > 1)
      throw new Error("PLC \u5730\u5740\u5C5E\u6027\u7801\u4E0D\u552F\u4E00\uFF0C\u8BF7\u6838\u5BF9\u5B57\u5178\u4E0E PLCCP \u53D8\u4F53\u662F\u5426\u6765\u81EA\u540C\u4E00\u5E73\u53F0");
    return matches.values().next().value;
  }

  // packages/ads-mapper/dist/ema-plc-address.js
  var kinds = { "1": "IO", "2": "DI", "3": "DO", "4": "AI", "5": "AO", "6": "IO" };
  var key2 = (material, terminal) => JSON.stringify([material, terminal]);
  function plcAddressMap(rows) {
    const result = /* @__PURE__ */ new Map();
    const addresses = /* @__PURE__ */ new Set();
    if (!Array.isArray(rows))
      throw new Error("PLC \u5730\u5740\u8868\u5FC5\u987B\u662F JSON \u6570\u7EC4");
    for (const [i, value] of rows.entries()) {
      const { materialNo, terminal, address } = value ?? {};
      const valid = (s) => typeof s === "string" && !!s && s.trim() === s && s.length <= 160 && !/[\u0000-\u001f]/.test(s);
      const at = `PLC \u5730\u5740\u8868\u7B2C ${i + 1} \u884C`;
      if (!valid(materialNo) || !valid(terminal) || typeof address !== "string")
        throw new Error(at + " \u9700\u8981 materialNo\u3001terminal \u548C address");
      if (!address)
        continue;
      if (!valid(address) || !/^%?[IQEA](?:X?\d+\.[0-7]|[BWD]\d+)$/i.test(address))
        throw new Error(at + " \u7684\u5730\u5740\u683C\u5F0F\u65E0\u6548\uFF0C\u4F8B\u5982 %I0.0\u3001%Q1.2 \u6216 %IW64");
      const id = key2(materialNo, terminal);
      const normalized = key2(materialNo, address.toUpperCase().replace(/^%/, "").replace(/^E/, "I").replace(/^A/, "Q").replace(/^([IQ])X/, "$1"));
      if (result.has(id) || addresses.has(normalized))
        throw new Error(at + " \u7684\u7269\u6599\u7AEF\u5B50\u6216\u5730\u5740\u91CD\u590D");
      addresses.add(normalized);
      result.set(id, { materialNo, terminal, address, used: false });
    }
    return result;
  }
  function compatible(kind, address) {
    const m = /^%?([IQEA])([XBWD]?)/i.exec(address);
    if (!m)
      return false;
    if (kind === "IO")
      return true;
    return kind.endsWith("I") === /^[IE]$/i.test(m[1]) && kind.startsWith("A") === /^[BWD]$/i.test(m[2]);
  }
  function applyPlcAddresses(material, windows, table, addressCode) {
    const groups = /* @__PURE__ */ new Map();
    for (const [v, view] of windows) {
      const records = new Map(v.ema_functions.map((r) => [r.object, r]));
      for (const link of view.links) {
        const obj = records.get(v.topology.ports[link.pin].object);
        const [category, group, id] = obj.definition;
        if (!link.qualifiedLabel && !obj.plc)
          continue;
        if (category !== "300" || group !== "1" || !Object.hasOwn(kinds, id))
          continue;
        const kind = kinds[id];
        const { channel, dataType, address } = obj.plc ?? {};
        link.plc = { kind, channel, dataType, ...address && { address, source: "P20400" } };
        if (!link.qualifiedLabel)
          continue;
        const idKey = key2(material, link.qualifiedLabel);
        const groupLinks = groups.get(idKey) ?? [];
        groupLinks.push(link);
        groups.set(idKey, groupLinks);
      }
    }
    for (const [id, links] of groups) {
      const entry = table.get(id);
      if (entry)
        entry.used = true;
      const values = (k) => new Set(links.map((l) => l.plc[k]).filter(Boolean));
      const source = links.find((l) => l.plc.address)?.plc?.address;
      const conflict = values("kind").size > 1 || values("channel").size > 1 || values("dataType").size > 1 || values("address").size > 1 || entry && (!compatible(links[0].plc.kind, entry.address) || source && entry.address !== source);
      for (const link of links) {
        const point = link.plc;
        if (conflict) {
          point.conflict = true;
          delete point.address;
          delete point.source;
        } else if (source || entry) {
          point.address = source ?? entry.address;
          point.source = source ? "P20400" : "project";
        }
      }
    }
    for (const view of windows.values()) {
      const points = view.links.filter((l) => l.plc);
      if (!points.length)
        continue;
      const content = JSON.parse(view.variant.content);
      const byId = new Map(content.graphs.map((g) => [g.id, g]));
      const plcPoints = points.map(({ graphId, qualifiedLabel, plc: plc2 }) => {
        const g = byId.get(graphId);
        if (plc2.address && g.attributeRecord) {
          const code = addressCode ?? 4e3;
          if (g.attributeRecord[code] != null && g.attributeRecord[code] !== plc2.address)
            throw new Error(`PLC \u5730\u5740\u4E0E\u7AEF\u5B50 ${qualifiedLabel ?? graphId} \u5DF2\u6709\u5C5E\u6027 ${code} \u51B2\u7A81`);
          g.attributeRecord[code] = plc2.address;
          if (addressCode != null)
            plc2.nativeCode = addressCode;
        }
        return { graphId, materialNo: material, terminal: qualifiedLabel, signal: g.attributeRecord?.[3004], ...plc2 };
      });
      content.extra = { ...content.extra, plcPoints };
      view.variant.content = JSON.stringify(content);
    }
  }

  // packages/ads-mapper/dist/ema-plc-frame.js
  function baseCandidates(view, links, byId) {
    const t = view.topology;
    const busy = /* @__PURE__ */ new Set();
    for (const [a, b] of [...t.candidates, ...t.blocked]) {
      if ("pin" in a)
        busy.add(a.pin);
      if ("pin" in b)
        busy.add(b.pin);
    }
    const records = new Map(view.ema_functions.map((o) => [o.object, o]));
    const options = /* @__PURE__ */ new Map();
    for (const { graphId, pin, symbolName, qualifiedLabel } of links) {
      if (busy.has(pin) || symbolName !== "PLCCP" && symbolName !== "NWB1CPPOJIC")
        continue;
      const { object, slot } = t.ports[pin];
      const o = records.get(object);
      if (!o?.special || o.plc?.address || o.plc?.channel || o.plc?.dataType)
        continue;
      const tuple = o.definition.join("/");
      const graph = byId.get(graphId);
      const desc = String(graph.attributeRecord?.[3004] ?? "").trim();
      const common2 = qualifiedLabel && ((tuple === "300/2/6" || tuple === "300/3/6" || tuple === "300/4/1") && /^\d*M$/i.test(desc) || tuple === "300/99/0" && /^GND(?: IN)?$/i.test(desc));
      const network3 = !qualifiedLabel && view.function_type === 2 && tuple === "300/4/1" && o.master === "236" && o.plug && !o.designation && symbolName === "NWB1CPPOJIC";
      if (!common2 && !network3)
        continue;
      options.set(graphId, {
        graphId,
        object,
        slot,
        role: common2 ? "common" : "network",
        originalSymbol: symbolName,
        originalDefinition: graph.fields?.featureDefinition
      });
    }
    return options;
  }
  function plcFrames(boxes, prims, shapes, links, contacts, prefix, rep, [dx, dy], view, keepSymbols) {
    const frames = [];
    const byId = new Map(contacts.map((g) => [g.id, g]));
    const owners = /* @__PURE__ */ new Map();
    const outlines = /* @__PURE__ */ new Set();
    for (const box of boxes) {
      const f = box.plc_frame;
      if (!f || f.width < 1 || f.height < 1 || ![f.x, f.y, f.width, f.height].every(Number.isFinite))
        return [];
      const indices = prims.flatMap((p, i) => matchesBoxBorder(p, f) ? [i] : []);
      if (indices.length !== 1 || outlines.has(indices[0]))
        return [];
      outlines.add(indices[0]);
      const graphId = prefix + "g" + (indices[0] + 1);
      if (!shapes.some((g) => g.id === graphId && g.type === "polygon"))
        return [];
      const frame = { object: box.object, graphId, native: false, members: [] };
      for (const { graphId: member } of links) {
        const [x, y] = byId.get(member).position.map(Number);
        if (x < f.x + dx - 1e-3 || x > f.x + dx + f.width + 1e-3 || y < f.y + dy - 1e-3 || y > f.y + dy + f.height + 1e-3)
          continue;
        if (owners.has(member))
          return [];
        owners.set(member, frame);
        frame.members.push(member);
      }
      frames.push(frame);
    }
    if (owners.size !== links.length)
      return [];
    const options = keepSymbols ? /* @__PURE__ */ new Map() : baseCandidates(view, links, byId);
    const byGraph = new Map(links.map((l) => [l.graphId, l]));
    for (const [i, frame] of frames.entries()) {
      if (!frame.members.some((id) => byId.get(id).symbolInfo?.symbolName === "DCP")) {
        const choices = frame.members.flatMap((id) => options.get(id) ?? []);
        const base2 = choices.find((c) => c.role === "common") ?? choices[0];
        if (!base2)
          continue;
        const graph = byId.get(base2.graphId);
        graph.symbolInfo.symbolName = "DCP";
        if (graph.fields)
          delete graph.fields.featureDefinition;
        byGraph.get(base2.graphId).symbolName = "DCP";
        frame.adaptedBase = base2;
      }
      const f = boxes[i].plc_frame;
      const index = shapes.findIndex((g) => g.id === frame.graphId);
      const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: "PLCC", variant: "A", variantName: "A", representationType: rep };
      shapes[index] = {
        id: frame.graphId,
        type: "symbol",
        rotation: 0,
        position: [f.x + dx, f.y + dy],
        width: f.width,
        height: f.height,
        symbolInfo,
        fields: {
          bpDirection: "In/Out",
          mainFunction: true,
          featureCategoryName: "PLC\u76D2\u5B50",
          .../^[A-Z]{1,8}$/.test(f.mark) && { markLetter: f.mark }
        }
      };
      for (const member of frame.members)
        byId.get(member).boxGraph = frame.graphId;
      frame.native = true;
    }
    return frames;
  }

  // packages/ads-mapper/dist/ema-plc-box.js
  function plcLookup(part, rows, groups) {
    const placeholders = /* @__PURE__ */ new Map();
    const templates = /* @__PURE__ */ new Map();
    for (const [f, match] of templateTargets(part)) {
      const label2 = f.pins?.[0];
      if (!label2 || f.pins?.length !== 1)
        continue;
      if (match.definition === "1302/1/1" && !match.target && label2.endsWith("..")) {
        placeholders.set(label2, placeholders.has(label2) ? void 0 : match.description);
      }
      if (!match.definition.startsWith("300/") && match.definition !== "1302/1/1")
        continue;
      templates.set(label2, templates.has(label2) || !match.target ? void 0 : {
        tuple: match.definition,
        leaf: match.target.featureDefinition,
        description: match.description
      });
    }
    const byLabel = /* @__PURE__ */ new Map();
    for (const row2 of rows) {
      const key3 = row2.linkPointIndex;
      if (!key3)
        continue;
      const list = byLabel.get(key3) ?? [];
      list.push(row2);
      byLabel.set(key3, list);
    }
    const plugs = /* @__PURE__ */ new Map();
    for (const links of groups.values())
      for (const link of links) {
        const key3 = link.multilineVariant + ":" + link.multilineObject;
        plugs.set(key3, plugs.has(key3) && plugs.get(key3) !== link.plug ? "" : link.plug);
      }
    return {
      plug: (v, r) => r.plug || plugs.get(v.variant_id + ":" + r.object) || "",
      placeholder(r) {
        return r.definition.join("/") === "1302/1/1" && r.plug && r.designation === "." && r.description && (part.eplan_source ? placeholders.get(r.plug + "..") === r.description : !part.features.length);
      },
      match(label2, tuple, description) {
        const t = templates.get(label2);
        const candidates = byLabel.get(label2) ?? [];
        if (!t || t.tuple !== tuple || description && t.description && t.description !== description)
          return;
        if (candidates.length !== 1 || candidates[0].featureDefinition !== t.leaf)
          return;
        return candidates[0];
      }
    };
  }
  var directions2 = {
    Up: { variant: "A", dx: 0, dy: 1, orientations: ["0", "4"] },
    Left: { variant: "B", dx: 1, dy: 0, orientations: ["1", "7"] },
    Down: { variant: "C", dx: 0, dy: -1, orientations: ["2", "6"] },
    Right: { variant: "D", dx: -1, dy: 0, orientations: ["3", "5"] }
  };
  var banks = /* @__PURE__ */ new Map([["260", 5], ["264", 9], ["265", 10]]);
  function network2(v, r, a, start, plug) {
    const { source, slots } = a;
    const count = banks.get(r.master);
    const single = r.master === "236";
    if (r.definition.join("/") !== "300/4/1" || !a.applied || source.record !== "O17" || source.object !== r.object || source.master !== "SPECIAL/" + r.master + "/" + r.orientation || source.plug !== r.plug || source.designations.join(";") !== r.designation || source.descriptions.join(";") !== r.description)
      return;
    if (single) {
      if (a.name !== "NWBCP" || !plug || slots.length !== 1 || source.descriptions.length > 1 || r.designation || !["0", "2"].includes(r.orientation))
        return;
    } else if (!count || v.function_type !== 1 || r.orientation !== "6" || a.name !== "NWB" + count + "CPPO" || slots.length !== count || source.designations.length !== count || new Set(source.designations).size !== count || source.descriptions.length > count || source.designations.some((n2) => !n2 || /^\.+$|[;¶\s]/.test(n2)))
      return;
    const down = r.orientation !== "0";
    const points = [];
    for (const [j, slot] of slots.entries()) {
      const p = v.symbol.pins[start + j], port = v.topology.ports[start + j];
      const designation = source.designations[j] ?? "", description = source.descriptions[j] ?? "";
      const label2 = r.plug && designation ? r.plug + "." + designation : designation;
      if (!p || p.source_object !== r.object || p.source_slot !== j + 1 || port.object !== r.object || port.slot !== j + 1 || port.direction !== (down ? "Down" : "Up") || Boolean(p.unnamed) !== single || p.label !== label2 || (p.description ?? "") !== description || slot.join() !== [4 * j, down ? -4 : 4, down ? 4 : 1].join() || p.pos.x !== source.placement.x + slot[0] || p.pos.y !== source.placement.y - slot[1])
        return;
      points.push({ symbolName: "NWB1CPPOJIC", variant: down ? "C" : "A", plug, designation, description, tuple: "300/4/1" });
    }
    return points;
  }
  function isolatedSlot(v, r, a, pin) {
    const p = v.symbol.pins[pin], port = v.topology.ports[pin];
    const markers = v.connection_markers;
    return v.function_type === 1 && r.orientation === "2" && a.name === "DCPNG" && a.applied && a.source.master === "SPECIAL/38/2" && a.source.record === "O17" && a.source.plug === r.plug && a.source.designations.join(";") === "." && a.source.descriptions.join(";") === r.description && a.slots.length === 1 && a.slots[0].join() === "0,0,4" && p?.unnamed && !p.label && p.source_object === r.object && p.source_slot === 1 && port.direction === "Down" && port.object === r.object && port.slot === 1 && p.pos.x === a.source.placement.x && p.pos.y === a.source.placement.y && markers?.length === 2 && markers[0].object !== markers[1].object && [-4, 4].every((dy) => markers.some((m) => m.kind === "autoconnect break point" && m.object && m.position.x === p.pos.x && m.position.y === p.pos.y + dy));
  }
  function plcBox(v, lookup, keepSymbols) {
    const { symbol, topology, ema_functions: records } = v;
    const name = macroVariantLetter(v.variant_id);
    const representationType = macroRepFromEplanFuncType(v.function_type);
    if (!name || !representationType || !records?.length || !topology)
      return;
    const rep = repCodeFromMacroRep(representationType);
    if (rep !== 1 && rep !== 2 && rep !== 4)
      return;
    const boxes = records.filter((r) => r.master === "1" || v.function_type === 2 && r.master === "14" && r.plc_frame);
    if (!boxes.length || boxes.some((r) => !r.special || !r.object || r.orientation !== "0" || r.designation || r.definition.join("/") !== "301/1/1"))
      return;
    const terminals = v.library_anchors?.filter((a) => a.source.record === "O17") ?? [];
    const anchors = new Map(terminals.map((a) => [a.source.object, a]));
    if (anchors.size !== terminals.length)
      return;
    const drawing2 = contactDrawing(symbol.prims);
    const contacts = [];
    let hiddenPin;
    for (const r of records) {
      if (boxes.includes(r))
        continue;
      if (!r.special || !r.object || r.plug.includes("\xB6"))
        return;
      const a = anchors.get(r.object);
      if (r.master === "38" && a && lookup.placeholder(r)) {
        if (hiddenPin != null || !isolatedSlot(v, r, a, contacts.length))
          return;
        hiddenPin = contacts.length;
        contacts.push(void 0);
        anchors.delete(r.object);
        continue;
      }
      if (a) {
        const points = network2(v, r, a, contacts.length, lookup.plug(v, r));
        if (!points)
          return;
        contacts.push(...points);
        anchors.delete(r.object);
        continue;
      }
      const port = topology.ports[contacts.length], p = symbol.pins[contacts.length];
      const { designation, description, plug } = r;
      const tuple = r.definition.join("/");
      const placeholder = r.master === "17" && lookup.placeholder(r);
      if (!p || port.object !== r.object || port.slot !== 1 || p.source_object || p.unnamed)
        return;
      const dcp = r.master === "17" && tuple === "1302/1/1" && v.function_type === 1;
      if (placeholder) {
        if (v.function_type !== 1 || p.label !== plug + "..")
          return;
      } else if (!dcp && (r.master !== "13" || !/^300\/(1\/[1-6]|[23]\/[2456]|4\/1|99\/0)$/.test(tuple)) || !designation && !(plug && tuple === "300/4/1") || /^\.+$|[;¶]/.test(designation) || /[;¶]/.test(description) || p.label !== (plug && designation ? plug + "." + designation : designation))
        return;
      const d = directions2[port.direction];
      if (!d || !d.orientations.some((o) => o === r.orientation))
        return;
      const at = (mm) => ({ x: p.pos.x + mm * d.dx, y: p.pos.y + mm * d.dy });
      if (!drawing2.take("ring", at(4)) || !drawing2.take("stem", at(3), p.pos))
        return;
      contacts.push({
        symbolName: dcp ? "DCP" : "PLCCP",
        variant: d.variant,
        plug,
        designation: placeholder ? "" : designation,
        description,
        tuple
      });
    }
    if (contacts.length !== symbol.pins.length || anchors.size || v.connection_markers?.length && hiddenPin == null || !contacts.some((c) => c && c.symbolName !== "DCP"))
      return;
    const prims = drawing2.remaining().filter((p) => !("Field" in p && p.Field.kind === "Tag"));
    if (prims.filter((p) => "Poly" in p && p.Poly.closed).length < boxes.length)
      return;
    const prefix = (rep === 1 ? "" : rep === 2 ? "o" : "s") + name;
    const geo = symbolToEaShapes({ ...symbol, prims }, { prefix: prefix + "g" });
    if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some((s) => s.type === "picture"))
      return;
    const [dx, dy] = geo.originShift;
    const graphs = [];
    const links = [];
    const positions = /* @__PURE__ */ new Set();
    const labels = /* @__PURE__ */ new Set();
    for (const [pin, c] of contacts.entries()) {
      const { pos, internal } = symbol.pins[pin];
      const key3 = [pos.x, pos.y].join();
      if (internal || !Number.isFinite(pos.x) || !Number.isFinite(pos.y) || positions.has(key3))
        return;
      positions.add(key3);
      if (!c)
        continue;
      const { symbolName, variant, plug, designation, description } = c;
      const label2 = designation && (plug ? plug + "." + designation : designation);
      if (label2 && labels.has(label2))
        return;
      if (label2)
        labels.add(label2);
      const row2 = label2 ? lookup.match(label2, c.tuple, description) : void 0;
      const graphId = prefix + "p" + pin;
      const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName, variantName: variant, variant, representationType: rep };
      graphs.push({
        id: graphId,
        type: "symbol",
        position: [pos.x + dx, pos.y + dy],
        rotation: 0,
        symbolInfo,
        fields: { mainFunction: false, featureDefinition: row2?.featureDefinition },
        ...plug && { param: { plugLocation: plug, plugLocationAuto: plug } },
        attributeRecord: {
          ...designation && { 3003: designation },
          ...description && { 3004: description },
          ...plug && { 3301: plug, 3316: plug }
        }
      });
      links.push({
        pin,
        graphId,
        symbolName,
        variant,
        qualifiedLabel: label2 || void 0,
        featureRowId: row2?.id,
        matchingRowCount: row2 ? 1 : 0
      });
    }
    for (const [i, marker] of (v.connection_markers ?? []).entries()) {
      const symbolInfo = { symbolLibraryName: LIB_SPECIAL, symbolName: "ACBP", variantName: "A", variant: "A" };
      graphs.push({
        id: prefix + "b" + i,
        type: "symbol",
        symbolInfo,
        rotation: 0,
        position: [marker.position.x + dx, marker.position.y + dy]
      });
    }
    const shapes = geo.shapes;
    const frames = plcFrames(boxes, prims, shapes, links, graphs, prefix, rep, geo.originShift, v, keepSymbols);
    const plcBasePoints = frames.flatMap((f) => f.adaptedBase ? [{ boxGraph: f.graphId, ...f.adaptedBase }] : []);
    const content = JSON.stringify({
      graphs: [...shapes, ...graphs],
      wires: [],
      linkInfos: [],
      defs: [],
      ...plcBasePoints.length && { extra: { plcBasePoints } }
    });
    return { variant: { name, type: name, representationType, content }, links, hiddenPin, frames, boxCount: boxes.length, kind: "box", originShift: geo.originShift };
  }

  // packages/ads-mapper/dist/ema-plc.js
  function strip(view) {
    const name = macroVariantLetter(view.variant_id);
    const { symbol, topology, ema_functions: records, library_anchors: anchors } = view;
    if (view.function_type !== 1 || view.connection_markers?.length || !name || !records?.length || !topology || records.length !== symbol.pins.length || anchors?.length !== records.length)
      return;
    const plug = records[0].plug;
    const down = records[0].orientation === "6";
    const variant = down ? "C" : "A";
    const graphs = [];
    let dx = 0, dy = 0;
    if (symbol.prims.length || plug) {
      const prim = symbol.prims[0];
      const text = prim && "Text" in prim ? prim.Text : void 0;
      if (!plug || symbol.prims.length !== 1 || text?.text !== plug)
        return;
      const geo = symbolToEaShapes(symbol, { prefix: name + "g", allowFlatDrawing: true });
      if (!geo || geo.renderedPrimCount !== 1 || geo.shapes.some((g) => g.type !== "text"))
        return;
      graphs.push(...geo.shapes);
      [dx, dy] = geo.originShift;
    }
    const links = [];
    const seen = /* @__PURE__ */ new Set();
    for (const [pin, r] of records.entries()) {
      const port = topology.ports[pin], p = symbol.pins[pin], a = anchors[pin];
      const symbolName = pin ? "PLC_CBOX_CON" : "PLC_CBOX_LEFT";
      const master = pin ? "351" : "352";
      const label2 = r.designation && plug ? plug + "." + r.designation : r.designation;
      if (!r.object || r.special || r.master !== master || r.orientation !== (down ? pin ? "2" : "6" : "0") || r.definition[0] !== "300" || /[;¶\r\n]/.test(r.designation) || /^\.+$/.test(r.designation) || r.plug !== plug || /[;¶]/.test(r.description) || a.name !== symbolName || !a.applied || a.source.record !== "O17" || a.source.master !== "IEC_symbol/" + master + "/" + r.orientation || a.source.object !== r.object || a.source.plug !== plug || a.source.designations.length > 1 || (a.source.designations[0] ?? "") !== r.designation || a.source.descriptions.length > 1 || (a.source.descriptions[0] ?? "") !== r.description || a.slots.length !== 1 || a.slots[0].join() !== (down ? "0,0,4" : "0,0,1") || port.object !== r.object || port.slot !== 1 || port.direction !== (down ? "Down" : "Up") || p.internal || Boolean(p.unnamed) !== !label2 || p.label !== label2 || p.source_object !== r.object || p.source_slot !== 1 || p.pos.x !== a.source.placement.x || p.pos.y !== a.source.placement.y || !Number.isFinite(p.pos.x) || !Number.isFinite(p.pos.y) || p.pos.y !== symbol.pins[0].pos.y || seen.has(p.pos.x))
        return;
      seen.add(p.pos.x);
      const graphId = name + "p" + pin;
      links.push({ graphId, pin, symbolName, variant, matchingRowCount: 0, qualifiedLabel: label2 || void 0 });
      const symbolInfo = { symbolLibraryName: LIB_IEC, symbolName, variantName: variant, variant, representationType: 1 };
      graphs.push({
        type: "symbol",
        id: graphId,
        position: [p.pos.x + dx, p.pos.y + dy],
        rotation: 0,
        symbolInfo,
        fields: { mainFunction: false },
        ...plug && { param: { plugLocation: plug, plugLocationAuto: plug } },
        attributeRecord: {
          ...plug && { 3301: plug, 3316: plug },
          ...r.designation && { 3003: r.designation },
          ...r.description && { 3004: r.description }
        }
      });
    }
    const content = JSON.stringify({ graphs, wires: [], linkInfos: [], defs: [] });
    return { variant: { name, type: name, representationType: "Multi-line", content }, links, kind: "strip", originShift: [dx, dy] };
  }
  function plcWindows(part, rows, groups, models, addresses, keepSymbols, addressCode) {
    const views = part.variants?.filter((v) => [1, 2, 4].includes(v.function_type)).sort((a, b) => a.function_type - b.function_type || a.variant_id - b.variant_id);
    const path = views?.[0]?.macro_source?.path;
    if (!views?.length || !path?.toLowerCase().endsWith(".ema") || views.some((v) => v.macro_source?.path !== path) || new Set(views.map((v) => v.function_type + ":" + v.variant_id)).size !== views.length || !views.some((v) => v.ema_functions?.some((r) => r.special ? r.master === "1" : r.master === "352")))
      return;
    const lookup = plcLookup(part, rows, groups);
    const result = /* @__PURE__ */ new Map();
    for (const view of views) {
      const { symbol, topology, ema_functions: records } = view;
      if (!records?.length || !symbol?.key?.startsWith("user:ema:") || !symbol.pins.length || !topology || topology.ports.length !== symbol.pins.length || topology.transfer_pins.length || view.devices?.length || view.transfers?.length || view.connections && Object.entries(view.connections).some(([k, values]) => k !== "junctions" && values.length) || view.function_type !== 1 && (topology.candidates.length || topology.junction_links.length) || symbol.bridges?.length || view.unresolved?.length || new Set(records.map((r) => r.object)).size !== records.length)
        continue;
      const item = strip(view) ?? plcBox(view, lookup, keepSymbols);
      if (item)
        result.set(view, item);
    }
    const primary = new Set([...result.keys()].filter((v) => v.variant_id === 0).map((v) => v.function_type));
    for (const v of result.keys())
      if (!primary.has(v.function_type))
        result.delete(v);
    if (!result.size)
      return;
    applyPlcAddresses(part.part_number || part.id, result, addresses, addressCode);
    for (const [view, item] of result) {
      if (!view.topology?.candidates.length)
        continue;
      const routable = item.links.filter((l) => l.qualifiedLabel && (l.symbolName === "PLCCP" || l.symbolName === "DCP"));
      const plan = planWires(view, view.topology, routable, models, item.originShift);
      item.plan = plan;
      if (!plan.wires.length)
        continue;
      const content = JSON.parse(item.variant.content);
      content.wires = plan.wires;
      content.graphs.push(...plan.graphs);
      item.variant.content = JSON.stringify(content);
    }
    return result;
  }

  // packages/ads-mapper/dist/ema-graphics.js
  function edzGraphicViews(part, native) {
    const variants = [];
    const sources = (part.variants ?? []).filter((v) => {
      const rep = macroRepFromEplanFuncType(v.function_type);
      return rep && isSchematicRep(rep);
    });
    const path = sources[0]?.macro_source?.path;
    const views = [];
    if (!path?.toLowerCase().endsWith(".ema") || sources.some((v) => v.macro_source?.path !== path)) {
      return { variants, views };
    }
    const keys = /* @__PURE__ */ new Map();
    for (const v of sources) {
      const key3 = v.function_type + ":" + v.variant_id;
      keys.set(key3, keys.has(key3) ? null : v);
    }
    for (const v of keys.values()) {
      if (!v?.macro_source?.attr || !v.symbol?.key?.startsWith("user:ema:"))
        continue;
      const representationType = macroRepFromEplanFuncType(v.function_type);
      const name = macroVariantLetter(v.variant_id);
      if (!name || native.some((n2) => n2.representationType === representationType && n2.type === name))
        continue;
      const visible = v.symbol.prims.filter((p) => !("Text" in p && !p.Text.text?.trim()));
      const prims = visible.filter((p) => !("Field" in p && p.Field.kind === "Tag"));
      const omittedFields = visible.length - prims.length;
      const geo = drawing(v, prims, "g" + v.function_type + name);
      if (!geo)
        continue;
      const view = {
        functionType: v.function_type,
        variantId: v.variant_id,
        omittedFields,
        unresolved: v.unresolved?.length ?? 0
      };
      const extra = { edzGraphic: { ...view, originShift: geo.originShift } };
      const content = JSON.stringify({ graphs: geo.shapes, wires: [], linkInfos: [], defs: [], extra });
      variants.push({ name, type: name, representationType, content });
      views.push(view);
    }
    return { variants, views };
  }
  function drawing(v, prims, prefix) {
    for (const item of v.connections?.interruptions ?? []) {
      const { label: label2, pos } = item;
      if (!label2 || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y))
        return null;
      prims.push({ Text: { text: label2, pos, size: 2.5, anchor: "Left" } });
    }
    const geo = symbolToEaShapes({ ...v.symbol, prims }, { prefix, allowFlatDrawing: true });
    if (!geo || geo.renderedPrimCount !== prims.length || geo.shapes.some((g) => g.type === "picture"))
      return null;
    return geo;
  }
  function graphicWindows(part) {
    const variants = [];
    for (const v of part.variants ?? []) {
      const representationType = macroRepFromEplanFuncType(v.function_type);
      if (!representationType || !isSchematicRep(representationType))
        continue;
      const name = macroVariantLetter(v.variant_id);
      if (!name || v.symbol.pins?.length || v.ema_functions?.length || v.unresolved?.length || v.devices?.length || v.connection_markers?.length || v.transfers?.length || Object.keys(v.connections ?? {}).some((k) => k !== "interruptions"))
        return null;
      const geo = drawing(v, [...v.symbol.prims], name + "g");
      if (!geo)
        return null;
      const content = JSON.stringify({ graphs: geo.shapes, wires: [], linkInfos: [], defs: [] });
      variants.push({ name, type: name, representationType, content });
    }
    return variants.length ? variants : null;
  }

  // packages/ads-mapper/dist/macro-content.js
  var MM_TO_PX = 5;
  var ROW_PITCH_MM = 40;
  var ORIGIN_MM = [100, 100];
  var PIN_SEPARATOR = "\xB6";
  function macroVariant(rows, opts = {}) {
    if (!rows.length)
      return null;
    const prefix = opts.idPrefix ?? "m";
    const pitch = opts.rowPitchMm ?? ROW_PITCH_MM;
    const name = opts.variantName ?? "A";
    const graphs = [];
    rows.forEach((row2, i) => {
      const x = ORIGIN_MM[0];
      const y = ORIGIN_MM[1] + i * pitch;
      const graph = {
        id: `${prefix}sym${i + 1}`,
        type: "symbol",
        // nHe 的 symbol 分支：`o.position=[$p(u),$p(s)]`（$p = ×5）
        // ⇒ 此处必须写 mm，写 px 会被放大 5 倍。
        position: [x, y],
        rotation: 0,
        symbolInfo: {
          symbolLibraryName: row2.symbol.symbolLibraryName,
          symbolName: row2.symbol.symbolName,
          // FHe 读 variant ?? variantName，两者都给更稳
          variant: row2.symbol.variant,
          variantName: row2.symbol.variant
        },
        fields: {
          featureDefinition: row2.featureDefinition,
          mainFunction: row2.isMain
        }
      };
      if (row2.pins?.length) {
        graph.param = {
          pins: row2.pins.map((index, k) => ({
            id: k + 1,
            type: "none",
            index,
            desc: "",
            rotation: 0,
            direction: k % 2 === 0 ? "up" : "down",
            offset: [0, k % 2 === 0 ? -25 : 25]
          }))
        };
      }
      graphs.push(graph);
    });
    for (const [i, sh] of (opts.extraShapes ?? []).entries()) {
      graphs.push({
        id: `${prefix}sh${i + 1}`,
        type: sh.type ?? "line",
        svg: sh.svg
      });
    }
    const content = {
      graphs,
      wires: [],
      linkInfos: [],
      // CHe 会按解析到的 variantId 重建；这里留空
      defs: []
    };
    return {
      name,
      type: name,
      representationType: "Multi-line",
      content: JSON.stringify(content)
    };
  }
  function estimateMacroSize(rows, rowPitchMm = ROW_PITCH_MM) {
    const h = Math.max(rowPitchMm, rows.length * rowPitchMm);
    const w = rowPitchMm;
    return { widthMm: w, heightMm: h, widthPx: w * MM_TO_PX, heightPx: h * MM_TO_PX };
  }
  function attributeTextGraph(id, code, positionMm) {
    const names2 = { 22001: "\u90E8\u4EF6\u7F16\u53F7[1]", 22002: "\u578B\u53F7[1]", 22003: "\u8BA2\u8D27\u53F7[1]" };
    return {
      id,
      type: "dynamicText",
      text: names2[code],
      position: positionMm,
      binding: { code, name: names2[code] }
    };
  }

  // packages/ads-mapper/dist/macro-category.js
  var MACRO_CATEGORIES = ["WINDOW_MACRO", "SYMBOL_MACRO", "PAGE_MACRO"];
  function macroExtension(path) {
    const m = /\.([A-Za-z0-9]+)$/.exec(path.trim());
    return m ? m[1].toLowerCase() : "";
  }
  function categoryFromMacroPath(path) {
    const p = (path ?? "").trim();
    if (!p)
      return { category: "SYMBOL_MACRO", basis: "synthesized" };
    const ext = macroExtension(p);
    if (ext === "ema")
      return { category: "WINDOW_MACRO", basis: "vendor-ema", sourcePath: p };
    if (ext === "ems")
      return { category: "SYMBOL_MACRO", basis: "vendor-ems", sourcePath: p };
    if (ext === "emp")
      return { category: "PAGE_MACRO", basis: "vendor-other", sourcePath: p };
    return { category: "SYMBOL_MACRO", basis: "vendor-other", sourcePath: p };
  }
  function isSchematicMacroSource(functionType) {
    return functionType === EPLAN_FUNC_TYPE.MULTI_LINE || functionType === EPLAN_FUNC_TYPE.SINGLE_LINE || functionType === EPLAN_FUNC_TYPE.OVERVIEW;
  }

  // packages/ads-mapper/dist/report.js
  var EXTENSION_KEY = "edzImport";
  var EXTENSION_VERSION = 1;
  var MACRO_FEATURE_LOSSES = [
    { field: "isMainFunction", code: "4004", scope: "macro-only", reason: "Kk \u4E0D\u8F93\u51FA\uFF1B\u4E3B\u529F\u80FD\u6539\u7531\u56FE\u5143\u6392\u5E8F\u8868\u8FBE" },
    { field: "featureDesc", code: "4003", scope: "macro-only", reason: "Kk \u786C\u5199\u7A7A\u4E32" },
    { field: "featureSafety", code: "4015", scope: "macro-only", reason: "\u4EC5 ZHe\uFF08\u65E0\u5B8F\u8DEF\u5F84\uFF09\u8865 4015" },
    { field: "intrinsicallySafety", code: "4008", scope: "macro-only", reason: "\u4EC5 ZHe \u8865 4008" },
    { field: "terminalLevel", code: "3107", scope: "macro-only", reason: "YHe camelCase\u2192\u7801\u6620\u5C04\u4EC5\u5728 ZHe \u5C3E\u90E8" },
    { field: "channelCode", code: "3308", scope: "macro-only", reason: "\u540C\u4E0A" },
    { field: "cableColor", code: "3205", scope: "macro-only", reason: "\u540C\u4E0A" },
    { field: "cabDiameter", code: "3206", scope: "macro-only", reason: "\u540C\u4E0A" },
    { field: "cabUnit", code: "3207", scope: "macro-only", reason: "\u540C\u4E0A" },
    { field: "plugLocationAuto", code: "3316", scope: "macro-only", reason: "Kk \u4ECE attributeRecord \u53D6\uFF0C\u529F\u80FD\u884C\u4E0A\u7684\u503C\u4E0D\u751F\u6548" },
    { field: "shieldedFrom", code: null, scope: "both", reason: "ADS \u65E0\u6620\u5C04" },
    { field: "potentialType", code: null, scope: "both", reason: "ADS \u65E0\u6620\u5C04" }
  ];
  var MACRO_LOST_FIELDS = new Set(MACRO_FEATURE_LOSSES.filter((l) => l.scope === "macro-only").map((l) => l.field));
  function extractLostFields(row2) {
    const lost = {};
    for (const [k, v] of Object.entries(row2)) {
      if (!MACRO_LOST_FIELDS.has(k))
        continue;
      if (v == null || v === "")
        continue;
      if (k === "isMainFunction" && v === false)
        continue;
      lost[k] = v;
    }
    return lost;
  }
  function buildExtension(input) {
    const { featureRows, plan } = input;
    const ext = {
      version: EXTENSION_VERSION,
      producer: input.producer ?? "openecraft-edz\u2192ads",
      macro: plan.eligible
    };
    if (!plan.eligible) {
      ext.macroBlockers = plan.blockers.map((b) => b.code);
    }
    const remarks = featureRows.map((row2, i) => {
      const r = { id: Number(row2.id ?? i + 1) };
      if (row2.featureDefinition)
        r.featureDefinition = String(row2.featureDefinition);
      if (row2.linkPointIndex)
        r.linkPointIndex = String(row2.linkPointIndex);
      if (row2.linkPointDesc)
        r.linkPointDesc = String(row2.linkPointDesc);
      if (plan.eligible) {
        const lost = extractLostFields(row2);
        if (Object.keys(lost).length)
          r.lost = lost;
        const p = plan.rows.find((x) => x.originalDefinition === String(row2.featureDefinition ?? "") && x.sourcePins.join(" ") === String(row2.linkPointIndex ?? "")) ?? plan.rows[i];
        if (p) {
          r.macroSymbol = {
            name: p.symbol.symbolName,
            library: p.symbol.symbolLibraryName,
            variant: p.symbol.variant
          };
          r.macroPins = p.pins;
        }
      }
      return r;
    });
    if (remarks.length)
      ext.features = remarks;
    if (input.overrides?.length)
      ext.overrides = input.overrides;
    const notes = [...input.notes ?? [], ...plan.blockers, ...plan.rows.flatMap((r) => r.notes)];
    if (notes.length) {
      ext.notes = notes.map((n2) => ({ code: n2.code, message: n2.message }));
    }
    return ext;
  }
  function summarizeCoverage(parts) {
    const counts = {
      sourceAttributes: 0,
      preservedAttributes: 0,
      sourceTemplates: 0,
      parsedTemplates: 0,
      deviceBoxTemplates: 0,
      nativeDeviceBoxes: 0,
      nativeDeviceBoxViews: 0,
      noteFields: 0,
      seriesFromNotes: 0,
      specificationValues: 0,
      variantValues: 0,
      components: 0,
      componentQuantities: 0,
      unresolvedComponents: 0,
      nestedProperties: 0,
      propertyLabels: 0,
      descriptionEntries: 0,
      accessoryPositions: 0,
      externalAccessories: 0,
      originalPictures: 0,
      declaredPictures: 0,
      mappedTemplates: 0,
      approximateTemplates: 0,
      describedTemplates: 0,
      signalConflicts: 0,
      schematicViews: 0,
      windowViews: 0,
      graphicOnlyViews: 0,
      multilinePrimitives: 0,
      renderedPrimitives: 0,
      decodedPins: 0,
      windowPins: 0,
      source3DViews: 0,
      layouts: 0,
      layoutVariants: 0,
      pictures: 0,
      plcBoxes: 0,
      plcNativeBoxes: 0,
      plcAddresses: 0,
      plcNativeAddresses: 0,
      plcAdaptedBases: 0,
      plcChannels: 0,
      plcAddressConflicts: 0,
      plcViews: 0,
      plcPins: 0,
      plcPinsWithUniqueRow: 0,
      plcNetworkPins: 0,
      plcHiddenPins: 0
    };
    for (const { facts: f } of parts) {
      counts.sourceAttributes += f.sourceAttributeCount ?? 0;
      counts.deviceBoxTemplates += f.deviceBoxTemplateCount ?? 0;
      counts.nativeDeviceBoxes += f.nativeDeviceBoxCount ?? 0;
      counts.nativeDeviceBoxViews += f.nativeDeviceBoxViewCount ?? 0;
      counts.noteFields += f.noteFieldCount ?? 0;
      counts.seriesFromNotes += f.seriesFromNoteCount ?? 0;
      counts.specificationValues += f.specificationValueCount ?? 0;
      counts.variantValues += f.variantValueCount ?? 0;
      counts.accessoryPositions += f.accessoryPositionCount ?? 0;
      counts.externalAccessories += f.externalAccessoryCount ?? 0;
      counts.components += f.componentCount ?? 0;
      counts.componentQuantities += f.componentQuantityCount ?? 0;
      counts.unresolvedComponents += f.unresolvedComponentCount ?? 0;
      counts.nestedProperties += f.nestedPropertyCount ?? 0;
      counts.propertyLabels += f.propertyLabelCount ?? 0;
      counts.descriptionEntries += f.descriptionEntryCount ?? 0;
      if (f.originalPicture != null)
        counts.declaredPictures++;
      if (f.originalPicture)
        counts.originalPictures++;
      if (f.sourcePreserved)
        counts.preservedAttributes += f.sourceAttributeCount ?? 0;
      if (f.sourceTemplateCount) {
        counts.sourceTemplates += f.sourceTemplateCount;
        counts.parsedTemplates += f.parsedTemplateCount ?? 0;
        counts.mappedTemplates += f.mappedTemplateCount ?? 0;
        counts.approximateTemplates += f.approximateRowCount ?? 0;
        counts.describedTemplates += f.describedRowCount ?? 0;
        counts.signalConflicts += f.signalConflictRowCount ?? 0;
      }
      counts.schematicViews += f.schematicViewCount ?? 0;
      counts.windowViews += f.windowMacroVariantCount ?? 0;
      counts.graphicOnlyViews += f.graphicOnlyCount ?? 0;
      counts.multilinePrimitives += f.multilinePrimCount ?? 0;
      counts.renderedPrimitives += f.renderedPrimCount ?? 0;
      counts.decodedPins += f.decodedPinCount ?? 0;
      counts.windowPins += f.windowPinCount ?? 0;
      counts.plcBoxes += f.plcBoxCount ?? 0;
      counts.plcNativeBoxes += f.plcNativeBoxCount ?? 0;
      counts.plcNativeAddresses += f.plcNativeAddressCount ?? 0;
      counts.plcAdaptedBases += f.plcAdaptedBaseCount ?? 0;
      counts.plcAddresses += f.plcAddressCount ?? 0;
      counts.plcChannels += f.plcChannelCount ?? 0;
      counts.plcAddressConflicts += f.plcAddressConflictCount ?? 0;
      counts.plcViews += f.plcViewCount ?? 0;
      counts.plcPins += f.plcPinCount ?? 0;
      counts.plcPinsWithUniqueRow += f.plcMappedRowCount ?? 0;
      counts.plcNetworkPins += f.plcNetworkPinCount ?? 0;
      counts.plcHiddenPins += f.plcHiddenPinCount ?? 0;
      counts.source3DViews += f.source3DViewCount ?? 0;
      counts.layouts += f.layoutCount;
      counts.layoutVariants += f.layoutVariantCount ?? f.layoutCount;
      counts.pictures += f.pictureCount;
    }
    return counts;
  }
  function coverageLines(summary) {
    const c = summary.coverage;
    if (!c)
      return [];
    const ratio = (n2, total) => total ? `${n2}/${total}\uFF08${(100 * n2 / total).toFixed(1)}%\uFF09` : "\u2014";
    return [
      `\u539F\u59CB\u5C5E\u6027\u7559\u5B58 ${ratio(c.preservedAttributes, c.sourceAttributes)}\uFF5C\u529F\u80FD\u6A21\u677F\u89E3\u6790 ${ratio(c.parsedTemplates, c.sourceTemplates)}`,
      ...c.noteFields || c.variantValues ? [`\u53D8\u4F53\u89C4\u683C ${c.variantValues} \u9879\uFF5C\u5907\u6CE8\u5171 ${c.noteFields} \u9879\uFF5C\u5199\u5165\u7CFB\u5217 ${c.seriesFromNotes} \u9879\uFF5C\u5199\u5165\u89C4\u683C\u6587\u672C ${c.specificationValues} \u9879`] : [],
      ...c.declaredPictures ? [`\u6E05\u5355\u539F\u56FE ${ratio(c.originalPictures, c.declaredPictures)}`] : [],
      ...c.accessoryPositions ? [`\u4FDD\u7559\u9644\u4EF6\u5F15\u7528 ${c.accessoryPositions} \u6761\uFF5C\u5176\u4E2D\u65E0\u552F\u4E00\u5305\u5185\u76EE\u6807 ${c.externalAccessories} \u6761`] : [],
      ...c.components ? [`\u5B50\u4EF6\u5F15\u7528 ${c.components} \u6761\uFF5C\u660E\u786E\u6570\u91CF ${c.componentQuantities} \u6761\uFF5C\u65E0\u552F\u4E00\u5305\u5185\u76EE\u6807 ${c.unresolvedComponents} \u6761`] : [],
      ...c.nestedProperties ? [`\u5D4C\u5957\u5C5E\u6027\u5199\u5165\u89C4\u683C ${ratio(c.propertyLabels, c.nestedProperties)}`] : [],
      ...c.descriptionEntries ? [`\u89E3\u6790\u63CF\u8FF0\u548C\u5907\u6CE8\u8BED\u8A00\u6761\u76EE ${c.descriptionEntries} \u6761\uFF08\u542B\u4E2D\u6027\u6587\u672C\uFF09`] : [],
      ...c.deviceBoxTemplates ? [`\u4E3B\u89C6\u56FE\u539F\u751F\u8BBE\u5907\u76D2 ${c.nativeDeviceBoxes}/${c.deviceBoxTemplates}\uFF5C\u542B\u539F\u751F\u8BBE\u5907\u76D2\u7684\u89C6\u56FE ${c.nativeDeviceBoxViews} \u4E2A\uFF08\u4E0D\u65B0\u589E\u7AEF\u5B50\uFF09`] : [],
      `\u6A21\u677F\u6620\u5C04\u5230\u529F\u80FD\u884C ${ratio(c.mappedTemplates, c.sourceTemplates)}\uFF0C\u5176\u4E2D\u8FD1\u4F3C ${c.approximateTemplates} \u884C\uFF0C\u7B26\u53F7\u52A0\u8BF4\u660E ${c.describedTemplates} \u884C\uFF0C\u529F\u80FD\u4E0E\u4FE1\u53F7\u51B2\u7A81 ${c.signalConflicts} \u884C`,
      `\u591A\u7EBF\u7B26\u53F7\u56FE\u5143\u7ED8\u5236 ${ratio(c.renderedPrimitives, c.multilinePrimitives)}\uFF5C\u72EC\u7ACB\u7A97\u53E3\u5B8F\u89C6\u56FE ${ratio(c.windowViews, c.schematicViews)}\uFF0C\u5176\u4E2D\u7EAF\u56FE\u5F62 ${c.graphicOnlyViews} \u4E2A`,
      `\u7A97\u53E3\u5B8F\u7AEF\u70B9 / \u5DF2\u89E3\u7801\u539F\u7406\u56FE\u7AEF\u70B9 ${ratio(c.windowPins, c.decodedPins)}\uFF5C\u5E03\u5C40 ${c.layouts} \u4E2A\u8D44\u6E90 / ${c.layoutVariants} \u4E2A\u53D8\u4F53\uFF5C\u4E3B\u56FE ${c.pictures}\uFF5C\u6E90 3D \u89C6\u56FE ${c.source3DViews}`,
      ...c.plcViews ? [`PLC \u539F\u751F\u76D2\u5B50 ${c.plcNativeBoxes}/${c.plcBoxes}\uFF5C\u8F6C\u4E3A DCP \u7684\u7AEF\u70B9 ${c.plcAdaptedBases}\uFF5C\u5E26\u901A\u9053\u53F7\u7684\u7AEF\u70B9 ${c.plcChannels}\uFF5C\u539F\u751F\u5C5E\u6027 / \u5DF2\u5199\u5165\u5730\u5740 ${c.plcNativeAddresses}/${c.plcAddresses}\uFF5C\u5730\u5740\u51B2\u7A81 ${c.plcAddressConflicts}`] : [],
      ...c.plcViews ? [`PLC \u7A97\u53E3\u89C6\u56FE ${c.plcViews}\uFF5C\u53EF\u89C1\u7AEF\u70B9 ${c.plcPins}\uFF5C\u552F\u4E00\u5339\u914D\u529F\u80FD\u884C ${c.plcPinsWithUniqueRow}\uFF5C\u7F51\u7EDC\u7AEF\u70B9\u8FD1\u4F3C ${c.plcNetworkPins}\uFF5C\u9690\u85CF\u7AEF\u70B9 ${c.plcHiddenPins}`] : []
    ];
  }
  function buildReport(input) {
    const issuesByCode = {};
    let featureRows = 0;
    let withMacro = 0;
    for (const p of input.parts) {
      if (p.facts.macro)
        withMacro++;
      featureRows += p.facts.featureRowCount;
      for (const n2 of p.notes)
        issuesByCode[n2.code] = (issuesByCode[n2.code] ?? 0) + 1;
      for (const l of p.losses) {
        const code = `LOSS_${l.kind.toUpperCase()}`;
        issuesByCode[code] = (issuesByCode[code] ?? 0) + 1;
      }
    }
    const parts = [...input.parts].sort((a, b) => {
      const wa = a.losses.length + a.notes.length;
      const wb = b.losses.length + b.notes.length;
      if (wa !== wb)
        return wb - wa;
      return a.materialNo.localeCompare(b.materialNo);
    });
    return {
      version: 1,
      producer: input.producer ?? "openecraft-edz\u2192ads",
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: {
        ...input.archive && { archive: input.archive },
        coverage: summarizeCoverage(input.parts),
        parts: input.parts.length,
        withMacro,
        withoutMacro: input.parts.length - withMacro,
        candidateSegments: input.parts.reduce((n2, p) => n2 + (p.facts.candidateSegmentCount ?? 0), 0),
        candidateRoutes: input.parts.reduce((n2, p) => n2 + (p.facts.candidateRouteCount ?? 0), 0),
        untracedSegments: input.parts.reduce((n2, p) => n2 + (p.facts.untracedSegmentCount ?? 0), 0),
        routePinsWithUniqueRow: input.parts.reduce((n2, p) => n2 + (p.facts.routePinRowCount ?? 0), 0),
        blockedSegments: input.parts.reduce((n2, p) => n2 + (p.facts.blockedSegmentCount ?? 0), 0),
        addressedTransfers: input.parts.reduce((n2, p) => n2 + (p.facts.addressedTransferCount ?? 0), 0),
        logicRows: input.parts.reduce((n2, p) => n2 + (p.facts.logicRowCount ?? 0), 0),
        dualPoints: input.parts.reduce((n2, p) => n2 + (p.facts.dualPointCount ?? 0), 0),
        foldedPoints: input.parts.reduce((n2, p) => n2 + (p.facts.foldedPointCount ?? 0), 0),
        sharedSegments: input.parts.reduce((n2, p) => n2 + (p.facts.sharedSegmentCount ?? 0), 0),
        nativeJunctions: input.parts.reduce((n2, p) => n2 + (p.facts.nativeJunctionCount ?? 0), 0),
        nativeWires: input.parts.reduce((n2, p) => n2 + (p.facts.nativeWireCount ?? 0), 0),
        windowPins: input.parts.reduce((n2, p) => n2 + (p.facts.windowPinCount ?? 0), 0),
        windowPinsWithUniqueRow: input.parts.reduce((n2, p) => n2 + (p.facts.uniqueWindowRowCount ?? 0), 0),
        peGroupMatches: input.parts.reduce((n2, p) => n2 + (p.facts.peGroupMatchCount ?? 0), 0),
        recoveredReferences: input.parts.reduce((n2, p) => n2 + (p.facts.recoveredReferenceCount ?? 0), 0),
        unresolvedReferences: input.parts.reduce((n2, p) => n2 + (p.facts.unresolvedReferenceCount ?? 0), 0),
        unnamedAnchors: input.parts.reduce((n2, p) => n2 + (p.facts.unnamedAnchorCount ?? 0), 0),
        standaloneWindowMacros: input.parts.filter((p) => p.facts.windowMacroVariantCount).length,
        featureRows,
        issuesByCode
      },
      adsCaveats: MACRO_FEATURE_LOSSES,
      parts
    };
  }
  function reportToText(report, maxParts = 20) {
    const L = [];
    const s = report.summary;
    L.push(`\u8F6C\u6362\u62A5\u544A  ${report.producer}  ${report.generatedAt}`);
    const windows = s.standaloneWindowMacros ?? 0;
    L.push(`\u90E8\u4EF6 ${s.parts}\uFF5C\u6750\u6599\u6709\u5B8F ${s.withMacro}\uFF5C\u6750\u6599\u65E0\u5B8F ${s.withoutMacro}\uFF5C\u72EC\u7ACB\u7A97\u53E3\u5B8F ${windows}\uFF5C\u529F\u80FD\u884C ${s.featureRows}`);
    L.push(...coverageLines(s));
    if (s.recoveredReferences || s.unresolvedReferences) {
      L.push(`\u7B26\u53F7\u5E93\u5F15\u7528\u5DF2\u5B9A\u4F4D ${s.recoveredReferences ?? 0}\uFF5C\u5F85\u89E3\u6790 ${s.unresolvedReferences ?? 0}\uFF5C\u65E0\u4EE3\u53F7\u7AEF\u70B9 ${s.unnamedAnchors ?? 0}`);
    }
    if (s.dualPoints || s.foldedPoints) {
      L.push(`DCP2 ${s.dualPoints ?? 0}\uFF5C\u6309\u65AD\u70B9\u6298\u53E0\u4E3A DCP ${s.foldedPoints ?? 0}\uFF5C\u5B9E\u9A8C\u6027\u5BFC\u7EBF ${s.nativeWires ?? 0}\uFF5CADS \u8F6C\u5411\u8282\u70B9 ${s.nativeJunctions ?? 0}`);
    }
    if (s.windowPins) {
      L.push(`\u7A97\u53E3\u5B8F\u7AEF\u70B9 ${s.windowPins}\uFF5C\u552F\u4E00\u5339\u914D\u6750\u6599\u884C ${s.windowPinsWithUniqueRow ?? 0}`);
      if (s.peGroupMatches)
        L.push(`\u5176\u4E2D ${s.peGroupMatches} \u4E2A PE \u7AEF\u70B9\u6309\u8FDE\u7EED\u6A21\u677F\u4F4D\u7F6E\u548C\u591A\u4E2A\u89C6\u56FE\u4E2D\u7684\u4E09\u76F8\u7AEF\u5B50\u7EC4\u5339\u914D`);
    }
    if (s.logicRows || s.addressedTransfers || s.candidateSegments || s.blockedSegments) {
      L.push(`\u7AEF\u5B50\u903B\u8F91\u884C ${s.logicRows ?? 0}\uFF5C\u5DF2\u5B9A\u4F4D\u4F20\u9012\u8BB0\u5F55 ${s.addressedTransfers ?? 0}\uFF5C\u5019\u9009\u8FDE\u63A5\u6BB5 ${s.candidateSegments ?? 0}\uFF5C\u65AD\u70B9\u963B\u6B62 ${s.blockedSegments ?? 0}${s.nativeWires ? "" : "\uFF08\u672A\u751F\u6210\u5BFC\u7EBF\uFF09"}`);
    }
    if (s.candidateRoutes || s.untracedSegments) {
      L.push(`\u5019\u9009\u8DEF\u5F84 ${s.candidateRoutes ?? 0}\uFF5C\u5339\u914D\u6750\u6599\u884C\u7684\u8DEF\u5F84\u7AEF\u70B9 ${s.routePinsWithUniqueRow ?? 0}\uFF5C\u5171\u7528\u6BB5 ${s.sharedSegments ?? 0}\uFF5C\u672A\u6210\u8DEF\u5F84\u7684\u5019\u9009\u6BB5 ${s.untracedSegments ?? 0}`);
    }
    const issues = Object.entries(s.issuesByCode).sort((a, b) => b[1] - a[1]);
    if (issues.length) {
      L.push("");
      L.push("\u95EE\u9898\u6C47\u603B\uFF1A");
      for (const [code, n2] of issues)
        L.push(`  ${code}  \xD7${n2}`);
    }
    const flagged = report.parts.filter((p) => p.losses.length || p.notes.length);
    if (flagged.length) {
      L.push("");
      L.push(`\u9700\u5173\u6CE8\u7684\u90E8\u4EF6\uFF08${flagged.length}\uFF0C\u5217\u524D ${Math.min(maxParts, flagged.length)}\uFF09\uFF1A`);
      for (const p of flagged.slice(0, maxParts)) {
        L.push(`  ${p.materialNo}${p.name ? " \u2014 " + p.name : ""}`);
        for (const n2 of p.notes)
          L.push(`    [${n2.code}] ${n2.message}`);
        for (const l of p.losses)
          L.push(`    [\u4E22\u5931\xB7${l.kind}] ${l.message}`);
      }
    }
    L.push("");
    L.push("ADS \u4FA7\u5DF2\u77E5\u635F\u5931\uFF08\u5B8F\u8DEF\u5F84\uFF09\uFF1A");
    for (const c of report.adsCaveats) {
      L.push(`  ${c.field}${c.code ? "(" + c.code + ")" : ""} \u2014 ${c.reason}${c.scope === "both" ? "\uFF3B\u4E24\u6761\u8DEF\u5F84\u90FD\u4E22\uFF3D" : ""}`);
    }
    return L.join("\n");
  }

  // packages/ads-mapper/dist/name-override.js
  function kindOfDefinition(name) {
    const s = String(name ?? "");
    if (/^常开触点/.test(s))
      return "no";
    if (/^常闭触点/.test(s))
      return "nc";
    return null;
  }
  var NO_DEFINITION = "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9";
  var NC_DEFINITION = "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9";
  function templateContacts(rows) {
    const kinds2 = rows.map((r) => {
      const byDef = kindOfDefinition(String(r.featureDefinition ?? ""));
      if (byDef)
        return byDef;
      const pins = String(r.linkPointIndex ?? "").split(/[\s¶]+/).filter(Boolean);
      const sem = pins.length ? pinSemantics(pins) : null;
      if (sem?.kind === "no" || sem?.kind === "nc")
        return sem.kind;
      return null;
    });
    return {
      no: kinds2.filter((k) => k === "no").length,
      nc: kinds2.filter((k) => k === "nc").length,
      kinds: kinds2
    };
  }
  function applyNameOverride(part, rows, policy = "off") {
    if (policy === "off" || !rows.length)
      return { rows: [...rows], records: [] };
    const decl = [part.name, part.description, part.type_number].map((s) => declaredContacts(s ?? "")).find((d) => d != null) ?? null;
    if (!decl)
      return { rows: [...rows], records: [] };
    const tpl = templateContacts(rows);
    if (tpl.kinds.some((k) => k === null))
      return { rows: [...rows], records: [] };
    if (tpl.no === decl.no && tpl.nc === decl.nc)
      return { rows: [...rows], records: [] };
    if (tpl.no + tpl.nc !== decl.no + decl.nc)
      return { rows: [...rows], records: [] };
    const groups = auxPinGroups(decl);
    if (groups.length !== rows.length)
      return { rows: [...rows], records: [] };
    const records = [];
    const out = rows.map((row2, i) => {
      const want = decl.order[i];
      const have = tpl.kinds[i];
      const pins = groups[i];
      const next = { ...row2 };
      if (have !== want) {
        const toDef = want === "no" ? NO_DEFINITION : NC_DEFINITION;
        records.push({
          field: `features[${i}].featureDefinition`,
          from: row2.featureDefinition ?? null,
          to: toDef,
          reason: `\u540D\u79F0\u58F0\u660E ${decl.no}NO+${decl.nc}NC\uFF0C\u5382\u5546\u6A21\u677F\u4E3A ${tpl.no}NO+${tpl.nc}NC\uFF0C\u4EE5\u540D\u79F0\u4E3A\u51C6`
        });
        next.featureDefinition = toDef;
        const toSym = want === "no" ? "S" : "O";
        if (row2.symbolName !== toSym) {
          records.push({
            field: `features[${i}].symbolName`,
            from: row2.symbolName ?? null,
            to: toSym,
            reason: "\u7B26\u53F7\u968F\u529F\u80FD\u5B9A\u4E49\u7EA0\u6B63"
          });
          next.symbolName = toSym;
          next.symbolLibraryName = row2.symbolLibraryName || "IEC_SYS_Symbol";
        }
      }
      const fromPins = String(row2.linkPointIndex ?? "");
      const toPins = pins.join(" ");
      if (fromPins !== toPins) {
        records.push({
          field: `features[${i}].linkPointIndex`,
          from: fromPins || null,
          to: toPins,
          reason: "\u8FDE\u63A5\u70B9\u4EE3\u53F7\u6309\u540D\u79F0\u58F0\u660E\u7684\u89E6\u70B9\u7C7B\u578B\u91CD\u6392\uFF08EPLAN \u60EF\u4F8B NO=13/14\u2026\u3001NC=21/22\u2026\uFF09"
        });
        next.linkPointIndex = toPins;
      }
      return next;
    });
    return { rows: out, records };
  }

  // packages/ads-mapper/dist/symbol-number-data.js
  var SYMBOL_NUMBER_ENTRIES = [
    {
      "symbolId": 194,
      "number": 32,
      "symbolName": "X",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 213,
      "number": 34,
      "symbolName": "X1_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3447,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 214,
      "number": 35,
      "symbolName": "X1_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3448,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C1\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 215,
      "number": 36,
      "symbolName": "X2_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 216,
      "number": 37,
      "symbolName": "XF",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 217,
      "number": 38,
      "symbolName": "XFD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 218,
      "number": 39,
      "symbolName": "XTR1_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 219,
      "number": 40,
      "symbolName": "XTR2_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 220,
      "number": 41,
      "symbolName": "XTR_SCH",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 221,
      "number": 42,
      "symbolName": "X2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 223,
      "number": 44,
      "symbolName": "X2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 224,
      "number": 45,
      "symbolName": "X2_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 225,
      "number": 46,
      "symbolName": "X2_BU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 226,
      "number": 47,
      "symbolName": "X2_BU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 227,
      "number": 48,
      "symbolName": "X2_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 228,
      "number": 49,
      "symbolName": "X2_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 229,
      "number": 50,
      "symbolName": "X2_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 2808,
      "number": 50,
      "symbolName": "LPE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4107,
      "featureName": "\u7EBF\u8DEF\u8FDE\u63A5\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 230,
      "number": 51,
      "symbolName": "X2_ST2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 231,
      "number": 52,
      "symbolName": "X2_STBU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 232,
      "number": 53,
      "symbolName": "X2_STBU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 233,
      "number": 54,
      "symbolName": "X3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 234,
      "number": 55,
      "symbolName": "X3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 235,
      "number": 56,
      "symbolName": "X4_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 236,
      "number": 57,
      "symbolName": "X4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 237,
      "number": 58,
      "symbolName": "XTR3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3451,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 238,
      "number": 59,
      "symbolName": "X3_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3453,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 239,
      "number": 60,
      "symbolName": "X3_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 240,
      "number": 61,
      "symbolName": "X3_BU1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 241,
      "number": 62,
      "symbolName": "X3_BU12",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 242,
      "number": 63,
      "symbolName": "X3_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 243,
      "number": 64,
      "symbolName": "X3_ST1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 244,
      "number": 65,
      "symbolName": "X3_ST12",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3455,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 245,
      "number": 66,
      "symbolName": "X4_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3457,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 246,
      "number": 67,
      "symbolName": "X4_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3457,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 247,
      "number": 68,
      "symbolName": "X3_BU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 248,
      "number": 69,
      "symbolName": "X3_BU22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 249,
      "number": 70,
      "symbolName": "X3_ST2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 250,
      "number": 71,
      "symbolName": "X3_ST22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251,
      "number": 72,
      "symbolName": "X3_STBU1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 252,
      "number": 73,
      "symbolName": "X3_STBU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 253,
      "number": 74,
      "symbolName": "X4_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 254,
      "number": 75,
      "symbolName": "X4_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 255,
      "number": 76,
      "symbolName": "X4_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 256,
      "number": 77,
      "symbolName": "XT1_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 257,
      "number": 78,
      "symbolName": "XT2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 258,
      "number": 79,
      "symbolName": "XT3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 259,
      "number": 80,
      "symbolName": "XT4OL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 260,
      "number": 81,
      "symbolName": "XT4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3459,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 261,
      "number": 82,
      "symbolName": "X6_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3461,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 262,
      "number": 83,
      "symbolName": "X6_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3461,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 263,
      "number": 84,
      "symbolName": "X6_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3463,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 264,
      "number": 85,
      "symbolName": "X6_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3463,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 265,
      "number": 86,
      "symbolName": "X6_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3463,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 266,
      "number": 87,
      "symbolName": "X8_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3465,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 267,
      "number": 88,
      "symbolName": "X8_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3465,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 268,
      "number": 89,
      "symbolName": "X8_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3467,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 269,
      "number": 90,
      "symbolName": "X8_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3467,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 270,
      "number": 91,
      "symbolName": "X8_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3467,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 271,
      "number": 92,
      "symbolName": "X5_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3469,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 272,
      "number": 93,
      "symbolName": "X5_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3469,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 275,
      "number": 94,
      "symbolName": "X5_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3470,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 276,
      "number": 95,
      "symbolName": "X5_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3470,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 277,
      "number": 96,
      "symbolName": "X5_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3470,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 278,
      "number": 97,
      "symbolName": "X7_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3473,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 279,
      "number": 98,
      "symbolName": "X7_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3473,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 280,
      "number": 99,
      "symbolName": "X7_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3474,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 281,
      "number": 100,
      "symbolName": "X7_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3474,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 282,
      "number": 101,
      "symbolName": "X7_B_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3474,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C7\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 283,
      "number": 102,
      "symbolName": "X9_NB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3478,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C9\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 286,
      "number": 103,
      "symbolName": "X9_B_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3477,
      "featureName": "\u7AEF\u5B50\uFF0C\u5E38\u89C4\uFF0C\u5E26\u6709\u978D\u578B\u8DF3\u7EBF\uFF0C9\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 294,
      "number": 106,
      "symbolName": "XBD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3481,
      "featureName": "\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 295,
      "number": 107,
      "symbolName": "XBD2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3481,
      "featureName": "\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 296,
      "number": 108,
      "symbolName": "XBKOAX_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3482,
      "featureName": "SH\u6BCD\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 297,
      "number": 109,
      "symbolName": "XBS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3483,
      "featureName": "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298,
      "number": 110,
      "symbolName": "XBSK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3483,
      "featureName": "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 299,
      "number": 111,
      "symbolName": "XBS_SK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3483,
      "featureName": "\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 300,
      "number": 112,
      "symbolName": "XSD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3484,
      "featureName": "\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 301,
      "number": 113,
      "symbolName": "XSD2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3484,
      "featureName": "\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 302,
      "number": 114,
      "symbolName": "XSKOAX_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3485,
      "featureName": "SH\u516C\u63D2\u9488\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 315,
      "number": 117,
      "symbolName": "PLC_CBOX_CON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 324,
      "number": 120,
      "symbolName": "PLC_CBOX_PCON_PLUG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 325,
      "number": 121,
      "symbolName": "K",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 327,
      "number": 122,
      "symbolName": "KP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3511,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 330,
      "number": 125,
      "symbolName": "KA2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3506,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 332,
      "number": 126,
      "symbolName": "KR2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3512,
      "featureName": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 333,
      "number": 127,
      "symbolName": "KAR2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3507,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 334,
      "number": 128,
      "symbolName": "KF1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3508,
      "featureName": "\u7EBF\u5708,\u7535\u6D41\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 335,
      "number": 129,
      "symbolName": "KL2S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3509,
      "featureName": "\u7EBF\u5708,\u81EA\u6291\u5236\u7EE7\u7535\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 337,
      "number": 130,
      "symbolName": "KM2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3510,
      "featureName": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 338,
      "number": 131,
      "symbolName": "KRES",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 339,
      "number": 132,
      "symbolName": "KRM2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3509,
      "featureName": "\u7EBF\u5708,\u81EA\u6291\u5236\u7EE7\u7535\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 340,
      "number": 133,
      "symbolName": "KS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 341,
      "number": 134,
      "symbolName": "KS2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 342,
      "number": 135,
      "symbolName": "KST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 344,
      "number": 137,
      "symbolName": "PLC_CBOX_PCON_PLUG_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 345,
      "number": 138,
      "symbolName": "PLC_CBOX_PCON_PLUG_FEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 347,
      "number": 139,
      "symbolName": "PLC_CBOX_PCON_PLUG_M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 367,
      "number": 156,
      "symbolName": "F1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3547,
      "featureName": "\u7194\u65AD\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 368,
      "number": 157,
      "symbolName": "FLTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 370,
      "number": 159,
      "symbolName": "KT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3513,
      "featureName": "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 371,
      "number": 160,
      "symbolName": "KW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3514,
      "featureName": "\u7EBF\u5708,\u4EA4\u6D41",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 372,
      "number": 161,
      "symbolName": "KWU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "featureName": "\u7EBF\u5708,\u4E3B\u56DE\u8DEF\u5206\u65AD",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 373,
      "number": 162,
      "symbolName": "K_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3517,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 376,
      "number": 163,
      "symbolName": "KAR3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3520,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 377,
      "number": 164,
      "symbolName": "KM3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3521,
      "featureName": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 378,
      "number": 165,
      "symbolName": "KR3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3519,
      "featureName": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 379,
      "number": 166,
      "symbolName": "KRM3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3523,
      "featureName": "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 380,
      "number": 167,
      "symbolName": "KS3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3517,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 381,
      "number": 168,
      "symbolName": "KST3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3517,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 382,
      "number": 169,
      "symbolName": "KT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3522,
      "featureName": "\u7EBF\u5708,\u65F6\u949F\u53D1\u751F\u5668,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 383,
      "number": 170,
      "symbolName": "KA3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3518,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 384,
      "number": 171,
      "symbolName": "K_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3525,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 385,
      "number": 172,
      "symbolName": "KA4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3526,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 386,
      "number": 173,
      "symbolName": "KR4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3527,
      "featureName": "\u7EBF\u5708,\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 387,
      "number": 174,
      "symbolName": "KAR4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3528,
      "featureName": "\u7EBF\u5708,\u5438\u5408\u5EF6\u65F6\u548C\u91CA\u653E\u5EF6\u65F6,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 388,
      "number": 175,
      "symbolName": "KL4S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3531,
      "featureName": "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 391,
      "number": 176,
      "symbolName": "KM4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3529,
      "featureName": "\u7EBF\u5708,\u591A\u529F\u80FD\u7EE7\u7535\u5668,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 392,
      "number": 177,
      "symbolName": "KRM4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3531,
      "featureName": "\u96F6\u5E8F\u7EE7\u7535\u5668/\u9501\u5B9A\u63A5\u89E6\u5668,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 393,
      "number": 178,
      "symbolName": "KS4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3525,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 394,
      "number": 179,
      "symbolName": "KST4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3525,
      "featureName": "\u7EBF\u5708,\u5E38\u89C4,4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 395,
      "number": 180,
      "symbolName": "O_EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 396,
      "number": 181,
      "symbolName": "S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 397,
      "number": 182,
      "symbolName": "SL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3437,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 398,
      "number": 183,
      "symbolName": "SLA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3437,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 399,
      "number": 184,
      "symbolName": "SL-EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3437,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 400,
      "number": 185,
      "symbolName": "SMW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 401,
      "number": 186,
      "symbolName": "SNE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3538,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u6EDE\u540E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 402,
      "number": 187,
      "symbolName": "SOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3536,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 403,
      "number": 188,
      "symbolName": "SSOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3537,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 404,
      "number": 189,
      "symbolName": "SSTR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3535,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u5F39\u7C27\u590D\u4F4D",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 406,
      "number": 191,
      "symbolName": "SSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3545,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 407,
      "number": 192,
      "symbolName": "ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3544,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 408,
      "number": 193,
      "symbolName": "SVE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3542,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8D85\u524D",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 410,
      "number": 194,
      "symbolName": "SWB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3541,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 411,
      "number": 195,
      "symbolName": "SWL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3540,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 412,
      "number": 196,
      "symbolName": "SWR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3539,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 413,
      "number": 197,
      "symbolName": "S_EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 415,
      "number": 198,
      "symbolName": "S_EL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "featureName": "\u5E38\u5F00\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 416,
      "number": 199,
      "symbolName": "SL2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3549,
      "featureName": "\u4E24\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 417,
      "number": 200,
      "symbolName": "SL3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3551,
      "featureName": "\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 418,
      "number": 201,
      "symbolName": "FTH",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3567,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 419,
      "number": 202,
      "symbolName": "O",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 420,
      "number": 203,
      "symbolName": "OL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3555,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 421,
      "number": 204,
      "symbolName": "OL_EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3555,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u4E3B\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 422,
      "number": 205,
      "symbolName": "OMW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 423,
      "number": 206,
      "symbolName": "ONE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3561,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u6EDE\u540E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 424,
      "number": 207,
      "symbolName": "OOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3559,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 427,
      "number": 208,
      "symbolName": "OSOV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3560,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 428,
      "number": 209,
      "symbolName": "OSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3568,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 429,
      "number": 210,
      "symbolName": "OSTR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 430,
      "number": 211,
      "symbolName": "OT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 431,
      "number": 212,
      "symbolName": "OVE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3565,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8D85\u524D",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 432,
      "number": 213,
      "symbolName": "O_EL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 433,
      "number": 214,
      "symbolName": "O_SP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3566,
      "featureName": "\u5E38\u95ED\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 435,
      "number": 216,
      "symbolName": "W2RV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3575,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 436,
      "number": 217,
      "symbolName": "W2RV_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3575,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 437,
      "number": 218,
      "symbolName": "W2ARV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3576,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 438,
      "number": 219,
      "symbolName": "W2ARV_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3576,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 440,
      "number": 220,
      "symbolName": "W2AV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3584,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 442,
      "number": 222,
      "symbolName": "W2AV_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3584,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 443,
      "number": 223,
      "symbolName": "W2TA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3583,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 447,
      "number": 227,
      "symbolName": "W2_SWB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3580,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 448,
      "number": 228,
      "symbolName": "W2_SWB_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3580,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 449,
      "number": 229,
      "symbolName": "W2_SWL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3579,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 451,
      "number": 230,
      "symbolName": "W2_SWL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3579,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 452,
      "number": 231,
      "symbolName": "W2_SWR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3578,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 453,
      "number": 232,
      "symbolName": "W2_SWR_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3578,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 454,
      "number": 233,
      "symbolName": "W2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 455,
      "number": 234,
      "symbolName": "W2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 456,
      "number": 235,
      "symbolName": "W2_OU_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3585,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D\u548C\u6EDE\u540E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 457,
      "number": 236,
      "symbolName": "W2_NES_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3577,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u6EDE\u540E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 458,
      "number": 237,
      "symbolName": "W2_VES_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3581,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 459,
      "number": 238,
      "symbolName": "W3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 460,
      "number": 239,
      "symbolName": "W3ARV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3576,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6\u548C\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 461,
      "number": 240,
      "symbolName": "W3RV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3575,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u65AD\u5F00\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 462,
      "number": 241,
      "symbolName": "W3AV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3584,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u95ED\u5408\u5EF6\u65F6",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 463,
      "number": 242,
      "symbolName": "W3CO",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8F85\u52A9\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 464,
      "number": 243,
      "symbolName": "W3TA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3583,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8FC7\u70ED\u91CA\u653E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 466,
      "number": 245,
      "symbolName": "W3_SWB_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3580,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5DE6\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 467,
      "number": 246,
      "symbolName": "W3_SWL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3579,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u5DE6\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 468,
      "number": 247,
      "symbolName": "W3_SWR_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3578,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u77AC\u52A8,\u5411\u53F3\u95ED\u5408",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 469,
      "number": 248,
      "symbolName": "W3_NES_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3577,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u6EDE\u540E",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 470,
      "number": 249,
      "symbolName": "W3_VES_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3581,
      "featureName": "\u8F6C\u6362\u89E6\u70B9,\u8D85\u524D",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "\u89E6\u70B9\u6620\u50CF"
      ]
    },
    {
      "symbolId": 471,
      "number": 250,
      "symbolName": "F_AB_1P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3588,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 472,
      "number": 251,
      "symbolName": "RCK2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3589,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,RC\u7F51\u7EDC",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 473,
      "number": 252,
      "symbolName": "SCHB1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3590,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 474,
      "number": 253,
      "symbolName": "SCHB2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3593,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u7A33\u538B\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 475,
      "number": 254,
      "symbolName": "SCHB3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3591,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u538B\u654F\u7535\u963B",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 476,
      "number": 255,
      "symbolName": "SCHB4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3589,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,RC\u7F51\u7EDC",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 477,
      "number": 256,
      "symbolName": "SCHB7",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3590,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 478,
      "number": 257,
      "symbolName": "SCHB5",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3590,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 479,
      "number": 258,
      "symbolName": "SCHB6",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3590,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 480,
      "number": 259,
      "symbolName": "SCHB8",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3590,
      "featureName": "\u4FDD\u62A4\u7535\u8DEF,\u4E8C\u6781\u7BA1",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 481,
      "number": 260,
      "symbolName": "FLTR_DU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 484,
      "number": 261,
      "symbolName": "FTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 485,
      "number": 262,
      "symbolName": "FS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 486,
      "number": 263,
      "symbolName": "FS1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 487,
      "number": 264,
      "symbolName": "FTR_DU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 488,
      "number": 265,
      "symbolName": "F_SNH_1P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "featureName": "\u5355\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 489,
      "number": 266,
      "symbolName": "F2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3594,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 490,
      "number": 267,
      "symbolName": "F22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3594,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 491,
      "number": 268,
      "symbolName": "FLTR2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 492,
      "number": 269,
      "symbolName": "FLTR_DU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 493,
      "number": 270,
      "symbolName": "FS2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 494,
      "number": 271,
      "symbolName": "FTR2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 495,
      "number": 272,
      "symbolName": "FTR22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 496,
      "number": 273,
      "symbolName": "FTRNTS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 497,
      "number": 274,
      "symbolName": "F3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3598,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 498,
      "number": 275,
      "symbolName": "FLTR3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 499,
      "number": 276,
      "symbolName": "FLTR31",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 500,
      "number": 277,
      "symbolName": "FLTR_DU3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 501,
      "number": 278,
      "symbolName": "FLTR_DU31",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 502,
      "number": 279,
      "symbolName": "FS3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 503,
      "number": 280,
      "symbolName": "FTR3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 504,
      "number": 281,
      "symbolName": "FTR_DU3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 505,
      "number": 282,
      "symbolName": "F_SNH_2P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3597,
      "featureName": "\u4E24\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 506,
      "number": 283,
      "symbolName": "F_SNH_3P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 507,
      "number": 284,
      "symbolName": "FTR2NTS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3600,
      "featureName": "\u4E09\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 508,
      "number": 285,
      "symbolName": "FTR3NTS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3603,
      "featureName": "\u56DB\u6781\u7194\u65AD\u5668\u5F0F\u9694\u79BB\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 510,
      "number": 287,
      "symbolName": "FA1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3604,
      "featureName": "\u5355\u76F8\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 511,
      "number": 288,
      "symbolName": "FAH1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3604,
      "featureName": "\u5355\u76F8\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 512,
      "number": 289,
      "symbolName": "QL1_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3604,
      "featureName": "\u5355\u76F8\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 513,
      "number": 290,
      "symbolName": "QL1_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3604,
      "featureName": "\u5355\u76F8\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 514,
      "number": 291,
      "symbolName": "FA2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3605,
      "featureName": "\u4E24\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 515,
      "number": 292,
      "symbolName": "FA2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3605,
      "featureName": "\u4E24\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 516,
      "number": 293,
      "symbolName": "FAH2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3605,
      "featureName": "\u4E24\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 517,
      "number": 294,
      "symbolName": "FAH2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3605,
      "featureName": "\u4E24\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 520,
      "number": 297,
      "symbolName": "FA4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3612,
      "featureName": "\u56DB\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 521,
      "number": 298,
      "symbolName": "FAH4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3612,
      "featureName": "\u56DB\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 522,
      "number": 299,
      "symbolName": "FA3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3611,
      "featureName": "\u4E09\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 523,
      "number": 300,
      "symbolName": "FAH3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3611,
      "featureName": "\u4E09\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 524,
      "number": 301,
      "symbolName": "QL3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 525,
      "number": 302,
      "symbolName": "QL3M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 527,
      "number": 303,
      "symbolName": "QL3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 528,
      "number": 304,
      "symbolName": "M2AIR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 529,
      "number": 305,
      "symbolName": "M2AIRDC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 530,
      "number": 306,
      "symbolName": "M3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "featureName": "\u4E09\u76F8\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 531,
      "number": 307,
      "symbolName": "M3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "featureName": "\u4E09\u76F8\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 578,
      "number": 310,
      "symbolName": "QL3_7",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 633,
      "number": 311,
      "symbolName": "QL3_8",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "B"
      ]
    },
    {
      "symbolId": 634,
      "number": 312,
      "symbolName": "QL4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 635,
      "number": 313,
      "symbolName": "QLIM11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 636,
      "number": 314,
      "symbolName": "QLIM11_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 637,
      "number": 315,
      "symbolName": "QLIM12",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 638,
      "number": 316,
      "symbolName": "QLIM21",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 639,
      "number": 317,
      "symbolName": "QLIM22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 640,
      "number": 318,
      "symbolName": "QL4_1ML",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3615,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u56DB\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 641,
      "number": 319,
      "symbolName": "QL4_1OL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3615,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u56DB\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 642,
      "number": 320,
      "symbolName": "KAS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3606,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 643,
      "number": 321,
      "symbolName": "QL1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3606,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 644,
      "number": 322,
      "symbolName": "QL1_5",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3606,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u5355\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 645,
      "number": 323,
      "symbolName": "QL2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3607,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 646,
      "number": 324,
      "symbolName": "QL2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3607,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 647,
      "number": 325,
      "symbolName": "FT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3628,
      "featureName": "\u5355\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 648,
      "number": 326,
      "symbolName": "FT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3629,
      "featureName": "\u4E24\u6781\u8FC7\u70ED\u91CA\u653E\uFF08\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668\uFF09",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 649,
      "number": 327,
      "symbolName": "FT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3630,
      "featureName": "\u4E09\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 650,
      "number": 328,
      "symbolName": "FT4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3631,
      "featureName": "\u56DB\u6781\u8FC7\u70ED\u91CA\u653E(\u53CC\u91D1\u5C5E\u7247\u5F0F\u7EE7\u7535\u5668)",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 651,
      "number": 329,
      "symbolName": "FILS_02_01",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 652,
      "number": 330,
      "symbolName": "FI_2_01",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 653,
      "number": 331,
      "symbolName": "FI_2_02",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 654,
      "number": 332,
      "symbolName": "FI_2_03",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 655,
      "number": 333,
      "symbolName": "FI_2_04",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 656,
      "number": 334,
      "symbolName": "FI_4_01",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3635,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 657,
      "number": 335,
      "symbolName": "FI_4_02",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3635,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u56DB\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 658,
      "number": 336,
      "symbolName": "FI_4_04",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "featureName": "\u7535\u6D41\u578B\u6F0F\u7535\u65AD\u8DEF\u5668,\u4E24\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 659,
      "number": 337,
      "symbolName": "KUB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3636,
      "featureName": "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 660,
      "number": 338,
      "symbolName": "KUN",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3637,
      "featureName": "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 661,
      "number": 339,
      "symbolName": "KUB1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3636,
      "featureName": "\u8FC7\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 662,
      "number": 340,
      "symbolName": "KUN1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3637,
      "featureName": "\u6B20\u538B\u8131\u6263,2 \u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 663,
      "number": 341,
      "symbolName": "QL1_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 664,
      "number": 342,
      "symbolName": "QLS1_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 665,
      "number": 343,
      "symbolName": "QLT1_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 666,
      "number": 344,
      "symbolName": "Q_1L",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 667,
      "number": 345,
      "symbolName": "Q_1LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 668,
      "number": 346,
      "symbolName": "Q_1LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 669,
      "number": 347,
      "symbolName": "Q_1L_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3638,
      "featureName": "\u5355\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 670,
      "number": 348,
      "symbolName": "QLS2_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 671,
      "number": 349,
      "symbolName": "QLS2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 672,
      "number": 350,
      "symbolName": "QLS2_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 673,
      "number": 351,
      "symbolName": "QLS2_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 674,
      "number": 352,
      "symbolName": "QLT2_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 675,
      "number": 353,
      "symbolName": "QLT2_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 676,
      "number": 354,
      "symbolName": "QLT2_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 677,
      "number": 355,
      "symbolName": "QLT2_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 678,
      "number": 356,
      "symbolName": "Q_2L",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 679,
      "number": 357,
      "symbolName": "Q_2LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 680,
      "number": 358,
      "symbolName": "Q_2LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 681,
      "number": 359,
      "symbolName": "Q_2LSIG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 682,
      "number": 360,
      "symbolName": "Q_2LSIG_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 683,
      "number": 361,
      "symbolName": "Q_2LSIG_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3639,
      "featureName": "\u4E24\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 684,
      "number": 362,
      "symbolName": "QL3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 685,
      "number": 363,
      "symbolName": "QL3_3ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 686,
      "number": 364,
      "symbolName": "QL3_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 687,
      "number": 365,
      "symbolName": "QLS3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 688,
      "number": 366,
      "symbolName": "QLT3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 689,
      "number": 367,
      "symbolName": "QLTR3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 690,
      "number": 368,
      "symbolName": "QL_3L",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 691,
      "number": 369,
      "symbolName": "QL_3LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 692,
      "number": 370,
      "symbolName": "QL_3LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 694,
      "number": 371,
      "symbolName": "QL_3L_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 695,
      "number": 372,
      "symbolName": "QSF3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 696,
      "number": 373,
      "symbolName": "Q_3L",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 697,
      "number": 374,
      "symbolName": "Q_3LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 698,
      "number": 375,
      "symbolName": "Q_3LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 699,
      "number": 376,
      "symbolName": "Q_3LSI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 700,
      "number": 377,
      "symbolName": "Q_3LSIG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 701,
      "number": 378,
      "symbolName": "Q_3LSIG_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 702,
      "number": 379,
      "symbolName": "Q_3LSI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 703,
      "number": 380,
      "symbolName": "Q_3L_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3640,
      "featureName": "\u4E09\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 704,
      "number": 381,
      "symbolName": "QL4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 705,
      "number": 382,
      "symbolName": "QL4_3ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 708,
      "number": 383,
      "symbolName": "QL4_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 709,
      "number": 384,
      "symbolName": "QL4_5",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 710,
      "number": 385,
      "symbolName": "QLS4_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 711,
      "number": 386,
      "symbolName": "QLS4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 712,
      "number": 387,
      "symbolName": "QLS4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 713,
      "number": 388,
      "symbolName": "QL_4LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 714,
      "number": 389,
      "symbolName": "QL_4LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 715,
      "number": 390,
      "symbolName": "QL_4L_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 716,
      "number": 391,
      "symbolName": "QSF4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 717,
      "number": 392,
      "symbolName": "Q_4L",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 718,
      "number": 393,
      "symbolName": "Q_4LI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 719,
      "number": 394,
      "symbolName": "Q_4LI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 720,
      "number": 395,
      "symbolName": "Q_4LSI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 721,
      "number": 396,
      "symbolName": "Q_4LSIG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 722,
      "number": 397,
      "symbolName": "Q_4LSIG_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 723,
      "number": 398,
      "symbolName": "Q_4LSI_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 724,
      "number": 399,
      "symbolName": "Q_4L_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3641,
      "featureName": "\u56DB\u6781\u5B89\u5168\u5F00\u5173",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 725,
      "number": 400,
      "symbolName": "USP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3642,
      "featureName": "\u907F\u96F7\u5668\uFF0C\u5355\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 726,
      "number": 401,
      "symbolName": "USP_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3645,
      "featureName": "\u907F\u96F7\u5668\uFF0C\u4E8C\u6781\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 727,
      "number": 402,
      "symbolName": "USP_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3649,
      "featureName": "\u907F\u96F7\u5668\uFF0C\u4E09\u6781\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 728,
      "number": 403,
      "symbolName": "USP_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3650,
      "featureName": "\u907F\u96F7\u5668\uFF0C\u56DB\u6781\uFF0C8\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 729,
      "number": 404,
      "symbolName": "BSD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 730,
      "number": 405,
      "symbolName": "BSK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 731,
      "number": 406,
      "symbolName": "BSP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 732,
      "number": 407,
      "symbolName": "BSSW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 733,
      "number": 408,
      "symbolName": "BST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 734,
      "number": 409,
      "symbolName": "BSTA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 735,
      "number": 410,
      "symbolName": "BST_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 736,
      "number": 411,
      "symbolName": "QLS1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 737,
      "number": 412,
      "symbolName": "QLTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 738,
      "number": 413,
      "symbolName": "QTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 739,
      "number": 414,
      "symbolName": "SOTS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 740,
      "number": 415,
      "symbolName": "SREED",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 741,
      "number": 416,
      "symbolName": "SS3P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 742,
      "number": 417,
      "symbolName": "SS4P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 743,
      "number": 418,
      "symbolName": "SSA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 745,
      "number": 419,
      "symbolName": "SSAR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 746,
      "number": 420,
      "symbolName": "SSBE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 747,
      "number": 421,
      "symbolName": "SSD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 749,
      "number": 422,
      "symbolName": "SSDR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 750,
      "number": 423,
      "symbolName": "SSF",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 751,
      "number": 424,
      "symbolName": "SSMNO",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 752,
      "number": 425,
      "symbolName": "SSNE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 753,
      "number": 426,
      "symbolName": "SSNEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 754,
      "number": 427,
      "symbolName": "SSNOT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 755,
      "number": 428,
      "symbolName": "SSNOT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 756,
      "number": 429,
      "symbolName": "SSNOT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 757,
      "number": 430,
      "symbolName": "SSNOT4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 758,
      "number": 431,
      "symbolName": "SSR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 759,
      "number": 432,
      "symbolName": "SSROL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 760,
      "number": 433,
      "symbolName": "SSRR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 761,
      "number": 434,
      "symbolName": "SSRW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 762,
      "number": 435,
      "symbolName": "SSS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 763,
      "number": 436,
      "symbolName": "SSSPEED",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 764,
      "number": 437,
      "symbolName": "SSSR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 765,
      "number": 438,
      "symbolName": "SSSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 766,
      "number": 439,
      "symbolName": "SSTO",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 767,
      "number": 440,
      "symbolName": "SSXP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 768,
      "number": 441,
      "symbolName": "SSZ",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 769,
      "number": 442,
      "symbolName": "SSZ2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 770,
      "number": 443,
      "symbolName": "STRS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3619,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 771,
      "number": 444,
      "symbolName": "BOD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 772,
      "number": 445,
      "symbolName": "BOK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 773,
      "number": 446,
      "symbolName": "BOP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 774,
      "number": 447,
      "symbolName": "BOSW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 775,
      "number": 448,
      "symbolName": "BOT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 776,
      "number": 449,
      "symbolName": "BOTA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 777,
      "number": 450,
      "symbolName": "BOT_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 778,
      "number": 451,
      "symbolName": "SCORD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 779,
      "number": 452,
      "symbolName": "SO3P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 780,
      "number": 453,
      "symbolName": "SO4P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 781,
      "number": 454,
      "symbolName": "SOA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 782,
      "number": 455,
      "symbolName": "SOAR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 783,
      "number": 456,
      "symbolName": "SOBE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 784,
      "number": 457,
      "symbolName": "SOD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 785,
      "number": 458,
      "symbolName": "SODR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 786,
      "number": 459,
      "symbolName": "SOF",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 787,
      "number": 460,
      "symbolName": "SONE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 788,
      "number": 461,
      "symbolName": "SONEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 789,
      "number": 462,
      "symbolName": "SONOT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 790,
      "number": 463,
      "symbolName": "SONOT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 791,
      "number": 464,
      "symbolName": "SONOT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 792,
      "number": 465,
      "symbolName": "SONOT4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 793,
      "number": 466,
      "symbolName": "SOR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 794,
      "number": 467,
      "symbolName": "SOROL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 795,
      "number": 468,
      "symbolName": "SORR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 796,
      "number": 469,
      "symbolName": "SORW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 797,
      "number": 470,
      "symbolName": "SOS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 798,
      "number": 471,
      "symbolName": "SOSPEED",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 799,
      "number": 472,
      "symbolName": "SOSR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 800,
      "number": 473,
      "symbolName": "SOXP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 801,
      "number": 474,
      "symbolName": "SOZ",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3657,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 802,
      "number": 475,
      "symbolName": "SOZ2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3654,
      "featureName": "\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 803,
      "number": 476,
      "symbolName": "BW3D",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 804,
      "number": 477,
      "symbolName": "BW3P",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 805,
      "number": 478,
      "symbolName": "BW3SW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 806,
      "number": 479,
      "symbolName": "BWD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 807,
      "number": 480,
      "symbolName": "BWK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 808,
      "number": 481,
      "symbolName": "BWP_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 809,
      "number": 482,
      "symbolName": "BWSW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 810,
      "number": 483,
      "symbolName": "BWT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 812,
      "number": 484,
      "symbolName": "SW2A",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 813,
      "number": 485,
      "symbolName": "SW2AR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 814,
      "number": 486,
      "symbolName": "SW2AR_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 815,
      "number": 487,
      "symbolName": "SW2A_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 816,
      "number": 488,
      "symbolName": "SW2BE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 817,
      "number": 489,
      "symbolName": "SW2BE_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 818,
      "number": 490,
      "symbolName": "SW2D",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 819,
      "number": 491,
      "symbolName": "SW2DR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 820,
      "number": 492,
      "symbolName": "SW2DR_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 821,
      "number": 493,
      "symbolName": "SW2D_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 822,
      "number": 494,
      "symbolName": "SW2F",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 823,
      "number": 495,
      "symbolName": "SW2F_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 824,
      "number": 496,
      "symbolName": "SW2G_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 825,
      "number": 497,
      "symbolName": "SW2HB_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 826,
      "number": 498,
      "symbolName": "SW2NE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 827,
      "number": 499,
      "symbolName": "SW2NEFe_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 829,
      "number": 500,
      "symbolName": "SW2NEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 830,
      "number": 501,
      "symbolName": "SW2NEM_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 831,
      "number": 502,
      "symbolName": "SW2NE_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 832,
      "number": 503,
      "symbolName": "SW2NOT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 833,
      "number": 504,
      "symbolName": "SW2NOT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 834,
      "number": 505,
      "symbolName": "SW2NOT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 835,
      "number": 506,
      "symbolName": "SW2NOT4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 837,
      "number": 507,
      "symbolName": "SW2N_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 838,
      "number": 508,
      "symbolName": "SW2PI_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 839,
      "number": 509,
      "symbolName": "SW2R",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 840,
      "number": 510,
      "symbolName": "SW2ROL_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 841,
      "number": 511,
      "symbolName": "SW2RR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 842,
      "number": 512,
      "symbolName": "SW2RR_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 843,
      "number": 513,
      "symbolName": "SW2RW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 844,
      "number": 514,
      "symbolName": "SW2R_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 845,
      "number": 515,
      "symbolName": "SW2S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 846,
      "number": 516,
      "symbolName": "SW2SPEED_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 847,
      "number": 517,
      "symbolName": "SW2SR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 848,
      "number": 518,
      "symbolName": "SW2SR_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 849,
      "number": 519,
      "symbolName": "SW2S_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 850,
      "number": 520,
      "symbolName": "SW2UHR_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 851,
      "number": 521,
      "symbolName": "SW2XP_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 852,
      "number": 522,
      "symbolName": "SW2Z",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 853,
      "number": 523,
      "symbolName": "SW2Z_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 854,
      "number": 524,
      "symbolName": "SW3A",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 855,
      "number": 525,
      "symbolName": "SW3AR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 856,
      "number": 526,
      "symbolName": "SW3BE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 857,
      "number": 527,
      "symbolName": "SW3D",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 858,
      "number": 528,
      "symbolName": "SW3DR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 859,
      "number": 529,
      "symbolName": "SW3F",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 860,
      "number": 530,
      "symbolName": "SW3NE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 861,
      "number": 531,
      "symbolName": "SW3NEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 862,
      "number": 532,
      "symbolName": "SW3NOT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 863,
      "number": 533,
      "symbolName": "SW3NOT2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 864,
      "number": 534,
      "symbolName": "SW3NOT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 865,
      "number": 535,
      "symbolName": "SW3NOT4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 866,
      "number": 536,
      "symbolName": "SW3R",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 867,
      "number": 537,
      "symbolName": "SW3RCO",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 868,
      "number": 538,
      "symbolName": "SW3RR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 869,
      "number": 539,
      "symbolName": "SW3RW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 870,
      "number": 540,
      "symbolName": "SW3S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 871,
      "number": 541,
      "symbolName": "SW3SR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 872,
      "number": 542,
      "symbolName": "SW3Z",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3660,
      "featureName": "\u6309\u94AE\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 874,
      "number": 543,
      "symbolName": "SWSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3658,
      "featureName": "\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 875,
      "number": 544,
      "symbolName": "Q2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3662,
      "featureName": "\u5F00\u5173\uFF0C\u4E24\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 876,
      "number": 545,
      "symbolName": "Q22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3662,
      "featureName": "\u5F00\u5173\uFF0C\u4E24\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 877,
      "number": 546,
      "symbolName": "Q1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 878,
      "number": 547,
      "symbolName": "Q3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 879,
      "number": 548,
      "symbolName": "Q3_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 880,
      "number": 549,
      "symbolName": "QL3_6",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 881,
      "number": 550,
      "symbolName": "QL3_7ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 882,
      "number": 551,
      "symbolName": "QLTR3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 883,
      "number": 552,
      "symbolName": "QTR3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 884,
      "number": 553,
      "symbolName": "QTR3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 885,
      "number": 554,
      "symbolName": "Q4_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "featureName": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 886,
      "number": 555,
      "symbolName": "Q4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "featureName": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 887,
      "number": 556,
      "symbolName": "QL4_6",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "featureName": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 888,
      "number": 557,
      "symbolName": "QL4_7ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "featureName": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 889,
      "number": 558,
      "symbolName": "QLTR4_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3665,
      "featureName": "\u5F00\u5173\uFF0C\u56DB\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 890,
      "number": 559,
      "symbolName": "QTR4_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 2986,
      "featureName": "\u5F00\u5173\uFF0C\u4E09\u6781\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 892,
      "number": 560,
      "symbolName": "SLS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3671,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 893,
      "number": 561,
      "symbolName": "SLS_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3671,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 894,
      "number": 562,
      "symbolName": "SLSAC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3672,
      "featureName": "\u5149\u6805\uFF0C\u53D1\u5C04\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 895,
      "number": 563,
      "symbolName": "SLSAC_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3672,
      "featureName": "\u5149\u6805\uFF0C\u53D1\u5C04\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 896,
      "number": 564,
      "symbolName": "SLSDC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3672,
      "featureName": "\u5149\u6805\uFF0C\u53D1\u5C04\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 897,
      "number": 565,
      "symbolName": "SLSDC_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3672,
      "featureName": "\u5149\u6805\uFF0C\u53D1\u5C04\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 898,
      "number": 566,
      "symbolName": "SLEDC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3673,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 900,
      "number": 567,
      "symbolName": "SLEDC_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3673,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 901,
      "number": 568,
      "symbolName": "SOLRX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3675,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 903,
      "number": 570,
      "symbolName": "SSLR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3673,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 904,
      "number": 571,
      "symbolName": "SSLRX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3673,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 906,
      "number": 572,
      "symbolName": "SOLR_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3675,
      "featureName": "\u5149\u6805\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 907,
      "number": 573,
      "symbolName": "SSNS1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3677,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 908,
      "number": 574,
      "symbolName": "SSNS1_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3677,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 909,
      "number": 575,
      "symbolName": "SONS1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3678,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u63A5\u89E6\u64CD\u4F5C",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 910,
      "number": 576,
      "symbolName": "SONS1_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3678,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u63A5\u89E6\u64CD\u4F5C",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 911,
      "number": 577,
      "symbolName": "SONS2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3680,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 912,
      "number": 578,
      "symbolName": "SONS2X",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3680,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 913,
      "number": 579,
      "symbolName": "SOUS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3680,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 914,
      "number": 580,
      "symbolName": "SOUS_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3680,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 915,
      "number": 581,
      "symbolName": "SSNS2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3679,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 916,
      "number": 582,
      "symbolName": "SSNS2X",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3679,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 917,
      "number": 583,
      "symbolName": "SSUS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3679,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 918,
      "number": 584,
      "symbolName": "SSUS_ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3679,
      "featureName": "\u63A5\u8FD1\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 920,
      "number": 585,
      "symbolName": "SODS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3687,
      "featureName": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 921,
      "number": 586,
      "symbolName": "SODSX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3687,
      "featureName": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u95ED\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 922,
      "number": 587,
      "symbolName": "SSDS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3688,
      "featureName": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 925,
      "number": 588,
      "symbolName": "SSDSX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3688,
      "featureName": "\u6570\u5B57\u4F20\u611F\u5668\uFF0C\u5E38\u5F00\u89E6\u70B9\uFF0C\u5E26\u7535\u6E90",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 929,
      "number": 589,
      "symbolName": "BT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3711,
      "featureName": "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 930,
      "number": 590,
      "symbolName": "RNTC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3711,
      "featureName": "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 931,
      "number": 591,
      "symbolName": "RPTC",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3711,
      "featureName": "\u6A21\u62DF\u4F20\u611F\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 933,
      "number": 592,
      "symbolName": "SSEND",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3720,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 934,
      "number": 593,
      "symbolName": "SSG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3720,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 935,
      "number": 594,
      "symbolName": "SSM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3720,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 936,
      "number": 595,
      "symbolName": "SSN",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3720,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 937,
      "number": 596,
      "symbolName": "SOEND",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3721,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 938,
      "number": 597,
      "symbolName": "SOG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3721,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 939,
      "number": 598,
      "symbolName": "SOM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3721,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 940,
      "number": 599,
      "symbolName": "SON",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3721,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u5E38\u95ED\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 941,
      "number": 600,
      "symbolName": "SW2END_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 942,
      "number": 601,
      "symbolName": "SW2G",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 943,
      "number": 602,
      "symbolName": "SW2M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 944,
      "number": 603,
      "symbolName": "SW2N",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 945,
      "number": 604,
      "symbolName": "SW3G",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 946,
      "number": 605,
      "symbolName": "SW3M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 947,
      "number": 606,
      "symbolName": "SW3N",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3722,
      "featureName": "\u9650\u4F4D\u5F00\u5173\uFF0C\u8F6C\u6362\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 948,
      "number": 607,
      "symbolName": "H",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 949,
      "number": 608,
      "symbolName": "HB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 950,
      "number": 609,
      "symbolName": "HG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 951,
      "number": 610,
      "symbolName": "HLED",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 952,
      "number": 611,
      "symbolName": "HRL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 953,
      "number": 612,
      "symbolName": "HT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 954,
      "number": 613,
      "symbolName": "HT1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3667,
      "featureName": "\u706F\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 955,
      "number": 614,
      "symbolName": "H4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3669,
      "featureName": "\u706F\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 956,
      "number": 615,
      "symbolName": "HLSMK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 958,
      "number": 617,
      "symbolName": "HLSP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 959,
      "number": 618,
      "symbolName": "HMIK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 962,
      "number": 619,
      "symbolName": "HP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 963,
      "number": 620,
      "symbolName": "HSI",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 964,
      "number": 621,
      "symbolName": "HSU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 965,
      "number": 622,
      "symbolName": "HU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 966,
      "number": 623,
      "symbolName": "HW",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 967,
      "number": 624,
      "symbolName": "HWSS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3726,
      "featureName": "\u4FE1\u53F7\u8BBE\u5907\uFF0C\u53D1\u58F0\uFF0C\u5355\u4E2A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 968,
      "number": 625,
      "symbolName": "HUH",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 969,
      "number": 626,
      "symbolName": "PA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 970,
      "number": 627,
      "symbolName": "PV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 971,
      "number": 628,
      "symbolName": "PVAR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 972,
      "number": 629,
      "symbolName": "PZAMP75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 973,
      "number": 630,
      "symbolName": "PZBSTD75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 974,
      "number": 631,
      "symbolName": "PZIMP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 975,
      "number": 632,
      "symbolName": "PZMAX75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 977,
      "number": 633,
      "symbolName": "PZVAR75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 979,
      "number": 635,
      "symbolName": "PZVARH75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 980,
      "number": 636,
      "symbolName": "PZWATT75",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 981,
      "number": 637,
      "symbolName": "PZO",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 982,
      "number": 638,
      "symbolName": "PZS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3730,
      "featureName": "\u6307\u793A\u4EEA\u8868\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 983,
      "number": 639,
      "symbolName": "TS11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3734,
      "featureName": "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 984,
      "number": 640,
      "symbolName": "TS11SP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3734,
      "featureName": "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 985,
      "number": 641,
      "symbolName": "TS12",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3734,
      "featureName": "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 986,
      "number": 642,
      "symbolName": "TV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3734,
      "featureName": "\u53D8\u538B\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 987,
      "number": 643,
      "symbolName": "T11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3736,
      "featureName": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 988,
      "number": 644,
      "symbolName": "TS11M1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3737,
      "featureName": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 989,
      "number": 645,
      "symbolName": "SPT3ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 990,
      "number": 646,
      "symbolName": "TS3DRDR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 991,
      "number": 647,
      "symbolName": "TS3DRST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 992,
      "number": 648,
      "symbolName": "TS3DRSTSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 993,
      "number": 649,
      "symbolName": "TS3STDR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 994,
      "number": 650,
      "symbolName": "TS3STST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 995,
      "number": 651,
      "symbolName": "TS3STSTSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3735,
      "featureName": "\u53D8\u538B\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 996,
      "number": 652,
      "symbolName": "SPTS3ST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 997,
      "number": 653,
      "symbolName": "T3DRDR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 998,
      "number": 654,
      "symbolName": "T3DRSTSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 999,
      "number": 655,
      "symbolName": "T3DRST_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1e3,
      "number": 656,
      "symbolName": "T3STDR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1001,
      "number": 657,
      "symbolName": "T3STST",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1002,
      "number": 658,
      "symbolName": "T3STSTSV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1003,
      "number": 659,
      "symbolName": "M2G",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1004,
      "number": 660,
      "symbolName": "M2GN",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1005,
      "number": 661,
      "symbolName": "M2GR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1006,
      "number": 662,
      "symbolName": "M2G_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1007,
      "number": 663,
      "symbolName": "M2G_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1008,
      "number": 664,
      "symbolName": "M2G_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1009,
      "number": 665,
      "symbolName": "M2G_VE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3751,
      "featureName": "\u76F4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1010,
      "number": 666,
      "symbolName": "M2W_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3616,
      "featureName": "\u5355\u7EBF\u5708\u7535\u673A\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1011,
      "number": 667,
      "symbolName": "M2W_VE_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3747,
      "featureName": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26\u5916\u58F3\u4FDD\u62A4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1012,
      "number": 668,
      "symbolName": "M2W",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3741,
      "featureName": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1013,
      "number": 669,
      "symbolName": "M2W_VE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3741,
      "featureName": "\u4EA4\u6D41\u7535\u673A\uFF0C\u5E26PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1014,
      "number": 670,
      "symbolName": "M3_STELL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "featureName": "\u4E09\u76F8\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1015,
      "number": 671,
      "symbolName": "M3_VE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "featureName": "\u4E09\u76F8\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1016,
      "number": 672,
      "symbolName": "MSTELL_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3746,
      "featureName": "\u4EA4\u6D41\u7535\u673A\uFF0C\u53CC\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1017,
      "number": 673,
      "symbolName": "M_STEPP_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3754,
      "featureName": "\u6B65\u8FDB\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1018,
      "number": 674,
      "symbolName": "M_STEPP_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3754,
      "featureName": "\u6B65\u8FDB\u7535\u673A",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1019,
      "number": 675,
      "symbolName": "ANT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3760,
      "featureName": "\u5929\u7EBF",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1022,
      "number": 677,
      "symbolName": "ERDE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3772,
      "featureName": "PE \u8BBE\u5907\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1023,
      "number": 678,
      "symbolName": "ERDE1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3772,
      "featureName": "PE \u8BBE\u5907\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1024,
      "number": 679,
      "symbolName": "ERDE2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3772,
      "featureName": "PE \u8BBE\u5907\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1025,
      "number": 680,
      "symbolName": "FRTR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1026,
      "number": 681,
      "symbolName": "L1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1027,
      "number": 682,
      "symbolName": "LM1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1028,
      "number": 683,
      "symbolName": "LM2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1030,
      "number": 685,
      "symbolName": "L1_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1056,
      "number": 686,
      "symbolName": "XU2S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3885,
      "featureName": "\u63D2\u5934\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1058,
      "number": 687,
      "symbolName": "XUS",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3888,
      "featureName": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1059,
      "number": 688,
      "symbolName": "XU4S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3891,
      "featureName": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1060,
      "number": 689,
      "symbolName": "XU5S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3892,
      "featureName": "\u63D2\u5934\uFF0C\u5E26PE\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1061,
      "number": 690,
      "symbolName": "XU2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3898,
      "featureName": "\u63D2\u5EA7\uFF0C\u65E0PE\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1067,
      "number": 691,
      "symbolName": "XU",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3901,
      "featureName": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1068,
      "number": 692,
      "symbolName": "XU4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3904,
      "featureName": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1069,
      "number": 693,
      "symbolName": "XU_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3901,
      "featureName": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1071,
      "number": 694,
      "symbolName": "XU5",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3904,
      "featureName": "\u63D2\u5EA7\uFF0C\u5E26PE\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1079,
      "number": 700,
      "symbolName": "SSA-Copy",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3653,
      "featureName": "\u6309\u94AE\uFF0C\u5E38\u5F00\u89E6\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1085,
      "number": 701,
      "symbolName": "PLC_CBOX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1087,
      "number": 703,
      "symbolName": "PLC_CBOX_PLUG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1088,
      "number": 704,
      "symbolName": "PLC_CBOX_PLUG_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1089,
      "number": 705,
      "symbolName": "PLC_CBOX_PLUG_FEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1090,
      "number": 706,
      "symbolName": "PLC_CBOX_PLUG_M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1091,
      "number": 707,
      "symbolName": "PLC_CBOX_LEFT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E"
      ]
    },
    {
      "symbolId": 1093,
      "number": 708,
      "symbolName": "PLC_CBOX_LEFT_PLUG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1094,
      "number": 709,
      "symbolName": "PLC_CBOX_LEFT_PLUG_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1095,
      "number": 710,
      "symbolName": "PLC_CBOX_LEFT_PLUG_FEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1096,
      "number": 711,
      "symbolName": "PLC_CBOX_LEFT_PLUG_M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1097,
      "number": 712,
      "symbolName": "PLC_S_CBOX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1098,
      "number": 713,
      "symbolName": "PLC_S_CBOX_PLUG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1099,
      "number": 714,
      "symbolName": "PLC_S_CBOX_PLUG_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1100,
      "number": 715,
      "symbolName": "PLC_S_CBOX_PLUG_FEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1101,
      "number": 716,
      "symbolName": "PLC_S_CBOX_PLUG_M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1102,
      "number": 717,
      "symbolName": "PLC_S_CBOX_LEFT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1103,
      "number": 718,
      "symbolName": "PLC_S_CBOX_LEFT_PLUG",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1104,
      "number": 719,
      "symbolName": "PLC_S_CBOX_LEFT_PLUG_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1105,
      "number": 720,
      "symbolName": "PLC_S_CBOX_LEFT_PLUG_FEM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1106,
      "number": 721,
      "symbolName": "PLC_S_CBOX_LEFT_PLUG_M",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1114,
      "number": 722,
      "symbolName": "EH2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4120,
      "featureName": "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1115,
      "number": 723,
      "symbolName": "EH3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4120,
      "featureName": "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1116,
      "number": 724,
      "symbolName": "EHX2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4120,
      "featureName": "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1117,
      "number": 725,
      "symbolName": "EHX1_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4120,
      "featureName": "\u706F\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1118,
      "number": 726,
      "symbolName": "RE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4127,
      "featureName": "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1119,
      "number": 727,
      "symbolName": "RE_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4127,
      "featureName": "\u52A0\u70ED\u5668\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1181,
      "number": 728,
      "symbolName": "QL3_7",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1182,
      "number": 729,
      "symbolName": "QL3_8",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3614,
      "featureName": "\u7535\u673A\u4FDD\u62A4\u5F00\u5173,\u4E09\u6781",
      "variants": [
        "A",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H",
        "B"
      ]
    },
    {
      "symbolId": 1194,
      "number": 730,
      "symbolName": "G22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4135,
      "featureName": "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1208,
      "number": 731,
      "symbolName": "G23",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4138,
      "featureName": "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1209,
      "number": 732,
      "symbolName": "G32",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4138,
      "featureName": "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1220,
      "number": 733,
      "symbolName": "G33",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4140,
      "featureName": "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1221,
      "number": 734,
      "symbolName": "GBOX22",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4135,
      "featureName": "\u6574\u6D41\u5668\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1222,
      "number": 735,
      "symbolName": "GBOX23",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4138,
      "featureName": "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1223,
      "number": 736,
      "symbolName": "GBOX32",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4138,
      "featureName": "\u6574\u6D41\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1224,
      "number": 737,
      "symbolName": "GBOX33",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4140,
      "featureName": "\u6574\u6D41\u5668\uFF0C6\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1233,
      "number": 739,
      "symbolName": "TS11M11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3739,
      "featureName": "\u53D8\u538B\u5668\uFF0C7\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1250,
      "number": 740,
      "symbolName": "R",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1251,
      "number": 741,
      "symbolName": "RA",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1252,
      "number": 742,
      "symbolName": "RCK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1253,
      "number": 743,
      "symbolName": "RCP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1254,
      "number": 744,
      "symbolName": "RF",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1255,
      "number": 745,
      "symbolName": "RP1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1256,
      "number": 746,
      "symbolName": "RP3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1257,
      "number": 747,
      "symbolName": "RST1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1258,
      "number": 748,
      "symbolName": "RST2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1259,
      "number": 749,
      "symbolName": "RV",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4063,
      "featureName": "\u7535\u963B\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1260,
      "number": 750,
      "symbolName": "RP2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4062,
      "featureName": "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1261,
      "number": 751,
      "symbolName": "RP4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4062,
      "featureName": "\u7535\u963B\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1262,
      "number": 752,
      "symbolName": "RM",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4142,
      "featureName": "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1263,
      "number": 753,
      "symbolName": "RM1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4142,
      "featureName": "\u7535\u963B\uFF0C4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1386,
      "number": 754,
      "symbolName": "BAT",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3989,
      "featureName": "\u7535\u538B\u6E90\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1387,
      "number": 755,
      "symbolName": "G2GNR",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3987,
      "featureName": "\u53D1\u7535\u673A\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 2073,
      "number": 758,
      "symbolName": "Y1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4099,
      "featureName": "\u9600\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 2191,
      "number": 759,
      "symbolName": "TV1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3736,
      "featureName": "\u53D8\u538B\u5668\uFF0C5\u4E2A\u8FDE\u63A5\u70B9 \u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 4203,
      "number": 760,
      "symbolName": "A3FILTER",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3994,
      "featureName": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 4209,
      "number": 761,
      "symbolName": "LSW1C",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3994,
      "featureName": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20490,
      "number": 762,
      "symbolName": "C",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20491,
      "number": 763,
      "symbolName": "C4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20492,
      "number": 764,
      "symbolName": "C5",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20493,
      "number": 765,
      "symbolName": "C6",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20495,
      "number": 766,
      "symbolName": "C3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20496,
      "number": 767,
      "symbolName": "CU_MSP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4061,
      "featureName": "\u7535\u5BB9\u5668\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20497,
      "number": 768,
      "symbolName": "LSW1B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3994,
      "featureName": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 20498,
      "number": 769,
      "symbolName": "LSW1A",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3994,
      "featureName": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 92584,
      "number": 771,
      "symbolName": "V",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4035,
      "featureName": "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 92585,
      "number": 772,
      "symbolName": "VZ",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4035,
      "featureName": "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 92586,
      "number": 773,
      "symbolName": "VTHY3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4036,
      "featureName": "\u534A\u5BFC\u4F53\uFF0C3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 92587,
      "number": 774,
      "symbolName": "PHD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4035,
      "featureName": "\u534A\u5BFC\u4F53\uFF0C2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 106863,
      "number": 776,
      "symbolName": "M2M_2STB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 119466,
      "number": 777,
      "symbolName": "ASTD_100",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4173,
      "featureName": "\u56FE\u5F62",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 120923,
      "number": 778,
      "symbolName": "AFILTER",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3994,
      "featureName": "\u53D8\u9891\u5668\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 164780,
      "number": 779,
      "symbolName": "FAH4-Copy",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3612,
      "featureName": "\u56DB\u6781\u65AD\u8DEF\u5668",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 223277,
      "number": 780,
      "symbolName": "X13_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3858,
      "featureName": "\u7AEF\u5B50\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 223279,
      "number": 781,
      "symbolName": "X19_B",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3858,
      "featureName": "\u7AEF\u5B50\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 246193,
      "number": 782,
      "symbolName": "LMV1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3774,
      "featureName": "\u7535\u611F\uFF0C\u5355\u76F8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251920,
      "number": 783,
      "symbolName": "M2S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251921,
      "number": 784,
      "symbolName": "M2W_2T",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251922,
      "number": 785,
      "symbolName": "M2YD",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251923,
      "number": 786,
      "symbolName": "M2YD_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251924,
      "number": 787,
      "symbolName": "M3S",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251925,
      "number": 788,
      "symbolName": "M3_1STB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251926,
      "number": 789,
      "symbolName": "M3_1T",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251927,
      "number": 790,
      "symbolName": "M6",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251928,
      "number": 791,
      "symbolName": "M6SCHL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251929,
      "number": 792,
      "symbolName": "M6SCHL_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251930,
      "number": 793,
      "symbolName": "M6_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251938,
      "number": 794,
      "symbolName": "M6_1STB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251941,
      "number": 795,
      "symbolName": "M6_1T",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251942,
      "number": 796,
      "symbolName": "M9SCHL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251943,
      "number": 797,
      "symbolName": "M9SCHL_T",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 251944,
      "number": 798,
      "symbolName": "M9_2STB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4447,
      "featureName": "\u7535\u673A\uFF0C\u5E26PE\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298841,
      "number": 799,
      "symbolName": "Y11",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4099,
      "featureName": "\u9600\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298842,
      "number": 800,
      "symbolName": "Y11X",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4099,
      "featureName": "\u9600\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298843,
      "number": 801,
      "symbolName": "YX",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4099,
      "featureName": "\u9600\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298844,
      "number": 802,
      "symbolName": "Y1PE",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4096,
      "featureName": "\u9600\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u6709PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298845,
      "number": 803,
      "symbolName": "Y2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298846,
      "number": 804,
      "symbolName": "Y2X",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298847,
      "number": 805,
      "symbolName": "Y_2Y_1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298848,
      "number": 806,
      "symbolName": "Y_2Y_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298849,
      "number": 807,
      "symbolName": "Y_2Y_3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298850,
      "number": 808,
      "symbolName": "Y_2Y_4",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4100,
      "featureName": "\u9600\uFF0C\u53EF\u53D8",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298851,
      "number": 809,
      "symbolName": "YB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4094,
      "featureName": "\u95F8\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298852,
      "number": 810,
      "symbolName": "YB3_2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4092,
      "featureName": "\u95F8\uFF0C3\u4E2A\u8FDE\u63A5\u70B9\uFF0C\u65E0PE",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 298853,
      "number": 811,
      "symbolName": "YK",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 4089,
      "featureName": "\u8026\u5408\u5668\uFF0C\u5355\u5411",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 137,
      "number": 1,
      "symbolName": "PCP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3382,
      "featureName": "\u7535\u4F4D\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1543,
      "number": 1,
      "symbolName": "SLST",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4153,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 138,
      "number": 2,
      "symbolName": "BP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3389,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1544,
      "number": 2,
      "symbolName": "COST",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4151,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 140,
      "number": 3,
      "symbolName": "CO",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3392,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1545,
      "number": 3,
      "symbolName": "TST",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4155,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 141,
      "number": 4,
      "symbolName": "TLRU",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3393,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 1546,
      "number": 4,
      "symbolName": "TS",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4155,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 1547,
      "number": 5,
      "symbolName": "CRST",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4157,
      "featureName": "4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 143,
      "number": 6,
      "symbolName": "BR",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3395,
      "featureName": "4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 144,
      "number": 7,
      "symbolName": "CR",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3398,
      "featureName": "4\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D",
        "E",
        "F",
        "G",
        "H"
      ]
    },
    {
      "symbolId": 145,
      "number": 8,
      "symbolName": "TLRO",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3393,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 146,
      "number": 9,
      "symbolName": "TOUL",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3393,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 147,
      "number": 10,
      "symbolName": "CRL",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3399,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B"
      ]
    },
    {
      "symbolId": 160,
      "number": 12,
      "symbolName": "DCP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3420,
      "featureName": "\u8BBE\u5907\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 161,
      "number": 13,
      "symbolName": "DCP2",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3421,
      "featureName": "\u8BBE\u5907\u8FDE\u63A5\u70B9,2 \u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 162,
      "number": 14,
      "symbolName": "BCP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3424,
      "featureName": "\u6BCD\u7EBF\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 163,
      "number": 15,
      "symbolName": "DC",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3413,
      "featureName": "\u9ED1\u76D2",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 164,
      "number": 16,
      "symbolName": "SC",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3427,
      "featureName": "\u7ED3\u6784\u76D2",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 166,
      "number": 18,
      "symbolName": "PDP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3431,
      "featureName": "\u7535\u4F4D\u5B9A\u4E49\u70B9",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 176,
      "number": 21,
      "symbolName": "CDP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3429,
      "featureName": "\u82AF\u7EBF/\u5BFC\u7EBF",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 185,
      "number": 22,
      "symbolName": "SH",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3763,
      "featureName": "\u5C4F\u853D\uFF0C\u7535\u7F06\u5B9A\u4E49",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 186,
      "number": 23,
      "symbolName": "CABDL",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3764,
      "featureName": "\u7535\u7F06\u5B9A\u4E49",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 191,
      "number": 24,
      "symbolName": "PHSDL",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3770,
      "featureName": "\u5E76\u8054\u76F8\u95F4\u6BCD\u7EBF",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 212,
      "number": 25,
      "symbolName": "TOUR",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3393,
      "featureName": "3\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 303,
      "number": 26,
      "symbolName": "PLCC",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3486,
      "featureName": "PLC\u76D2\u5B50",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 310,
      "number": 27,
      "symbolName": "PLCCP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3488,
      "featureName": "PLC \u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 314,
      "number": 28,
      "symbolName": "NWB1CPPOJIC",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3496,
      "featureName": "\u7F51\u7EDC\u7535\u7F06\u8FDE\u63A5\u70B9/\u603B\u7EBF\u7535\u7F06\u8FDE\u63A5\u70B9, \u5E38\u89C4",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    },
    {
      "symbolId": 533,
      "number": 29,
      "symbolName": "PAN",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3625,
      "featureName": "\u5B89\u88C5\u677F",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 1082,
      "number": 32,
      "symbolName": "TDEF",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3910,
      "featureName": "\u7AEF\u5B50\u6392\u5B9A\u4E49",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 1083,
      "number": 33,
      "symbolName": "PDEF",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3913,
      "featureName": "\u63D2\u5934\u5B9A\u4E49\uFF0C\u516C\u63D2\u9488\u548C\u6BCD\u63D2\u9488",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 1084,
      "number": 34,
      "symbolName": "ADP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3932,
      "featureName": "\u90E8\u4EF6\u5B9A\u4E49",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 1902,
      "number": 44,
      "symbolName": "PAN",
      "symbolLibraryName": "SPECIAL",
      "featureId": 3625,
      "featureName": "\u5B89\u88C5\u677F",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 1991,
      "number": 45,
      "symbolName": "ACBP",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4166,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 2252,
      "number": 47,
      "symbolName": "BBDEF",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4170,
      "featureName": "\u6BCD\u7EBF",
      "variants": [
        "A"
      ]
    },
    {
      "symbolId": 32464,
      "number": 50,
      "symbolName": "LBR",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4446,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B"
      ]
    },
    {
      "symbolId": 32465,
      "number": 51,
      "symbolName": "LBRL",
      "symbolLibraryName": "SPECIAL",
      "featureId": 4446,
      "featureName": "2\u4E2A\u8FDE\u63A5\u70B9",
      "variants": [
        "A",
        "B",
        "C",
        "D"
      ]
    }
  ];
  var AMBIGUOUS_NUMBER_KEYS = [
    "IEC_SYS_Symbol;50",
    "SPECIAL;1",
    "SPECIAL;2",
    "SPECIAL;3",
    "SPECIAL;4"
  ];

  // packages/ads-mapper/dist/symbol-number.js
  var LIB_ALIAS = {
    IEC_SYMBOL: "IEC_SYS_Symbol",
    IEC_SYMBOLE: "IEC_SYS_Symbol",
    IEC_SYS_SYMBOL: "IEC_SYS_Symbol",
    SPECIAL: "SPECIAL",
    GRAPHICS: "GRAPHICS",
    GB_SYMBOL: "GB_symbol"
  };
  function normalizeLibraryName(lib) {
    const s = String(lib ?? "").trim();
    return LIB_ALIAS[s.toUpperCase()] ?? s;
  }
  function variantLetter(index) {
    if (typeof index === "string") {
      const t = index.trim().toUpperCase();
      if (/^[A-Z]$/.test(t))
        return t;
      const n2 = Number(t);
      if (!Number.isInteger(n2))
        return null;
      return variantLetter(n2);
    }
    if (!Number.isInteger(index) || index < 0 || index > 25)
      return null;
    return String.fromCharCode(65 + index);
  }
  var BY_KEY = (() => {
    const m = /* @__PURE__ */ new Map();
    for (const e of SYMBOL_NUMBER_ENTRIES) {
      const k = `${e.symbolLibraryName};${e.number}`;
      const list = m.get(k) ?? [];
      list.push(e);
      m.set(k, list);
    }
    return m;
  })();
  var KNOWN_LIBS = new Set(SYMBOL_NUMBER_ENTRIES.map((e) => e.symbolLibraryName));
  function resolveSymbolRef(ref, hint = {}) {
    const raw = String(ref ?? "").trim();
    const parts = raw.split(";").map((x) => x.trim());
    if (parts.length === 4) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_REF_EDZ_FOUR_SEGMENT",
          message: `\u300C${raw}\u300D\u662F EDZ functiontemplate@symbol \u56DB\u6BB5\u5C5E\u6027\uFF08\u5E93;?;EPLAN\u6807\u51C6\u53F7;\u53D8\u91CF\uFF09\uFF0C\u5176\u53F7\u4E0D\u662F ADS \u5E73\u53F0\u5E8F\u53F7\uFF0C\u672C\u8868\u65E0\u6CD5\u89E3\u6790\u3002\u8BF7\u6539\u7528 parseEdzSymbolAttr() \u53D6\u539F\u503C\uFF0C\u5E76\u8D70\u529F\u80FD\u5B9A\u4E49 + \u6781\u6570\u63A8\u65AD\uFF08\u89C1 symbol-number.ts \u5934\u90E8\u4E09\u65B9\u6848\u6743\u8861\uFF09`
        }
      };
    }
    if (parts.length < 2 || parts.length > 3 || !parts[0] || !parts[1]) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_REF_MALFORMED",
          message: `\u7B26\u53F7\u5F15\u7528\u300C${raw}\u300D\u4E0D\u662F\u300C\u5E93;\u7B26\u53F7\u53F7;\u53D8\u91CF\u53F7\u300D\u683C\u5F0F`
        }
      };
    }
    const lib = normalizeLibraryName(parts[0]);
    if (!KNOWN_LIBS.has(lib)) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_LIB_UNKNOWN",
          message: `\u7B26\u53F7\u5E93\u300C${parts[0]}\u300D\u4E0D\u5728 ADS \u7CFB\u7EDF\u5E93\u4E2D\uFF08\u5DF2\u77E5\uFF1A${[...KNOWN_LIBS].join(", ")}\uFF09`
        }
      };
    }
    const num = Number(parts[1]);
    if (!Number.isInteger(num) || num < 0) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_REF_MALFORMED",
          message: `\u7B26\u53F7\u53F7\u300C${parts[1]}\u300D\u4E0D\u662F\u975E\u8D1F\u6574\u6570`
        }
      };
    }
    const variant = parts.length === 3 && parts[2] !== "" ? variantLetter(parts[2]) : "A";
    if (!variant) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_VARIANT_INVALID",
          message: `\u53D8\u91CF\u53F7\u300C${parts[2]}\u300D\u65E0\u6CD5\u8F6C\u6210\u5B57\u6BCD\uFF08\u987B 0\u201325 \u6216 A\u2013Z\uFF09`
        }
      };
    }
    const list = BY_KEY.get(`${lib};${num}`) ?? [];
    if (!list.length) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_NUMBER_NOT_FOUND",
          message: `\u5E93 ${lib} \u4E2D\u65E0\u7B26\u53F7\u53F7 ${num}`
        }
      };
    }
    let entry;
    if (list.length === 1) {
      entry = list[0];
    } else {
      if (hint.featureId != null) {
        entry = list.find((e) => e.featureId === hint.featureId);
      }
      if (!entry && hint.symbolName) {
        const want = hint.symbolName.trim().toUpperCase();
        entry = list.find((e) => e.symbolName.toUpperCase() === want);
      }
      if (!entry && hint.featureDefinition) {
        const want = hint.featureDefinition.trim();
        const hits = list.filter((e) => e.featureName.trim() === want);
        if (hits.length === 1)
          entry = hits[0];
      }
      if (!entry) {
        return {
          resolved: null,
          failure: {
            code: "SYMBOL_NUMBER_AMBIGUOUS",
            message: `\u5E93 ${lib} \u7B26\u53F7\u53F7 ${num} \u6709 ${list.length} \u4E2A\u5019\u9009\uFF08${list.map((e) => e.symbolName).join(" / ")}\uFF09\uFF0C\u9700\u529F\u80FD\u5B9A\u4E49\u6216\u7B26\u53F7\u540D\u6D88\u6B67`,
            candidates: [...list]
          }
        };
      }
    }
    if (!entry.variants.includes(variant)) {
      return {
        resolved: null,
        failure: {
          code: "SYMBOL_VARIANT_NOT_IN_SYSTEM",
          message: `\u7B26\u53F7 ${entry.symbolName} \u65E0\u53D8\u91CF ${variant}\uFF08\u7CFB\u7EDF\u53EA\u6709 ${entry.variants.join("/")}\uFF09`,
          candidates: [entry]
        }
      };
    }
    return {
      resolved: {
        symbolId: entry.symbolId,
        symbolName: entry.symbolName,
        symbolLibraryName: entry.symbolLibraryName,
        variant,
        featureId: entry.featureId,
        featureName: entry.featureName
      }
    };
  }
  function parseEdzSymbolAttr(value) {
    const raw = String(value ?? "").trim();
    if (!raw)
      return null;
    const parts = raw.split(";").map((x) => x.trim());
    const num = Number(parts[2]);
    const eplanNumber = parts[2] !== "" && Number.isInteger(num) && num >= 0 ? num : null;
    return {
      raw,
      libraryRaw: parts[0] ?? "",
      libraryNormalized: normalizeLibraryName(parts[0] ?? ""),
      segment2: parts[1] ?? "",
      eplanNumber,
      variantRaw: parts[3] ?? "",
      variantLetter: parts[3] != null && parts[3] !== "" ? variantLetter(parts[3]) : null,
      segmentCount: parts.length,
      wellFormed: parts.length === 4 && !!parts[0] && eplanNumber != null
    };
  }
  function symbolById(symbolId) {
    return SYMBOL_NUMBER_ENTRIES.find((e) => e.symbolId === symbolId) ?? null;
  }
  function symbolsByName(symbolName, symbolLibraryName) {
    const want = String(symbolName ?? "").trim().toUpperCase();
    const lib = symbolLibraryName ? normalizeLibraryName(symbolLibraryName) : null;
    return SYMBOL_NUMBER_ENTRIES.filter((e) => e.symbolName.toUpperCase() === want && (lib == null || e.symbolLibraryName === lib));
  }

  // packages/ads-mapper/dist/mapper.js
  var DEFAULT_ROOT = "EDZ \u5BFC\u5165";
  var SERIES_LABELS = /* @__PURE__ */ new Set(["\u4EA7\u54C1\u7CFB\u5217", "\u7CFB\u5217", "product series", "series"]);
  var RATING_LABELS = /* @__PURE__ */ new Set([
    "\u8F93\u5165\u7535\u538B",
    "\u989D\u5B9A\u5BB9\u91CF",
    "\u8F93\u51FA\u7535\u6D41",
    "\u76F8\u4F4D",
    "\u9632\u62A4\u7B49\u7EA7",
    "input voltage",
    "rated power",
    "rated capacity",
    "output current",
    "phases",
    "phase",
    "ip rating"
  ]);
  var VARIANT_FIELDS = /* @__PURE__ */ new Map([
    ["P_ARTICLE_VOLTAGE", "Voltage"],
    ["P_ARTICLE_VOLTAGETYPE", "Voltage type"],
    ["P_ARTICLE_ELECTRICALCURRENT", "Current"],
    ["P_ARTICLE_POWERDISSIPATION", "Power dissipation"],
    ["P_ARTICLE_CONNECTIONCROSSSECTION", "Connection cross-section"],
    ["P_ARTICLE_CHARACTERISTICS", "Characteristics"],
    ["P_ARTICLE_PLCTYPE", "PLC type"],
    ["P_ARTICLE_PLCOBJECT_DESCRIPTION", "PLC object description"],
    ["P_ARTICLE_PLCSTATIONTYPE", "PLC station type"],
    ["P_ARTICLE_PLCISCPU", "PLC CPU flag"],
    ["P_ARTICLE_PLCISBUSCOUPLER", "PLC bus coupler flag"],
    ["P_ARTICLE_SYMBOLFILE", "Symbol file"],
    ["P_ARTICLE_SYMBOLNUMBER", "Symbol number"]
  ]);
  function variantId(part) {
    return part.eplan_source?.variant?.attributes.find(([k]) => k === "P_ARTICLE_VARIANT")?.[1].trim();
  }
  function propertyLabel(row2) {
    const attr = (key3) => row2.attributes.find(([k]) => k.toUpperCase() === key3)?.[1].trim();
    const field = (suffix) => {
      const key3 = "P_ARTICLE_FREE_DATA_" + suffix;
      return row2.localized?.find((f) => f.field.toUpperCase() === key3)?.preferred ?? attr(key3);
    };
    const pos = attr("POS");
    const display = row2.definition?.localized.find((f) => f.field === "P_DMUSERPROPDEFTABLEENTRY_DISPLAYNAME")?.preferred;
    const id = field("IDENTNAME");
    const label2 = (id && display ? display + " [" + id + "]" : id) || field("DESCRIPTION") || pos && (row2.kind.toLowerCase() === "freeproperty" ? "Free property " : "User property ") + pos;
    const value = field("NEWVALUE") ?? field("VALUE") ?? row2.text?.trim();
    if (!label2 || !value)
      return;
    const unit = field("UNIT");
    return label2 + (unit ? " (" + unit + ")" : "") + ": " + value;
  }
  function catalogFields(part, hasBrand) {
    const series = /* @__PURE__ */ new Set();
    const ratings = [];
    for (const [label2, value] of part.eplan_source?.note_fields ?? []) {
      const key3 = label2.trim().toLowerCase();
      if (!value.trim())
        continue;
      if (SERIES_LABELS.has(key3))
        series.add(value.trim());
      if (RATING_LABELS.has(key3))
        ratings.push(label2 + ": " + value);
    }
    const [name] = series;
    const seriesName = hasBrand && series.size === 1 && !name.includes("::") ? name : void 0;
    const values = part.eplan_source?.variant?.attributes ?? [];
    const variantRatings = [];
    for (const [key3, raw] of values) {
      const label2 = VARIANT_FIELDS.get(key3);
      if (label2 && raw.trim() && raw.trim() !== "0")
        variantRatings.push(label2 + ": " + raw.trim());
    }
    const source = part.eplan_source;
    const scopes = [source?.part, source?.variant];
    const properties = scopes.flatMap((s) => s?.properties ?? []);
    const propertyLabels = properties.map(propertyLabel).filter((s) => !!s);
    const descriptions = scopes.flatMap((s) => s?.localized ?? []);
    const preferred = new Map(descriptions.filter((f) => f.preferred).map((f) => [f.field.toUpperCase(), f.preferred]));
    const descriptionEntries = descriptions.reduce((sum, f) => sum + f.entries.length, 0);
    return {
      seriesName,
      hasSeriesLabel: series.size > 0,
      ratings,
      variantRatings,
      propertyLabels,
      propertyCount: properties.length,
      descriptionEntries,
      name2: preferred.get("P_ARTICLE_DESCR2"),
      name3: preferred.get("P_ARTICLE_DESCR3")
    };
  }
  var ATTR_KEYS = /* @__PURE__ */ new Set([
    "width",
    "depth",
    "height",
    "spaceRequirement",
    "weight",
    "externalPlacement",
    "clipOnHeight",
    "mountingDepth",
    "centerOffset",
    "mountingSurface",
    "texture",
    "leftClearanceWidth",
    "rightClearanceWidth",
    "topClearanceHeight",
    "bottomClearanceHeight",
    "rearClearanceDepth",
    "frontClearanceDepth"
  ]);
  var NUMERIC_ATTRS = /* @__PURE__ */ new Set([
    "width",
    "depth",
    "height",
    "spaceRequirement",
    "weight",
    "clipOnHeight",
    "mountingDepth",
    "centerOffset",
    "leftClearanceWidth",
    "rightClearanceWidth",
    "topClearanceHeight",
    "bottomClearanceHeight",
    "rearClearanceDepth",
    "frontClearanceDepth"
  ]);
  var FEATURE_PASSTHROUGH = /* @__PURE__ */ new Set([
    "terminalLevel",
    "channelCode",
    "cableColor",
    "cabDiameter",
    "cabUnit",
    "shieldedFrom",
    "potentialType",
    "plugLocationAuto"
  ]);
  var AdsMapper = class {
    constructor(options = {}) {
      __publicField(this, "diagnostics", []);
      __publicField(this, "seq", new SeqAllocator());
      __publicField(this, "opts");
      __publicField(this, "standalone", false);
      __publicField(this, "macroOption");
      __publicField(this, "requestedWires");
      __publicField(this, "plcCode");
      __publicField(this, "plcTable", plcAddressMap([]));
      __publicField(this, "models");
      __publicField(this, "root");
      __publicField(this, "brandById", /* @__PURE__ */ new Map());
      __publicField(this, "categoryById", /* @__PURE__ */ new Map());
      __publicField(this, "assetById", /* @__PURE__ */ new Map());
      __publicField(this, "partsById", /* @__PURE__ */ new Map());
      __publicField(this, "siblingVariants", /* @__PURE__ */ new Map());
      __publicField(this, "seriesByBrand", /* @__PURE__ */ new Map());
      /** 功能摘要去重：featurePath+name → AdsFeature */
      __publicField(this, "features", /* @__PURE__ */ new Map());
      /** 已解析的功能定义名 → 是否唯一（离线校验用） */
      __publicField(this, "featureTargets", /* @__PURE__ */ new Map());
      /** 逐部件报告（facts / losses / notes 分离） */
      __publicField(this, "partReports", []);
      /** 最近一次 mapToAds 的报告 */
      __publicField(this, "report", null);
      this.macroOption = options.emitMacros;
      this.opts = {
        plcAddresses: options.plcAddresses ?? [],
        keepPlcSymbols: options.keepPlcSymbols ?? false,
        rootFolder: options.rootFolder ?? DEFAULT_ROOT,
        emitSymbols: options.emitSymbols ?? true,
        emitLayouts: options.emitLayouts ?? true,
        emitPictures: options.emitPictures ?? true,
        allowUnmappedFeatures: options.allowUnmappedFeatures ?? false,
        emitMacros: options.emitMacros ?? false,
        macroSymbolPolicy: options.macroSymbolPolicy ?? "shortest",
        macroPinPolicy: options.macroPinPolicy ?? "override-verified",
        nameOverride: options.nameOverride ?? "off",
        emitExtensionRemark: options.emitExtensionRemark ?? true
      };
      const supplied = Array.isArray(options.wireModels) ? options.wireModels : [];
      this.requestedWires = supplied.length > 0;
      this.models = wireModels(supplied);
      this.plcCode = resolvePlcAttribute(options.plcAttributes, supplied)?.code;
      this.root = this.opts.rootFolder;
    }
    mapToAds(pkg) {
      this.standalone = pkg.metadata.source_format === "eplan-ema";
      this.opts.emitMacros = this.macroOption ?? (this.standalone || this.opts.plcAddresses.length > 0 || this.plcCode != null);
      this.plcTable = plcAddressMap(this.opts.plcAddresses);
      this.diagnostics = [];
      this.seq = new SeqAllocator();
      this.features.clear();
      this.featureTargets.clear();
      this.partReports = [];
      this.report = null;
      this.brandById = new Map(pkg.brands.map((b) => [b.id, b]));
      this.categoryById = new Map(pkg.categories.map((c) => [c.id, c]));
      this.assetById = new Map(pkg.assets.map((a) => [a.id, a]));
      this.partsById.clear();
      this.siblingVariants.clear();
      for (const p of pkg.parts) {
        const siblings = this.partsById.get(p.id) ?? [];
        siblings.push(p);
        this.partsById.set(p.id, siblings);
      }
      for (const siblings of this.partsById.values()) {
        if (siblings.length < 2)
          continue;
        const ids = siblings.map(variantId);
        if (ids.every(Boolean) && new Set(ids).size === ids.length) {
          siblings.forEach((p, i) => this.siblingVariants.set(p, ids[i]));
        }
      }
      this.seriesByBrand = /* @__PURE__ */ new Map();
      for (const s of pkg.series ?? []) {
        const list = this.seriesByBrand.get(s.brand_id) ?? [];
        list.push(s);
        this.seriesByBrand.set(s.brand_id, list);
      }
      for (const d of pkg.metadata.diagnostics ?? []) {
        this.push(d.severity, d.code, d.message, { ...d.context ?? {}, source: "engine" });
      }
      const symbols = [];
      const layouts = [];
      const pictures = [];
      const macros = [];
      const materials = [];
      for (const part of pkg.parts) {
        const built = this.buildPartResources(part, symbols, layouts, pictures, macros);
        materials.push(this.buildMaterial(part, built));
      }
      const unused = [...this.plcTable.values()].filter((r) => !r.used);
      if (unused.length)
        this.push("warning", "PLC_MAP_UNUSED", `PLC \u5730\u5740\u8868\u4E2D ${unused.length} \u6761\u8BB0\u5F55\u672A\u5339\u914D\u5230\u5DF2\u5BFC\u51FA\u7684 I/O \u7AEF\u5B50`, { terminals: unused.slice(0, 20).map((r) => r.materialNo + " / " + r.terminal) });
      const resources = {
        categoryTree: this.buildTree(pkg.categories.map((c) => c.path)),
        folderTrees: {
          macro: this.buildTree(macros.map((m) => m.folderPath)),
          mainImage: this.buildTree(pictures.map((p) => p.folderPath)),
          layout: this.buildTree(layouts.map((l) => l.folderPath))
        },
        brands: this.buildBrands(pkg.brands, materials),
        macros,
        pictures,
        layouts,
        features: [...this.features.values()],
        symbols
      };
      const out = {
        format: ADS_FORMAT,
        version: ADS_CURRENT_VERSION,
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        materials,
        resources
      };
      this.validateReferences(out);
      this.report = buildReport({
        parts: this.partReports,
        archive: pkg.metadata.archive,
        producer: this.standalone ? "openecraft-ema\u2192ads" : void 0
      });
      return out;
    }
    getDiagnostics() {
      return this.diagnostics;
    }
    /** 最近一次 `mapToAds` 的转换报告（facts / losses / notes） */
    getReport() {
      return this.report;
    }
    /* ---------------------------------------------------------------- *
     * 品牌 / 系列 / 分类树
     * ---------------------------------------------------------------- */
    buildBrands(brands, materials) {
      const result = brands.map((b) => {
        const refKey = brandKey(b.name);
        const series = (this.seriesByBrand.get(b.id) ?? []).map((s) => ({
          refKey: seriesKey(refKey, s.name),
          name: s.name
        }));
        return {
          refKey,
          name: b.name,
          abbreviation: b.source_code || null,
          fullName: null,
          series
        };
      });
      const byKey = new Map(result.map((b) => [b.refKey, b]));
      const registered = new Set(result.flatMap((b) => b.series.map((s) => s.refKey)));
      for (const m of materials) {
        const b = m.brandRefKey && byKey.get(m.brandRefKey);
        if (b && m.seriesRefKey && m.seriesName && !registered.has(m.seriesRefKey)) {
          b.series.push({ refKey: m.seriesRefKey, name: m.seriesName });
          registered.add(m.seriesRefKey);
        }
      }
      return result;
    }
    /** 名称路径数组 → 树（同层同名合并，保序） */
    buildTree(paths) {
      const root = [];
      for (const path of paths) {
        let level = root;
        for (const raw of path) {
          const name = String(raw ?? "").trim();
          if (!name)
            continue;
          let node = level.find((n2) => n2.name === name);
          if (!node) {
            node = { name, children: [] };
            level.push(node);
          }
          node.children ?? (node.children = []);
          level = node.children;
        }
      }
      const prune = (nodes) => {
        for (const n2 of nodes) {
          if (n2.children?.length)
            prune(n2.children);
          else
            delete n2.children;
        }
      };
      prune(root);
      return root;
    }
    /* ---------------------------------------------------------------- *
     * 资源
     * ---------------------------------------------------------------- */
    partFolder(part) {
      const cat = part.category_path?.length ? part.category_path : part.category_id ? this.categoryById.get(part.category_id)?.path : void 0;
      return [this.root, ...cat ?? []];
    }
    buildPartResources(part, symbols, layouts, pictures, macros) {
      const folder = this.partFolder(part);
      const sibling = this.siblingVariants.get(part);
      const baseName = sanitizeResourceName((part.part_number || part.name || part.id) + (sibling ? "_V" + sibling : ""), "part");
      const out = {};
      if (this.opts.emitPictures) {
        const original = this.originalPicture(part);
        const asset = original ?? this.fallbackPicture(part);
        if (part.eplan_source?.manifest_items?.some((i) => i.role.toLowerCase() === "picturefile")) {
          out.originalPicture = !!original;
          if (!original)
            this.push("warning", "PICTURE_FALLBACK", `\u90E8\u4EF6 ${part.part_number} \u65E0\u6CD5\u552F\u4E00\u5339\u914D\u5185\u8054\u539F\u56FE\uFF0C\u8BF7\u6838\u5BF9\u6E05\u5355\u548C\u8D44\u4EA7\u9884\u7B97`);
        }
        if (asset) {
          const ext = extOfMime(asset.mime_type);
          const name = withExt(baseName, ext);
          const seq = this.seq.alloc("picture", folder, name);
          const refKey = symbolKey(folder, name, seq);
          pictures.push({
            refKey,
            name,
            description: part.description || void 0,
            representationType: "11",
            type: 1,
            folderPath: folder,
            variants: [pictureVariant(toDataUrl(asset.data, asset.mime_type || "image/png"))]
          });
          out.pictureRefKey = refKey;
        } else {
          this.push("info", "NO_PICTURE", `\u90E8\u4EF6 ${part.part_number} \u65E0\u5185\u8054\u4F4D\u56FE\uFF0C\u672A\u4EA7\u4E3B\u56FE`);
        }
      }
      if (this.opts.emitLayouts) {
        const variants = this.buildLayoutVariants(part, baseName);
        if (variants.length) {
          const name = `${baseName}_\u5E03\u5C40`;
          const seq = this.seq.alloc("layout", folder, name);
          const refKey = symbolKey(folder, name, seq);
          layouts.push({
            refKey,
            name,
            description: part.description || void 0,
            representationType: "10",
            type: 1,
            folderPath: folder,
            variants
          });
          out.layoutRefKey = refKey;
          out.layoutVariantCount = variants.length;
        }
      }
      if (this.opts.emitSymbols) {
        const ft1 = (part.variants ?? []).filter((v) => v.function_type === 1 && v.symbol?.prims?.length);
        if (ft1.length) {
          const name = `${baseName}_\u7B26\u53F7`;
          const seq = this.seq.alloc("symbol", folder, name);
          const refKey = symbolKey(folder, name, seq);
          const variants = ft1.map((v, i) => symbolVariant(v, variantName(i), "1", `s${seq}_${i}_`)).filter((r) => r != null);
          if (variants.length) {
            const target = this.standalone ? null : this.resolvePartFeature(part);
            out.renderedPrimCount = variants.reduce((n2, v) => n2 + (v.renderedPrimCount ?? 0), 0);
            out.symbolCount = 1;
            symbols.push({
              refKey,
              name,
              description: part.description || void 0,
              representationType: "1",
              type: 1,
              folderPath: folder,
              featurePath: target?.featurePath,
              symbolLibraryName: void 0,
              variants: variants.map((r) => r.variant)
            });
            if (target)
              this.registerFeature(target);
          }
        }
      }
      const indices = /* @__PURE__ */ new Map();
      const points = templateTargets(part, indices);
      const unnumbered = this.standalone ? [] : unnumberedTemplates(part, points);
      const pending = unnumbered.filter((p) => p.target !== switchPort);
      const ports = unnumbered.filter((p) => p.target === switchPort);
      const featureRows = pending.length && !ports.length && !part.features.some((f) => f.feature_type === "function-template") ? [] : this.buildFeatures(part, out, points, indices, ports);
      out.emaDescriptionCount = applyEmaDescriptions(part, featureRows);
      const override = applyNameOverride(part, featureRows, this.standalone ? "off" : this.opts.nameOverride);
      const rows = override.rows;
      out.featureRows = rows;
      out.overrides = override.records;
      const plan = planMacro(rows, {
        symbolPolicy: this.opts.macroSymbolPolicy,
        pinPolicy: this.opts.macroPinPolicy,
        poleCount: this.partPoleCount(part)
      });
      if (plan.eligible && pending.length) {
        plan.eligible = false;
        plan.rows = [];
        plan.blockers.push({ code: "MACRO_SOURCE_POINTS", message: "\u4FDD\u7559\u65E0\u7F16\u53F7\u7684\u529F\u80FD\u6A21\u677F\uFF0C\u907F\u514D\u7ED1\u5B9A\u5B8F\u8986\u76D6\u6750\u6599\u884C" });
      }
      out.macroPlan = plan;
      const dual = this.opts.emitMacros && plan.blockers.some((b) => b.code === "MACRO_DEVICE_POINTS" || b.code === "MACRO_NO_FEATURE_ROWS") ? dualWindow(part, rows, this.models) : void 0;
      const groups = groupedPorts(part);
      const plc2 = this.opts.emitMacros && !dual && !plan.eligible ? plcWindows(part, rows, groups, this.models, this.plcTable, this.opts.keepPlcSymbols, this.plcCode) : void 0;
      const device2 = this.opts.emitMacros && !dual && !plc2 && (this.standalone || plan.blockers.some((b) => b.code === "MACRO_DEVICE_POINTS")) ? windowVariants(part, rows, this.standalone, sibling) : void 0;
      if (this.opts.emitMacros) {
        const native = dual ? [dual.variant] : plc2 ? Array.from(plc2.values(), (p) => p.variant) : device2?.variants;
        out.deviceBox = device2?.deviceBox;
        const fallback = !this.standalone && !plan.eligible ? edzGraphicViews(part, native ?? []) : void 0;
        const graphics = fallback?.variants ?? (this.standalone && !native ? graphicWindows(part) : null) ?? [];
        const windows = [...native ?? [], ...graphics];
        if (windows.length) {
          if (fallback?.variants.length) {
            const order = ["Multi-line", "Single-line", "Overview"];
            windows.sort((a, b) => order.indexOf(a.representationType ?? "") - order.indexOf(b.representationType ?? "") || a.name.charCodeAt(0) - b.name.charCodeAt(0));
          }
          const name = `${baseName}_\u7A97\u53E3\u5B8F`;
          const refKey = macroKey(folder, name, this.seq.alloc("macro", folder, name));
          macros.push({
            refKey,
            name,
            description: part.description || void 0,
            category: "WINDOW_MACRO",
            folderPath: folder,
            variants: windows
          });
          out.windowMacro = {
            refKey,
            count: windows.length,
            graphicCount: graphics.length,
            ...fallback?.views.length && { graphics: fallback.views }
          };
        } else if (plan.eligible) {
          const name = `${baseName}_\u5B8F`;
          const seq = this.seq.alloc("macro", folder, name);
          const refKey = macroKey(folder, name, seq);
          const variant = macroVariant(plan.rows, { idPrefix: `m${seq}_` });
          if (variant) {
            const src = (part.variants ?? []).find((v) => isSchematicMacroSource(v.function_type) && v.macro_source);
            const srcPath = src?.macro_source?.path;
            const decision = categoryFromMacroPath(srcPath);
            macros.push({
              refKey,
              name,
              description: part.description || void 0,
              category: decision.category,
              folderPath: folder,
              variants: [variant]
            });
            out.macroRefKey = refKey;
            if (decision.basis === "synthesized") {
              this.push("info", "MACRO_SYNTHESIZED", `\u90E8\u4EF6 ${part.part_number} \u65E0\u5382\u5546\u539F\u7406\u56FE\u5B8F\uFF0C\u5B8F\u7531\u529F\u80FD\u884C\u5408\u6210\uFF08category=SYMBOL_MACRO\uFF09`, { partNumber: part.part_number });
            }
          }
        } else {
          const codes = plan.blockers.map((b) => b.code);
          this.push("info", "MACRO_FALLBACK", `\u90E8\u4EF6 ${part.part_number} \u672A\u4EA7\u5B8F\uFF08${codes.join(", ")}\uFF09\uFF0C\u8D70\u65E0\u5B8F\u529F\u80FD\u884C\u8DEF\u5F84`, { partNumber: part.part_number, blockers: plan.blockers });
        }
        for (const n2 of plan.rows.flatMap((r) => r.notes)) {
          this.push("info", n2.code, `\u90E8\u4EF6 ${part.part_number}\uFF1A${n2.message}`, {
            partNumber: part.part_number,
            ...n2.detail ?? {}
          });
        }
      }
      out.ema = emaConnections(part, rows, device2?.linkWindow, dual, plc2, groups);
      out.additionalTemplates = (out.additionalTemplates ?? 0) + unnumbered.filter((p) => !p.parsed).length;
      const nativePlc = out.ema.some((v) => v.plcFrames?.some((f) => f.native));
      const drawn = /* @__PURE__ */ new Set();
      if (out.deviceBox?.views)
        drawn.add("DC");
      if (nativePlc)
        drawn.add("PLCC");
      for (const { row: row2, index, target, detail } of pending) {
        if (detail && row2.isMainFunction && rows.some((r) => r.isMainFunction))
          continue;
        if (!detail && row2.symbolName && drawn.delete(row2.symbolName))
          continue;
        if (target)
          this.registerFeature(target);
        if (row2.isMainFunction && rows.some((r) => r.isMainFunction))
          row2.isMainFunction = false;
        row2.id = rows.length + 1;
        rows.push(row2);
        const link = { templateIndex: index, rowId: row2.id };
        (out.templateRows ?? (out.templateRows = [])).push(link);
        if (detail)
          (out.functionDetails ?? (out.functionDetails = [])).push({ ...link, ...detail });
      }
      for (const detail of out.functionDetails ?? []) {
        if (detail.kind === "plcPower")
          (out.signalConflictRowIds ?? (out.signalConflictRowIds = [])).push(detail.rowId);
        else
          (out.describedRowIds ?? (out.describedRowIds = [])).push(detail.rowId);
      }
      return out;
    }
    /**
     * 部件主功能极数。用于「断路器」→ 单相/两极/三极/四极 的细化。
     *
     * 双记法：西门子 `1 2 3 4` 纯数字 ÷2；ABB `1/2 2/1` 斜杠计数。
     */
    partPoleCount(part) {
      const main = part.features.find((f) => f.feature_type === "function-template" && f.is_main) ?? part.features.find((f) => f.feature_type === "function-template");
      if (!main)
        return 0;
      const pins = main.pins?.length ? main.pins : this.pinsFromProperties(main);
      return poleCountFromTokens(pins);
    }
    /** Prefer the manifest's one unambiguous, in-budget product photo. */
    originalPicture(part) {
      const photos = part.eplan_source?.manifest_items?.filter((item) => item.kind.toLowerCase() === "picture" && item.role.toLowerCase() === "picturefile");
      if (photos?.length === 1 && photos[0].resolved) {
        const filename = photos[0].locator.split(/[\\/]/).pop()?.toLowerCase();
        const bindings2 = part.picture_files?.filter(([name]) => name.toLowerCase() === filename);
        if (bindings2 && bindings2.length !== 1)
          return null;
        const originals = [...new Set(part.image_asset_ids)].map((id) => this.assetById.get(id)).filter((a) => !!a && ["image/jpeg", "image/png"].includes(a.mime_type ?? "") && (bindings2 ? a.id === bindings2[0][1] : a.metadata.role === "picture" && a.filename.toLowerCase() === filename));
        if (originals.length === 1 && originals[0].data.length)
          return originals[0];
      }
      return null;
    }
    fallbackPicture(part) {
      const ids = [part.thumbnail_asset_id, ...part.image_asset_ids].filter(Boolean);
      for (const id of ids) {
        const a = this.assetById.get(id);
        if (a && assetBytes(a.data).length && String(a.mime_type ?? "").startsWith("image/"))
          return a;
      }
      return null;
    }
    buildLayoutVariants(part, baseName) {
      const variants = [];
      if (part.model_2d?.prims?.length) {
        const r = layoutVariantFromModel(part.model_2d, "A", `l_${baseName}_`);
        if (r)
          variants.push(r.variant);
      }
      const panels = (part.variants ?? []).filter((v) => v.function_type === 6 && v.symbol?.prims?.length).sort((a, b) => a.variant_id - b.variant_id);
      for (const panel of panels) {
        const name = macroVariantLetter(panel.variant_id);
        if (!name || variants.some((v) => v.type === name)) {
          if (!name || name !== "A" || !part.model_2d) {
            this.push("warning", "LAYOUT_VARIANT_CONFLICT", `\u90E8\u4EF6 ${part.part_number} \u9762\u677F\u53D8\u4F53\u7F16\u53F7\u91CD\u590D\u6216\u8D8A\u754C\uFF0C\u8DF3\u8FC7 ${panel.variant_id}`);
          }
          continue;
        }
        const variant = this.fitPanel(part, panel, baseName, name);
        if (variant)
          variants.push(variant);
      }
      return variants;
    }
    fitPanel(part, ft6, baseName, name) {
      const srcPath = ft6.macro_source?.path;
      if (srcPath) {
        this.push("info", "MACRO_2D_PANEL", `\u90E8\u4EF6 ${part.part_number} \u5382\u5546\u5B8F ${srcPath} \u7684 2D \u9762\u677F\u53D8\u4F53\uFF08ft6\uFF09\u7528\u4E8E\u5E03\u5C40\u56FE\u5F62`, { partNumber: part.part_number, macroPath: srcPath });
      }
      const dims = this.dims(part);
      if (this.standalone) {
        const b = symbolBounds(ft6.symbol.prims);
        if (!b)
          return null;
        dims.width = b.maxX - b.minX;
        dims.height = b.maxY - b.minY;
      }
      if (!(dims.width > 0) || !(dims.height > 0)) {
        this.push("info", "LAYOUT_NO_DIMS", `\u90E8\u4EF6 ${part.part_number} \u7F3A\u5BBD\u9AD8\uFF0C\u672A\u4EA7\u5E03\u5C40`);
        return null;
      }
      const fit = fitSymbol(ft6.symbol, dims.width, dims.height);
      if (!fit)
        return null;
      const r = layoutVariantFromModel({ width: fit.contentWidth, height: fit.contentHeight, prims: fit.prims }, name, name === "A" ? `l_${baseName}_` : `l_${baseName}_${name}_`);
      return r?.variant ?? null;
    }
    dims(part) {
      const get = (k) => {
        const a = part.attributes.find((x) => x.key === k);
        const v = a ? Number.parseFloat(a.value) : NaN;
        return Number.isFinite(v) ? v : 0;
      };
      return { width: get("width"), height: get("height"), depth: get("depth") };
    }
    /* ---------------------------------------------------------------- *
     * 材料
     * ---------------------------------------------------------------- */
    buildMaterial(part, refs) {
      const brand = this.brandById.get(part.brand_id);
      const categoryPath = part.category_path?.length ? part.category_path : part.category_id ? this.categoryById.get(part.category_id)?.path ?? [] : [];
      if (!categoryPath.length) {
        this.push("warning", "NO_CATEGORY", `\u90E8\u4EF6 ${part.part_number} \u65E0\u5206\u7C7B\u8DEF\u5F84\uFF0C\u5BFC\u5165\u4F1A throw\u300C\u90E8\u4EF6\u5206\u7EC4\u8DEF\u5F84\u4E3A\u7A7A\u300D`);
      }
      const featureRows = refs.featureRows ?? this.buildFeatures(part);
      const other = {
        attributes: this.buildAttributes(part),
        features: featureRows
      };
      const accessories = this.buildRelatedItems(part, "accessory", refs);
      const external = refs.accessoryRows?.filter((r) => !r.resolved).length ?? 0;
      if (external)
        this.push("info", "ACCESSORY_EXTERNAL", `\u90E8\u4EF6 ${part.part_number} \u7684 ${external} \u6761\u9644\u4EF6\u5F15\u7528\u65E0\u552F\u4E00\u5305\u5185\u76EE\u6807\uFF0C\u5DF2\u6309\u539F\u90E8\u4EF6\u53F7\u4FDD\u7559`);
      const components2 = this.buildRelatedItems(part, "component", refs);
      const unresolved = refs.componentRows?.filter((r) => !r.resolved).length;
      if (unresolved)
        this.push("info", "COMPONENT_UNRESOLVED", `\u90E8\u4EF6 ${part.part_number} \u7684 ${unresolved} \u6761\u5B50\u4EF6\u5F15\u7528\u65E0\u552F\u4E00\u5305\u5185\u76EE\u6807\uFF0C\u5DF2\u6309\u539F\u90E8\u4EF6\u53F7\u4FDD\u7559`);
      if (accessories.length)
        other.accessoryItems = accessories;
      if (components2.length)
        other.componentGroupItems = components2;
      const plan = refs.macroPlan;
      const provenance = this.macroProvenanceNotes(part, !!refs.macroRefKey);
      if (refs.approximateRowIds?.length) {
        provenance.push({ code: "FEATURE_APPROX", message: `\u8FD1\u4F3C\u6620\u5C04\u529F\u80FD\u884C ${refs.approximateRowIds.join(", ")}\uFF0C\u8BF7\u6309\u539F\u6A21\u677F\u786E\u8BA4` });
      }
      if (refs.describedRowIds?.length) {
        const message = `\u529F\u80FD\u884C ${refs.describedRowIds.join(", ")} \u7528\u539F\u751F\u7B26\u53F7\u548C\u529F\u80FD\u8BF4\u660E\u4FDD\u7559\u7C7B\u578B\uFF0CADS \u65E0\u5BF9\u5E94\u7684\u552F\u4E00\u529F\u80FD\u5B9A\u4E49`;
        provenance.push({ code: "FEATURE_DESCRIBED", message });
        this.push("info", "FEATURE_DESCRIBED", message, { partNumber: part.part_number });
      }
      if (refs.signalConflictRowIds?.length) {
        const message = `\u529F\u80FD\u884C ${refs.signalConflictRowIds.join(", ")} \u7684\u6E90\u529F\u80FD\u5B9A\u4E49\u4E3A PE\uFF0C\u8FDE\u63A5\u70B9\u8BF4\u660E\u4E3A FE\u3002\u4E24\u8005\u5747\u4FDD\u7559\uFF0C\u8BF7\u6838\u5BF9\u63A5\u5730\u7528\u9014`;
        provenance.push({ code: "FEATURE_SIGNAL_CONFLICT", message });
        this.push("warning", "FEATURE_SIGNAL_CONFLICT", message, { partNumber: part.part_number });
      }
      const pending = refs.ema?.flatMap((v) => v.unresolved ?? []) ?? [];
      if (pending.length) {
        const message = `\u4ECD\u6709 ${pending.length} \u6761\u5E93\u5F15\u7528\u672A\u786E\u5B9A\u7AEF\u70B9\u5173\u7CFB\uFF0C\u672A\u751F\u6210\u5BF9\u5E94\u7684\u63A5\u7EBF`;
        provenance.push({ code: "EMA_UNRESOLVED", message });
        this.push("warning", "EMA_UNRESOLVED", message, { partNumber: part.part_number });
      }
      const applied = refs.ema?.flatMap((v) => v.libraryAnchors?.filter((a) => a.applied) ?? []) ?? [];
      if (applied.length) {
        const message = `\u6309\u5E93\u5B9A\u4E49\u5B9A\u4F4D ${applied.length} \u6761\u5F15\u7528\uFF0C\u672A\u4ECE\u65E0\u4EE3\u53F7\u7AEF\u70B9\u63A8\u65AD\u7AEF\u5B50\u7F16\u53F7`;
        provenance.push({ code: "EMA_ANCHORS", message });
        this.push("info", "EMA_ANCHORS", message, { partNumber: part.part_number });
      }
      if (refs.emaDescriptionCount) {
        provenance.push({ code: "EMA_SIGNALS", message: `\u4ECE\u540C\u4E00 EMA \u4E3B\u53D8\u4F53\u7684 A186 \u8865\u5145\u4E86 ${refs.emaDescriptionCount} \u4E2A\u8FDE\u63A5\u70B9\u8BF4\u660E` });
      }
      if (refs.ema?.some((v) => v.markers?.length || v.transfers?.length || v.connections || v.invalidBridgeCount || v.bridges.length || v.devices?.length)) {
        provenance.push({ code: "EMA_TOPOLOGY", message: "\u4FDD\u7559\u7535\u4F4D\u4F20\u9012\u548C\u8FDE\u63A5\u6807\u8BB0\u4F9B\u6838\u5BF9\uFF0C\u672A\u5C06\u7535\u4F4D\u6865\u8F6C\u6362\u4E3A\u5BFC\u7EBF" });
      }
      const candidates = refs.ema?.reduce((n2, v) => n2 + (v.topology?.candidates.length ?? 0), 0) ?? 0;
      if (candidates) {
        const count = refs.ema.reduce((n2, v) => n2 + (v.topology?.routes?.length ?? 0), 0);
        const wires = refs.ema.reduce((n2, v) => n2 + (v.nativeWires?.length ?? 0), 0);
        const status = wires ? `\u5DF2\u6309\u672C\u5730\u5F15\u811A\u6A21\u578B\u5199\u5165 ${wires} \u6761\u5B9E\u9A8C\u6027\u5BFC\u7EBF\uFF0C\u8BF7\u5728\u76EE\u6807\u5E73\u53F0\u6838\u5BF9` : this.requestedWires ? "\u8DEF\u5F84\u6216\u5F15\u811A\u6A21\u578B\u672A\u901A\u8FC7\u5B8C\u6574\u6838\u5BF9\uFF0C\u672A\u751F\u6210\u5BFC\u7EBF" : "\u4EC5\u4F9B\u590D\u6838\uFF0C\u672A\u751F\u6210\u5BFC\u7EBF";
        const message = `\u53D1\u73B0 ${candidates} \u6BB5\u540C\u8F74\u76F8\u5411\u7684\u5019\u9009\u8FDE\u63A5\uFF0C\u8FFD\u8E2A\u5230 ${count} \u6761\u7AEF\u70B9\u95F4\u8DEF\u5F84\uFF0C${status}`;
        this.push("info", "EMA_CANDIDATES", message, { partNumber: part.part_number });
        provenance.push({ code: "EMA_CANDIDATES", message });
      }
      if (this.opts.emitMacros && !refs.windowMacro && part.variants?.some((v) => v.function_type === 1 && v.ema_functions?.some((f) => f.special && f.master === "22"))) {
        const message = "\u53CC\u7AEF\u8BBE\u5907\u5B8F\u7684\u5BF9\u8C61\u3001\u69FD\u4F4D\u6216\u51E0\u4F55\u672A\u80FD\u5B8C\u6574\u5339\u914D\uFF0C\u5DF2\u8DF3\u8FC7\u72EC\u7ACB\u7A97\u53E3\u5B8F";
        provenance.push({ code: "EMA_DUAL_INCOMPLETE", message });
        this.push("info", "EMA_DUAL_INCOMPLETE", message, { partNumber: part.part_number });
      }
      const networkContacts = refs.ema?.flatMap((v) => v.windowPins?.filter((l) => l.symbolName === "NWB1CPPOJIC") ?? []) ?? [];
      if (networkContacts.length) {
        const numbered = networkContacts.filter((l) => l.qualifiedLabel).length;
        const message = `${networkContacts.length} \u4E2A\u7F51\u7EDC\u7AEF\u70B9\u6309\u529F\u80FD\u8FD1\u4F3C\u4F7F\u7528 NWB1CPPOJIC\uFF0C\u5176\u4E2D ${numbered} \u4E2A\u4FDD\u7559\u6E90\u7AEF\u5B50\u4EE3\u53F7\u3002\u672A\u6307\u5B9A\u7CFB\u7EDF\u5F15\u811A ID\u3002`;
        provenance.push({ code: "EMA_NETWORK_APPROX", message });
        this.push("warning", "EMA_NETWORK_APPROX", message, { partNumber: part.part_number });
      }
      const wireIssues = refs.ema?.flatMap((v) => v.wireIssues ?? []) ?? [];
      if (wireIssues.length) {
        const message = "\u7A97\u53E3\u5B8F\u63A5\u7EBF\u672A\u542F\u7528\u6216\u672A\u901A\u8FC7\u6838\u5BF9\u3002" + wireIssues.join("\u3001");
        provenance.push({ code: "EMA_WIRE_MODELS", message });
        this.push(this.requestedWires ? "warning" : "info", "EMA_WIRE_MODELS", message, { partNumber: part.part_number });
      }
      if (this.standalone) {
        provenance.push({ code: "STANDALONE_EMA", message: "\u72EC\u7ACB EMA \u4F7F\u7528\u5185\u5BB9\u751F\u6210\u7684\u5360\u4F4D\u7F16\u53F7\uFF0C\u65E0\u7269\u6599\u6A21\u677F\u3002" });
        if (part.variants?.some((v) => v.function_type === 10)) {
          provenance.push({ code: "EMA_3D", message: "3D \u8868\u793A\u672A\u8F6C\u4E3A\u53EF\u7F16\u8F91\u6A21\u578B\uFF0C\u9884\u89C8\u56FE\u4EC5\u4F9B\u53C2\u8003\u3002" });
        }
      }
      const conflicts = refs.ema?.flatMap((v) => v.windowPins?.filter((p) => p.definitionConflict) ?? []) ?? [];
      if (conflicts.length) {
        const message = `${conflicts.map((p) => p.qualifiedLabel).join("\u3001")} \u5728 EMA \u4E2D\u4E3A PE\uFF0C\u90E8\u4EF6\u6A21\u677F\u4E3A\u5E38\u89C4\u8FDE\u63A5\u70B9\u3002\u4EC5\u4FDD\u7559\u4EE3\u53F7\u4E0E\u4F4D\u7F6E\uFF0C\u672A\u6307\u5B9A\u63A5\u5730\u529F\u80FD\u6216\u5173\u8054\u529F\u80FD\u884C\u3002`;
        provenance.push({ code: "EMA_POINT_CONFLICT", message });
        this.push("warning", "EMA_POINT_CONFLICT", message, { partNumber: part.part_number });
      }
      const strips = refs.ema?.filter((v) => v.plcKind === "strip") ?? [];
      if (strips.length) {
        const message = `\u5DF2\u751F\u6210 ${strips.length} \u4E2A PLC \u63D2\u5934\u89C6\u56FE\uFF0C\u4FDD\u7559\u7AEF\u70B9\u63CF\u8FF0\uFF0C\u672A\u63A8\u65AD\u9488\u53F7\u6216\u5173\u8054\u7269\u6599\u884C\u3002`;
        this.push("info", "EMA_PLC_STRIP", message, { partNumber: part.part_number });
        provenance.push({ code: "EMA_PLC_STRIP", message });
      }
      const boxes = refs.ema?.filter((v) => v.plcKind === "box") ?? [];
      if (boxes.length) {
        const native = boxes.flatMap((v) => v.plcFrames ?? []).filter((f) => f.native).length;
        const fallback = boxes.reduce((n2, v) => n2 + (v.plcBoxCount ?? 0), 0) - native;
        const adapted = boxes.flatMap((v) => v.plcFrames?.flatMap((f) => f.adaptedBase ?? []) ?? []);
        const message = `\u5DF2\u751F\u6210 ${native} \u4E2A\u539F\u751F PLC \u76D2\u5B50\uFF0C${fallback} \u4E2A\u4FDD\u7559\u6E90\u56FE\u8F6E\u5ED3\u3002`;
        if (adapted.length) {
          const common2 = adapted.filter((p) => p.role === "common").length;
          const detail = `\u4E3A\u6EE1\u8DB3\u76D2\u5B50\u57FA\u51C6\u70B9\u8981\u6C42\uFF0C${common2} \u4E2A\u516C\u5171\u7AEF\u3001${adapted.length - common2} \u4E2A\u7F51\u7EDC\u63D2\u53E3\u6539\u7528 DCP\uFF0C\u539F\u5750\u6807\u4E0E\u7AEF\u5B50\u5C5E\u6027\u4FDD\u7559\u3002`;
          this.push("warning", "EMA_PLC_BASE", detail, { partNumber: part.part_number });
          provenance.push({ code: "EMA_PLC_BASE", message: detail });
        }
        this.push("info", "EMA_PLC_BOX", message, { partNumber: part.part_number });
        provenance.push({ code: "EMA_PLC_BOX", message });
      }
      const points = refs.ema?.flatMap((v) => v.windowPins?.flatMap((l) => l.plc ? [l.plc] : []) ?? []) ?? [];
      if (points.length) {
        const mapped = points.filter((p) => p.address).length;
        const conflicts2 = points.filter((p) => p.conflict).length;
        const native = points.filter((p) => p.nativeCode != null).length;
        const note = native ? `\u4F7F\u7528\u76EE\u6807\u5E73\u53F0 PLC \u5730\u5740\u5C5E\u6027 ${this.plcCode}\u3002` : mapped ? "\u672A\u63D0\u4F9B\u76EE\u6807\u5C5E\u6027\u5B9A\u4E49\uFF0C\u5730\u5740\u4EC5\u5199\u5165\u529F\u80FD\u6587\u672C\u4E0E\u6269\u5C55\u6570\u636E\u3002" : "\u672A\u4ECE\u901A\u9053\u53F7\u63A8\u7B97\u9879\u76EE\u5730\u5740\u3002";
        const message = `PLC \u8F93\u5165\u8F93\u51FA\u5171 ${points.length} \u4E2A\u89C6\u56FE\u7AEF\u70B9\uFF0C\u5DF2\u5199\u5165\u5730\u5740 ${mapped} \u4E2A\uFF0C\u539F\u751F\u5C5E\u6027 ${native} \u4E2A\uFF0C\u51B2\u7A81 ${conflicts2} \u4E2A\u3002${note}`;
        this.push(conflicts2 || native < mapped ? "warning" : "info", "EMA_PLC_ADDRESS", message, { partNumber: part.part_number });
        provenance.push({ code: "EMA_PLC_ADDRESS", message });
      }
      if (boxes.some((v) => v.hiddenPlcPin != null)) {
        const message = "\u9690\u85CF\u63D2\u5934\u7684\u70B9\u53F7\u53EA\u4F5C\u5360\u4F4D\uFF0C\u4FDD\u7559\u6E90\u4F4D\u7F6E\u548C\u4E24\u4FA7\u65AD\u70B9\uFF0C\u672A\u751F\u6210\u53EF\u89C1\u7AEF\u5B50\u3002";
        this.push("warning", "EMA_PLC_HIDDEN", message, { partNumber: part.part_number });
        provenance.push({ code: "EMA_PLC_HIDDEN", message });
      }
      const skipped = this.opts.emitMacros && refs.ema?.filter((v) => !v.plcKind && !refs.windowMacro?.graphics?.some((g) => g.functionType === v.functionType && g.variantId === v.variantId) && v.objects?.some((o) => o.special ? o.master === "1" && o.definition.join("/") === "301/1/1" : o.master === "352" && o.definition[0] === "300"));
      if (skipped && skipped.length) {
        const message = `${skipped.length} \u4E2A PLC \u89C6\u56FE\u7F3A\u5C11\u53EF\u9010\u70B9\u6838\u5BF9\u7684\u7AEF\u5B50\u6216\u5B8C\u6574\u51E0\u4F55\uFF0C\u672A\u751F\u6210\u5BF9\u5E94\u7A97\u53E3\u89C6\u56FE\u3002`;
        const views = skipped.map((v) => [v.functionType, v.variantId]);
        provenance.push({ code: "EMA_PLC_SKIPPED", message, detail: { views } });
        this.push("warning", "EMA_PLC_SKIPPED", message, { partNumber: part.part_number, views });
      }
      if (refs.deviceBox && refs.windowMacro && refs.deviceBox.views < refs.windowMacro.count - refs.windowMacro.graphicCount) {
        const message = "\u8BBE\u5907\u76D2\u8FB9\u6846\u4E0E\u539F\u59CB\u51E0\u4F55\u6216\u7AEF\u70B9\u672A\u80FD\u552F\u4E00\u5339\u914D\uFF0C\u76F8\u5173\u89C6\u56FE\u4FDD\u7559\u7ED8\u5236\u8F6E\u5ED3\u3002";
        provenance.push({ code: "DEVICE_BOX_OUTLINE", message, detail: refs.deviceBox });
        this.push("warning", "DEVICE_BOX_OUTLINE", message, { partNumber: part.part_number, ...refs.deviceBox });
      }
      if (refs.windowMacro?.graphicCount) {
        const message = `${refs.windowMacro.graphicCount} \u4E2A\u89C6\u56FE\u4EC5\u4FDD\u7559\u53EF\u89E3\u7801\u7684\u56FE\u5F62\u4E0E\u6587\u5B57\uFF0C\u672A\u521B\u5EFA\u7535\u6C14\u7AEF\u70B9\u6216\u5BFC\u7EBF\u3002\u8BF7\u6838\u5BF9\u672A\u89E3\u6790\u7684\u5E93\u7B26\u53F7\u548C\u52A8\u6001\u5B57\u6BB5\u3002`;
        provenance.push({ code: "EMA_GRAPHIC_ONLY", message, detail: refs.windowMacro });
        this.push("warning", "EMA_GRAPHIC_ONLY", message, { partNumber: part.part_number });
      }
      if (refs.windowMacro && refs.windowMacro.count > refs.windowMacro.graphicCount) {
        const message = this.standalone ? "\u72EC\u7ACB\u7A97\u53E3\u5B8F\u4FDD\u7559\u8BBE\u5907\u8FDE\u63A5\u70B9\uFF0C\u672A\u751F\u6210\u7269\u6599\u529F\u80FD\u884C\u3002" : "\u5DF2\u751F\u6210\u72EC\u7ACB\u7A97\u53E3\u5B8F\uFF0C\u672A\u7ED1\u5B9A\u6750\u6599\u4EE5\u4FDD\u7559\u529F\u80FD\u884C\u3002\u653E\u7F6E\u540E\u8BF7\u6838\u5BF9\u8FDE\u63A5\u70B9\u4EE3\u53F7\u548C\u65B9\u5411\u3002";
        provenance.push({ code: "EMA_WINDOW_MACRO", message, detail: refs.windowMacro });
        this.push("info", "EMA_WINDOW_MACRO", message, { partNumber: part.part_number, ...refs.windowMacro });
      }
      for (const note of provenance) {
        if (note.code === "MACRO_SERIES_MISMATCH") {
          this.push("warning", note.code, note.message, { partNumber: part.part_number, ...note.detail });
        }
      }
      if (this.opts.emitExtensionRemark && plan) {
        const ext = buildExtension({
          featureRows,
          plan: refs.macroRefKey ? plan : { ...plan, eligible: false },
          overrides: refs.overrides,
          // 宏来源诚实性同样进扩展备注（裁决 2：报告 + 备注两处都要）
          notes: [
            ...provenance,
            ...this.edzSymbolAttrNotes(part)
          ]
        });
        if (refs.approximateRowIds?.length)
          ext.approximateRowIds = refs.approximateRowIds;
        if (refs.functionDetails?.length)
          ext.functionDetails = refs.functionDetails;
        if (refs.describedRowIds?.length)
          ext.describedRowIds = refs.describedRowIds;
        if (refs.signalConflictRowIds?.length)
          ext.signalConflictRowIds = refs.signalConflictRowIds;
        if (refs.templateRows?.length)
          ext.templateRows = refs.templateRows;
        if (refs.accessoryRows?.length)
          ext.accessoryRows = refs.accessoryRows;
        if (refs.componentRows?.length)
          ext.componentRows = refs.componentRows;
        if (refs.ema?.length)
          ext.emaConnections = refs.ema;
        if (refs.windowMacro)
          ext.windowMacroRefKey = refs.windowMacro.refKey;
        if (this.standalone) {
          const src = part.source_data;
          ext.standaloneEma = {
            syntheticPartNumber: true,
            macroName: part.name,
            version: typeof src?.version === "string" ? src.version : void 0,
            pxfVersion: typeof src?.pxfVersion === "string" ? src.pxfVersion : void 0
          };
        }
        if (part.eplan_source)
          ext.eplanSource = part.eplan_source;
        const sourceViews = part.variants?.flatMap((v) => v.ema_view ? [{
          path: v.macro_source?.path,
          functionType: v.function_type,
          variantId: v.variant_id,
          ...v.ema_view
        }] : []);
        if (sourceViews?.length)
          ext.sourceViews = sourceViews;
        other[EXTENSION_KEY] = ext;
      }
      const catalog = catalogFields(part, !!brand?.name.trim());
      this.partReports.push(this.buildPartReport(part, refs, featureRows, provenance, catalog));
      const spec = [...catalog.ratings];
      const variant = variantId(part);
      if (variant && (catalog.variantRatings.length || this.siblingVariants.has(part)))
        spec.push("Variant: " + variant);
      spec.push(...catalog.variantRatings, ...catalog.propertyLabels);
      for (const row2 of refs.componentRows ?? []) {
        const variant2 = row2.variant ? " [variant " + row2.variant + "]" : "";
        const quantity = row2.quantity ? " \xD7 " + row2.quantity : "";
        spec.push("Component " + row2.partNumber + variant2 + quantity);
      }
      const material = {
        refKey: this.materialRef(part),
        materialNo: part.part_number || void 0,
        name: part.name || void 0,
        orderNo: part.order_number || void 0,
        model: part.type_number || void 0,
        description: part.description || void 0,
        name2: catalog.name2,
        name3: catalog.name3,
        specification: spec.join(" \xB7 ") || void 0,
        categoryPath,
        materialSourceId: ADS_MATERIAL_SOURCE_ID,
        otherAttributes: JSON.stringify(other)
      };
      if (brand) {
        material.brandName = brand.name;
        material.brandRefKey = brandKey(brand.name);
        if (brand.source_code)
          material.brandAbbreviation = brand.source_code;
      } else if (part.brand_id) {
        this.push("error", "INVALID_BRAND_REF", `\u6750\u6599 ${part.part_number} \u7684 brand_id=${part.brand_id} \u5728\u5305\u5185 brands \u4E2D\u4E0D\u5B58\u5728\uFF0C\u5DF2\u7701\u7565\u54C1\u724C`, { partNumber: part.part_number, brandId: part.brand_id });
      }
      const seriesName = catalog.hasSeriesLabel ? catalog.seriesName : this.seriesForPart(part)?.name;
      if (brand && seriesName) {
        material.seriesName = seriesName;
        material.seriesRefKey = seriesKey(brandKey(brand.name), seriesName);
      }
      if (refs.pictureRefKey)
        material.pictureRefKey = refs.pictureRefKey;
      if (refs.layoutRefKey)
        material.layoutRefKey = refs.layoutRefKey;
      if (refs.macroRefKey)
        material.macroRefKey = refs.macroRefKey;
      if (part.accessory)
        material.accessory = true;
      if (components2.length)
        material.componentGroup = true;
      return material;
    }
    /**
     * 逐部件报告：facts（得到了什么）/ losses（丢了什么）/ notes（需注意什么）。
     * 范式取自 OpenECraft `report.rs` 的 `PartFacts{items,problems}` 分离。
     */
    /**
     * 宏来源说明（report 与扩展备注共用，避免两处判定漂移）。
     *
     * - `MACRO_SYNTHESIZED`：产了宏但无厂商原理图宏（ft1/2/4）⇒ 宏是合成的，
     *   不是厂商原始放置组合，用户需知道这点。
     * - `MACRO_2D_PANEL`：仅描述 ft6 变体，不能据此排除同文件的原理图变体。
     */
    macroProvenanceNotes(part, hasMacro) {
      const out = [];
      if (hasMacro) {
        const src = (part.variants ?? []).find((v) => isSchematicMacroSource(v.function_type) && v.macro_source);
        const srcPath = src?.macro_source?.path;
        const decision = categoryFromMacroPath(srcPath);
        if (decision.basis === "synthesized") {
          out.push({
            code: "MACRO_SYNTHESIZED",
            message: "\u65E0\u5382\u5546\u539F\u7406\u56FE\u5B8F\uFF08ft1/2/4\uFF09\uFF0C\u5B8F\u7531\u529F\u80FD\u884C\u5408\u6210\uFF0C\u975E\u5382\u5546\u539F\u59CB\u653E\u7F6E\u7EC4\u5408",
            detail: { category: decision.category }
          });
        }
      }
      const ft6 = (part.variants ?? []).find((v) => v.function_type === 6 && v.symbol?.prims?.length);
      const panelPath = ft6?.macro_source?.path;
      if (panelPath) {
        out.push({
          code: "MACRO_2D_PANEL",
          message: `\u5382\u5546\u5B8F ${panelPath} \u7684 2D \u9762\u677F\u53D8\u4F53\uFF08ft6\uFF09\u4EC5\u7528\u4E8E\u5E03\u5C40\u56FE\u5F62`,
          detail: { macroPath: panelPath, functionType: 6 }
        });
      }
      const model = part.type_number?.match(/^([a-z]+)(\d+)(?:[-_.]|$)/i);
      if (model) {
        const paths = new Set(part.variants?.map((v) => v.macro_source?.path));
        for (const path of paths) {
          const family = path?.split(/[\\/]/).pop()?.match(/^([a-z]+)(\d+)(?:[-_.]|$)/i);
          if (family && family[1].toUpperCase() === model[1].toUpperCase() && family[2] !== model[2]) {
            out.push({
              code: "MACRO_SERIES_MISMATCH",
              message: `\u578B\u53F7 ${part.type_number} \u5F15\u7528\u4E0D\u540C\u7CFB\u5217\u7684\u5B8F ${path}\uFF0C\u5DF2\u4FDD\u7559\u5382\u5546\u5F15\u7528\uFF0C\u8BF7\u6838\u5BF9\u9002\u7528\u6027`,
              detail: { model: part.type_number, macroPath: path }
            });
          }
        }
      }
      return out;
    }
    /**
     * 厂商 `functiontemplate@symbol` 属性的诚实性说明（裁决 2：报告 + 扩展备注两处）。
     *
     * 这条链**尚未打通**：属性是四段 `库;?;EPLAN标准号;变量`，第三段不是 ADS 号
     * （实测 `IEC_symbol;1;1;0` 是 13/14 常开辅助 = ADS S(IEC;181)，而 IEC;1 在
     * ADS 762 条表里不存在）。当前仍走功能定义 + 极数推断，原值在此留证。
     * 详见 `symbol-number.ts` 头部三方案权衡。
     */
    edzSymbolAttrNotes(part) {
      const raws = [
        ...new Set((part.features ?? []).map((f) => String(f.properties?.symbol ?? "").trim()).filter((s) => s !== ""))
      ];
      if (!raws.length)
        return [];
      const parsed = raws.map((r) => parseEdzSymbolAttr(r)).filter(Boolean);
      return [
        {
          code: "SYMBOL_ATTR_UNRESOLVED",
          message: `\u5382\u5546\u6A21\u677F\u7ED9\u4E86 ${raws.length} \u4E2A symbol \u5C5E\u6027\uFF08${raws.join(" / ")}\uFF09\uFF0C\u683C\u5F0F\u4E3A\u56DB\u6BB5 \u5E93;?;EPLAN\u6807\u51C6\u53F7;\u53D8\u91CF\uFF0C\u5176\u53F7\u975E ADS \u5E73\u53F0\u5E8F\u53F7\uFF0C\u65E0\u6743\u5A01\u6620\u5C04\u53EF\u7528\uFF1B\u7B26\u53F7\u4ECD\u7531\u529F\u80FD\u5B9A\u4E49 + \u6781\u6570\u63A8\u65AD\uFF0C\u539F\u503C\u5DF2\u7559\u8BC1`,
          detail: {
            raws,
            // 第二段含义未确证，原样带出不解释
            segment2: [...new Set(parsed.map((p) => p.segment2))],
            eplanNumbers: parsed.map((p) => p.eplanNumber),
            wellFormed: parsed.every((p) => p.wellFormed)
          }
        }
      ];
    }
    buildPartReport(part, refs, featureRows, provenance, catalog) {
      const plan = refs.macroPlan;
      const hasMacro = !!refs.macroRefKey;
      const losses = [];
      const notes = [];
      if (hasMacro && plan) {
        for (const row2 of featureRows) {
          const lost = extractLostFields(row2);
          for (const [field, value] of Object.entries(lost)) {
            losses.push({
              kind: "feature-field",
              field,
              message: `\u529F\u80FD\u884C ${row2.id} \u7684 ${field} \u5728\u5B8F\u8DEF\u5F84\u4E0B\u4E0D\u5BFC\u5165\uFF08\u539F\u503C\u5DF2\u5B58\u6269\u5C55\u5907\u6CE8\uFF09`,
              value
            });
          }
        }
        for (const r of plan.rows) {
          if (r.pins == null && r.sourcePins.length) {
            losses.push({
              kind: "pin",
              field: "linkPointIndex",
              message: `\u529F\u80FD\u300C${r.featureDefinition}\u300D\u7528\u7B26\u53F7 ${r.symbol.symbolName} \u7684\u7CFB\u7EDF\u9ED8\u8BA4\u4EE3\u53F7\uFF0CEDZ \u539F\u503C\u4E0D\u751F\u6548`,
              value: r.sourcePins
            });
          }
        }
        notes.push(...plan.rows.flatMap((r) => r.notes));
      } else if (plan && !plan.eligible) {
        notes.push(...plan.blockers);
      }
      for (const o of refs.overrides ?? []) {
        notes.push({
          code: "NAME_OVERRIDE",
          message: `${o.field}: ${JSON.stringify(o.from)} \u2192 ${JSON.stringify(o.to)}\uFF08${o.reason}\uFF09`,
          detail: { ...o }
        });
      }
      notes.push(...provenance);
      notes.push(...this.edzSymbolAttrNotes(part));
      const schematic = (part.variants ?? []).filter((v) => isSchematicMacroSource(v.function_type));
      const source = part.eplan_source;
      const plcViews = refs.ema?.filter((v) => v.plcKind) ?? [];
      const plcPins = plcViews.flatMap((v) => v.windowPins ?? []);
      const sourceAttributes = (source?.part.attributes.length ?? 0) + (source?.variant?.attributes.length ?? 0);
      return {
        materialNo: part.part_number || part.id,
        name: part.name || void 0,
        facts: {
          macro: hasMacro,
          sourceAttributeCount: sourceAttributes,
          ...plcViews.length && {
            plcViewCount: plcViews.length,
            plcBoxCount: plcViews.reduce((n2, v) => n2 + (v.plcBoxCount ?? 0), 0),
            plcNativeBoxCount: plcViews.flatMap((v) => v.plcFrames ?? []).filter((f) => f.native).length,
            plcChannelCount: plcPins.filter((l) => l.plc?.channel != null).length,
            plcAdaptedBaseCount: plcViews.flatMap((v) => v.plcFrames ?? []).filter((f) => f.adaptedBase).length,
            plcNativeAddressCount: plcPins.filter((l) => l.plc?.nativeCode != null).length,
            plcAddressCount: plcPins.filter((l) => l.plc?.address).length,
            plcAddressConflictCount: plcPins.filter((l) => l.plc?.conflict).length,
            plcPinCount: plcPins.length,
            plcMappedRowCount: plcPins.filter((l) => l.featureRowId != null).length,
            plcNetworkPinCount: plcPins.filter((l) => l.symbolName === "NWB1CPPOJIC").length,
            plcHiddenPinCount: plcViews.filter((v) => v.hiddenPlcPin != null).length
          },
          schematicViewCount: schematic.length,
          source3DViewCount: part.variants?.filter((v) => v.function_type === 10).length ?? 0,
          decodedPinCount: schematic.reduce((n2, v) => n2 + (v.symbol?.pins?.length ?? 0), 0),
          multilinePrimCount: schematic.reduce((n2, v) => n2 + (v.function_type === 1 ? v.symbol?.prims?.length ?? 0 : 0), 0),
          renderedPrimCount: refs.renderedPrimCount ?? 0,
          graphicOnlyCount: refs.windowMacro?.graphicCount ?? 0,
          ...refs.approximateRowIds?.length && { approximateRowCount: refs.approximateRowIds.length },
          ...refs.describedRowIds?.length && { describedRowCount: refs.describedRowIds.length },
          ...refs.signalConflictRowIds?.length && { signalConflictRowCount: refs.signalConflictRowIds.length },
          ...refs.ema?.length && {
            emaDescriptionCount: refs.emaDescriptionCount,
            recoveredReferenceCount: refs.ema.reduce((n2, v) => n2 + (v.libraryAnchors?.filter((a) => a.applied).length ?? 0), 0),
            unresolvedReferenceCount: refs.ema.reduce((n2, v) => n2 + (v.unresolved?.length ?? 0), 0),
            unnamedAnchorCount: refs.ema.reduce((n2, v) => n2 + v.pins.filter((p) => p.unnamed).length, 0),
            groupedPortCount: refs.ema.reduce((n2, v) => n2 + (v.groupedPorts?.length ?? 0), 0),
            candidateSegmentCount: refs.ema.reduce((n2, v) => n2 + (v.topology?.candidates.length ?? 0), 0),
            candidateRouteCount: refs.ema.reduce((n2, v) => n2 + (v.topology?.routes?.length ?? 0), 0),
            untracedSegmentCount: refs.ema.reduce((n2, v) => n2 + (v.topology?.untraced?.reduce((m, group) => m + group.segments.length, 0) ?? 0), 0),
            routePinRowCount: refs.ema.reduce((n2, v) => n2 + v.pins.filter((p) => p.featureRowId != null).length, 0),
            blockedSegmentCount: refs.ema.reduce((n2, v) => n2 + (v.topology?.blocked.length ?? 0), 0),
            addressedTransferCount: refs.ema.reduce((n2, v) => n2 + (v.topology?.transferPins.length ?? 0), 0),
            logicRowCount: refs.ema.reduce((n2, v) => n2 + (v.objects?.reduce((m, o) => m + (o.logic?.rows.length ?? 0), 0) ?? 0), 0),
            dualPointCount: refs.ema.reduce((n2, v) => n2 + (v.windowPins?.filter((p) => p.symbolName === "DCP2" && v.pins[p.pin].slot === 1).length ?? 0), 0),
            foldedPointCount: refs.ema.reduce((n2, v) => n2 + (v.foldedPins?.length ?? 0), 0),
            wireIssues: refs.ema.flatMap((v) => v.wireIssues ?? []),
            nativeJunctionCount: refs.ema.reduce((n2, v) => n2 + (v.nativeJunctions?.length ?? 0), 0),
            sharedSegmentCount: refs.ema.reduce((n2, v) => {
              const seen = /* @__PURE__ */ new Set(), shared = /* @__PURE__ */ new Set();
              for (const r of v.topology?.routes ?? [])
                for (const i of r.segments) {
                  if (seen.has(i))
                    shared.add(i);
                  seen.add(i);
                }
              return n2 + shared.size;
            }, 0),
            nativeWireCount: refs.ema.reduce((n2, v) => n2 + (v.nativeWires?.length ?? 0), 0),
            windowPinCount: refs.ema.reduce((n2, v) => n2 + (v.windowPins?.length ?? 0), 0),
            uniqueWindowRowCount: refs.ema.reduce((n2, v) => n2 + (v.windowPins?.filter((p) => p.featureRowId !== void 0).length ?? 0), 0),
            peGroupMatchCount: refs.ema.reduce((n2, v) => n2 + (v.windowPins?.filter((p) => p.peGroup).length ?? 0), 0),
            junctionCount: refs.ema.reduce((n2, v) => n2 + (v.connections?.junctions?.length ?? 0), 0),
            bridgeCount: refs.ema.reduce((n2, v) => n2 + v.bridges.length + (v.devices?.reduce((m, d) => m + d.bridges.length, 0) ?? 0), 0),
            markerCount: refs.ema.reduce((n2, v) => n2 + (v.markers?.length ?? 0), 0),
            transferCount: refs.ema.reduce((n2, v) => n2 + (v.transfers?.length ?? 0), 0)
          },
          ...refs.windowMacro && { windowMacroVariantCount: refs.windowMacro.count },
          macroRowCount: hasMacro ? plan?.rows.length ?? 0 : 0,
          symbolCount: refs.symbolCount ?? 0,
          layoutCount: refs.layoutRefKey ? 1 : 0,
          layoutVariantCount: refs.layoutVariantCount ?? 0,
          pictureCount: refs.pictureRefKey ? 1 : 0,
          featureRowCount: featureRows.length,
          componentCount: refs.componentRows?.length ?? 0,
          componentQuantityCount: refs.componentRows?.filter((r) => r.quantity).length ?? 0,
          unresolvedComponentCount: refs.componentRows?.filter((r) => !r.resolved).length ?? 0,
          ...part.eplan_source && {
            nestedPropertyCount: catalog.propertyCount,
            propertyLabelCount: catalog.propertyLabels.length,
            descriptionEntryCount: catalog.descriptionEntries,
            sourceTemplateCount: part.eplan_source.variant?.function_templates.length || part.eplan_source.part.function_templates.length,
            mappedTemplateCount: refs.templateRows?.length || part.features.some((f) => f.feature_type === "function-template") ? featureRows.filter((row2) => row2.featureDefinition || row2.symbolName && row2.symbolLibraryName).length : 0,
            parsedTemplateCount: part.features.filter((f) => f.feature_type === "function-template" || f.feature_type === "terminal").length + (source?.device_boxes?.length ?? 0) + (refs.additionalTemplates ?? 0),
            deviceBoxTemplateCount: source?.device_boxes?.length ?? 0,
            nativeDeviceBoxCount: refs.deviceBox?.primary ? 1 : 0,
            nativeDeviceBoxViewCount: refs.deviceBox?.views ?? 0,
            noteFieldCount: source?.note_fields?.length ?? 0,
            seriesFromNoteCount: catalog.seriesName ? 1 : 0,
            specificationValueCount: catalog.ratings.length + catalog.variantRatings.length + catalog.propertyLabels.length,
            variantValueCount: catalog.variantRatings.length,
            originalPicture: refs.originalPicture,
            accessoryPositionCount: refs.accessoryRows?.length ?? 0,
            externalAccessoryCount: refs.accessoryRows?.filter((r) => !r.resolved).length ?? 0,
            sourcePreserved: this.opts.emitExtensionRemark && !!plan
          },
          macroSymbols: hasMacro ? [...new Set((plan?.rows ?? []).map((r) => r.symbol.symbolName))] : []
        },
        losses,
        notes
      };
    }
    /** 没有明确的系列标签时，沿用引擎给出的品牌系列与部件号匹配。 */
    seriesForPart(part) {
      const list = this.seriesByBrand.get(part.brand_id) ?? [];
      if (!list.length)
        return null;
      const no2 = (part.part_number || "").toUpperCase();
      return list.find((s) => no2.includes(s.name.toUpperCase())) ?? null;
    }
    buildAttributes(part) {
      const attrs = {};
      for (const a of part.attributes) {
        if (!ATTR_KEYS.has(a.key))
          continue;
        this.applyAttr(attrs, a);
      }
      if (attrs.spaceRequirement == null) {
        const w = attrs.width;
        const h = attrs.height;
        if (typeof w === "number" && typeof h === "number")
          attrs.spaceRequirement = w * h;
      }
      return attrs;
    }
    applyAttr(attrs, a) {
      const raw = String(a.value ?? "").trim();
      if (!raw)
        return;
      if (a.key === "externalPlacement") {
        attrs.externalPlacement = /^(true|1|是|yes)$/i.test(raw);
        return;
      }
      if (NUMERIC_ATTRS.has(a.key)) {
        const v = Number.parseFloat(raw);
        if (Number.isFinite(v))
          attrs[a.key] = v;
        else
          this.push("info", "ATTR_NOT_NUMERIC", `\u5C5E\u6027 ${a.key}="${raw}" \u975E\u6570\u503C\uFF0C\u5DF2\u8DF3\u8FC7`);
        return;
      }
      ;
      attrs[a.key] = raw;
    }
    /**
     * 功能行。
     *
     * 每个 `function-template` 功能产一行；`connection-point` 功能**不单独产行**
     * （它们是同一功能模板下的物理连接点，代号汇总进 `linkPointIndex`）。
     *
     * `linkPointIndex` 用 pins 串（空格分隔），对齐网格「连接点代号」列。
     */
    buildFeatures(part, refs = {}, points = templateTargets(part), indices, ports = []) {
      if (this.standalone)
        return [];
      const templates = part.features.filter((f) => f.feature_type === "function-template");
      const rows = [];
      const text = [part.name, part.description, part.type_number, part.part_number].filter(Boolean).join(" ");
      const cable = cableTemplates(part, templates);
      const group = cable ?? (!templates.length && !ports.length ? connectorTemplates(part) : void 0);
      if (group) {
        if (!group.length) {
          const kind = cable ? "\u7535\u7F06\u5B9A\u4E49\u548C\u82AF\u7EBF" : "\u63D2\u5934\u5B9A\u4E49\u548C\u63D2\u9488";
          this.push("warning", "FEATURE_UNMAPPED", `\u90E8\u4EF6 ${part.part_number} \u7684${kind}\u6A21\u677F\u7F3A\u5931\u6216\u4E0D\u4E00\u81F4\uFF0C\u672A\u63A8\u65AD\u529F\u80FD\u884C`, { partNumber: part.part_number, variant: variantId(part) });
          return [];
        }
        refs.additionalTemplates = group.length - templates.length;
        refs.templateRows = group.map((_, templateIndex) => ({ templateIndex, rowId: templateIndex + 1 }));
        for (const { row: row2, target } of group) {
          if (target)
            this.registerFeature(target);
          rows.push(row2);
        }
        return rows;
      }
      if (!templates.length && !ports.length) {
        const source = part.eplan_source;
        if (this.siblingVariants.has(part) && source?.variant && !source.variant.function_templates.length && !source.part.function_templates.length && this.partsById.get(part.id)?.some((p) => connectorTemplates(p)?.length))
          return [];
        const synthesized = this.synthesizeFeatures(part, text);
        if (synthesized.length) {
          this.push("info", "FEATURE_SYNTHESIZED", `\u90E8\u4EF6 ${part.part_number} \u65E0\u529F\u80FD\u6A21\u677F\uFF0C\u6309\u540D\u79F0\u58F0\u660E\u8865 ${synthesized.length} \u6761\u529F\u80FD\u884C`, { partNumber: part.part_number, rows: synthesized.length });
          return synthesized;
        }
        this.push("info", "NO_FEATURE_TEMPLATE", `\u90E8\u4EF6 ${part.part_number} \u65E0\u529F\u80FD\u6A21\u677F\u4E14\u540D\u79F0\u65E0\u89E6\u70B9\u58F0\u660E\uFF0C\u672A\u4EA7\u529F\u80FD\u884C`);
        return rows;
      }
      let nextPort = 0;
      const insertPortsBefore = (index) => {
        while (nextPort < ports.length && ports[nextPort].index < index) {
          const port = ports[nextPort++];
          this.registerFeature(switchPort);
          const rowId = rows.length + 1;
          rows.push({ ...port.row, id: rowId });
          (refs.templateRows ?? (refs.templateRows = [])).push({ templateIndex: port.index, rowId });
        }
      };
      templates.forEach((f, i) => {
        const templateIndex = indices?.get(f);
        if (templateIndex != null)
          insertPortsBefore(templateIndex);
        const point = points.get(f);
        if (point?.placeholder)
          return;
        const pins = point?.labels ?? (f.pins?.length ? f.pins : this.pinsFromProperties(f)).flatMap((pin) => pin.split("\xB6")).filter(Boolean);
        const kind = f.properties?.kind || void 0;
        const inferred = point ? { ...point, via: "eplan" } : inferFeature({
          text: `${text} ${f.name}`,
          poleCount: poleCountFromPins(pins),
          kind,
          pins
        });
        if (!inferred.target) {
          if (!this.opts.allowUnmappedFeatures) {
            this.push("warning", "FEATURE_UNMAPPED", `\u90E8\u4EF6 ${part.part_number} \u529F\u80FD\u300C${f.name}\u300D(kind=${kind ?? "-"}) \u65E0\u552F\u4E00\u540D\u7CFB\u7EDF\u529F\u80FD\u5B9A\u4E49\uFF0C\u5DF2\u8DF3\u8FC7\u8BE5\u529F\u80FD\u884C`, { partNumber: part.part_number, kind, pins });
            return;
          }
        }
        const target = inferred.target;
        if (target && !point?.dualSymbol) {
          this.featureTargets.set(target.featureDefinition, target);
          this.registerFeature(target);
          if (inferred.approximate) {
            ;
            (refs.approximateRowIds ?? (refs.approximateRowIds = [])).push(rows.length + 1);
            this.push("warning", "FEATURE_APPROX", `\u90E8\u4EF6 ${part.part_number} \u529F\u80FD\u300C${f.name}\u300D\u8FD1\u4F3C\u6620\u5C04\u5230\u300C${target.featureDefinition}\u300D\uFF0C\u5BFC\u5165\u524D\u8BF7\u786E\u8BA4`, { partNumber: part.part_number, via: inferred.via, target: target.featureDefinition });
          }
        }
        const row2 = {
          id: rows.length + 1,
          linkPointIndex: pins.length ? pins.join(" ") : null,
          linkPointDesc: point?.description || this.descFromPins(part, pins),
          // A pinless box template may have been omitted. Its first pin is not the box.
          isMainFunction: !point?.connection && (f.is_main === true || i === 0 && !templates.some((x) => x.is_main))
        };
        if (point?.plug)
          row2.plugLocationAuto = point.plug;
        if (point?.featureDesc)
          row2.featureDesc = point.featureDesc;
        if (point?.dualSymbol) {
          row2.symbolLibraryName = "SPECIAL";
          row2.symbolName = "DCP2";
        } else if (target) {
          row2.featureDefinition = target.featureDefinition;
          if (target.symbolName && target.symbolLibraryName) {
            row2.symbolName = target.symbolName;
            row2.symbolLibraryName = target.symbolLibraryName;
          }
        }
        for (const [k, v] of Object.entries(f.properties ?? {})) {
          if (FEATURE_PASSTHROUGH.has(k) && v != null && v !== "") {
            ;
            row2[k] = String(v);
          }
        }
        if (templateIndex != null) {
          const link = { templateIndex, rowId: rows.length + 1 };
          (refs.templateRows ?? (refs.templateRows = [])).push(link);
          if (point?.detail)
            (refs.functionDetails ?? (refs.functionDetails = [])).push({ ...link, ...point.detail });
        }
        rows.push(row2);
      });
      insertPortsBefore(Infinity);
      return rows;
    }
    pinsFromProperties(f) {
      const s = f.properties?.pins;
      return s ? String(s).split(/\s+/).filter(Boolean) : [];
    }
    /**
     * 无功能模板时补功能行，两条路径：
     *
     * 1. **厂商明示触点构成**（`1NO+1NC` / `2NO` / `2NC`）——按 EPLAN 惯例生成
     *    标准代号（NO → 13/14、23/24…；NC → 21/22、31/32…），逐组落常开/常闭。
     *    代号非 EDZ 原值，记 `FEATURE_PINS_SYNTHESIZED` 警告。
     * 2. **无触点声明但名称可判类别**（分励/欠电压/过电压脱扣器、汇流排、机械件）——
     *    走 `inferFeature` 的关键词表落系统功能定义，**不造连接点代号**
     *    （EDZ 无该数据，凭空编号会误导接线）。
     *
     * 两条都不成立才放弃（宁可少一行，不可让整包导入 throw）。
     */
    synthesizeFeatures(part, text) {
      const decl = [part.name, part.description, part.type_number].map((s) => declaredContacts(s ?? "")).find((d) => d != null) ?? null;
      if (!decl)
        return this.synthesizeByKeyword(part, text);
      const text2 = part.name || part.description || "";
      const groups = auxPinGroups(decl);
      const rows = [];
      groups.forEach((pins, i) => {
        const inferred = inferFeature({ text: text2, poleCount: 1, pins });
        if (!inferred.target)
          return;
        const target = inferred.target;
        this.registerFeature(target);
        const row2 = {
          id: rows.length + 1,
          linkPointIndex: pins.join(" "),
          linkPointDesc: this.descFromPins(part, pins),
          isMainFunction: i === 0,
          featureDefinition: target.featureDefinition
        };
        if (target.symbolName && target.symbolLibraryName) {
          row2.symbolName = target.symbolName;
          row2.symbolLibraryName = target.symbolLibraryName;
        }
        rows.push(row2);
      });
      if (rows.length) {
        this.push("warning", "FEATURE_PINS_SYNTHESIZED", `\u90E8\u4EF6 ${part.part_number} \u8FDE\u63A5\u70B9\u4EE3\u53F7\u6309\u540D\u79F0\u58F0\u660E\uFF08${decl.no}NO+${decl.nc}NC\uFF09\u63A8\u5BFC\uFF0C\u975E EDZ \u539F\u503C\uFF0C\u5BFC\u5165\u524D\u8BF7\u6838\u5BF9`, { partNumber: part.part_number, declared: `${decl.no}NO+${decl.nc}NC` });
      }
      return rows;
    }
    /**
     * 无触点声明时按名称类别补**一条**功能行。
     *
     * 只写 `featureDefinition`（+ 成对符号名），**不写 linkPointIndex**：
     * EDZ 对这类附件既无功能模板也无连接点，代号无从得知。
     * 近似映射（`approximate`）记 `FEATURE_APPROX`，由用户导入前确认。
     */
    synthesizeByKeyword(part, text) {
      const inferred = inferFeature({ text, poleCount: 0 });
      const target = inferred.target;
      if (!target)
        return [];
      this.featureTargets.set(target.featureDefinition, target);
      this.registerFeature(target);
      const row2 = {
        id: 1,
        linkPointIndex: null,
        linkPointDesc: "",
        isMainFunction: true,
        featureDefinition: target.featureDefinition
      };
      if (target.symbolName && target.symbolLibraryName) {
        row2.symbolName = target.symbolName;
        row2.symbolLibraryName = target.symbolLibraryName;
      }
      this.push("info", "FEATURE_BY_NAME", `\u90E8\u4EF6 ${part.part_number} \u65E0\u529F\u80FD\u6A21\u677F\u4E0E\u8FDE\u63A5\u70B9\uFF0C\u6309\u540D\u79F0\u7C7B\u522B\u843D\u300C${target.featureDefinition}\u300D\uFF0C\u672A\u5199\u8FDE\u63A5\u70B9\u4EE3\u53F7`, { partNumber: part.part_number, target: target.featureDefinition, via: inferred.via });
      if (inferred.approximate) {
        this.push("warning", "FEATURE_APPROX", `\u90E8\u4EF6 ${part.part_number} \u540D\u79F0\u7C7B\u522B\u8FD1\u4F3C\u6620\u5C04\u5230\u300C${target.featureDefinition}\u300D\uFF0C\u5BFC\u5165\u524D\u8BF7\u786E\u8BA4`, { partNumber: part.part_number, via: inferred.via, target: target.featureDefinition });
      }
      return [row2];
    }
    /** 连接点描述：汇总该功能 pins 的接线能力（截面积 / 根数） */
    descFromPins(part, pins) {
      const cps = (part.connection_points ?? []).filter((c) => pins.includes(c.pin));
      if (!cps.length)
        return "";
      const uniq = /* @__PURE__ */ new Map();
      for (const c of cps) {
        const parts = [];
        if (c.min_cross_section != null && c.max_cross_section != null) {
          parts.push(`${c.min_cross_section}-${c.max_cross_section} mm\xB2`);
        }
        if (c.max_wires != null)
          parts.push(`\u6700\u591A ${c.max_wires} \u6839`);
        if (parts.length)
          uniq.set(c.pin, parts.join("\uFF0C"));
      }
      return [...uniq.entries()].map(([pin, d]) => `${pin}: ${d}`).join("; ");
    }
    // Identical order numbers can identify several XML variants. Only the
    // package key is qualified. Never invent an order or material number.
    materialRef(part) {
      return materialKey(part.part_number, part.id, this.siblingVariants.get(part));
    }
    buildRelatedItems(part, kind, refs) {
      const out = [];
      for (const rel of part.relationships ?? []) {
        if (rel.relationship_type !== kind)
          continue;
        const props = rel.properties;
        const fromXml = kind === "accessory" ? props?.source === "accessoryposition" : ["assemblyposition", "componentposition"].includes(props?.source?.toLowerCase());
        const candidates = (this.partsById.get(rel.target_part_id) ?? []).filter((p) => !fromXml || p.source_number === props.partNumber && (!props.variant || variantId(p) === props.variant));
        const target = candidates.length === 1 ? candidates[0] : void 0;
        const no2 = target?.part_number || props?.partNumber;
        if (!no2?.trim()) {
          this.push("info", "REL_UNRESOLVED", `\u90E8\u4EF6 ${part.part_number} \u7684 ${kind} \u76EE\u6807 ${rel.target_part_id} \u65E0\u7269\u6599\u53F7\uFF0C\u5DF2\u8DF3\u8FC7`);
          continue;
        }
        const clientId = kind + (out.length + 1);
        out.push({ materialNo: no2, clientId });
        const link = { clientId, resolved: !!target, ...target && { targetRefKey: this.materialRef(target) } };
        const scope = props?.scope;
        const position = fromXml && (scope === "part" || scope === "variant") ? { scope, sourceIndex: Number(props.sourceIndex) } : void 0;
        if (kind === "component") {
          refs.componentRows ?? (refs.componentRows = []);
          refs.componentRows.push({
            ...link,
            ...position,
            partNumber: props?.partNumber || no2,
            variant: props?.variant,
            quantity: props?.quantity
          });
        } else if (position) {
          refs.accessoryRows ?? (refs.accessoryRows = []);
          refs.accessoryRows.push({ ...link, ...position });
        }
      }
      return out;
    }
    /** 部件主功能对应的系统功能定义（供符号 featurePath） */
    resolvePartFeature(part) {
      const main = part.features.find((f) => f.feature_type === "function-template" && f.is_main) ?? part.features.find((f) => f.feature_type === "function-template");
      if (!main)
        return null;
      const pins = main.pins?.length ? main.pins : this.pinsFromProperties(main);
      const text = [part.name, part.description, part.type_number, part.part_number, main.name].filter(Boolean).join(" ");
      return inferFeature({
        text,
        poleCount: poleCountFromPins(pins),
        kind: main.properties?.kind
      }).target;
    }
    registerFeature(target) {
      const key3 = `${target.featurePath.join("/")}::${target.featureDefinition}`;
      if (this.features.has(key3))
        return;
      const seq = this.seq.alloc("feature", target.featurePath, target.featureDefinition);
      this.features.set(key3, {
        refKey: featureKey(target.featurePath, target.featureDefinition, seq),
        name: target.featureDefinition,
        featurePath: target.featurePath
      });
    }
    /* ---------------------------------------------------------------- *
     * 校验
     * ---------------------------------------------------------------- */
    validateReferences(pkg) {
      const brands = new Set(pkg.resources.brands.map((b) => b.refKey));
      const series = new Set(pkg.resources.brands.flatMap((b) => b.series.map((s) => s.refKey)));
      const pictures = new Map(pkg.resources.pictures.map((p) => [p.refKey, p]));
      const layouts = new Map(pkg.resources.layouts.map((l) => [l.refKey, l]));
      const macros = new Map(pkg.resources.macros.map((x) => [x.refKey, x]));
      for (const m of pkg.materials) {
        if (m.brandRefKey && !brands.has(m.brandRefKey)) {
          this.push("error", "INVALID_BRAND_REF", `\u6750\u6599 ${m.materialNo} \u5F15\u7528\u4E0D\u5B58\u5728\u7684\u54C1\u724C ${m.brandRefKey}`);
        }
        if (m.seriesRefKey && !series.has(m.seriesRefKey)) {
          this.push("error", "INVALID_SERIES_REF", `\u6750\u6599 ${m.materialNo} \u5F15\u7528\u4E0D\u5B58\u5728\u7684\u7CFB\u5217 ${m.seriesRefKey}`);
        }
        if (m.pictureRefKey) {
          const p = pictures.get(m.pictureRefKey);
          if (!p?.name?.trim()) {
            this.push("error", "INVALID_PICTURE_REF", `\u6750\u6599 ${m.materialNo} \u4E3B\u56FE ref=${m.pictureRefKey} \u672A\u89E3\u6790\u5230\u540D\u79F0`);
          }
        }
        if (m.layoutRefKey) {
          const l = layouts.get(m.layoutRefKey);
          if (!l?.name?.trim()) {
            this.push("error", "INVALID_LAYOUT_REF", `\u6750\u6599 ${m.materialNo} \u5E03\u5C40 ref=${m.layoutRefKey} \u7F3A\u5C11\u540D\u79F0`);
          }
        }
        if (m.macroRefKey) {
          const x = macros.get(m.macroRefKey);
          if (!x?.name?.trim()) {
            this.push("error", "INVALID_MACRO_REF", `\u6750\u6599 ${m.materialNo} \u5B8F ref=${m.macroRefKey} \u7F3A\u5C11\u540D\u79F0`);
          } else if (!x.variants?.length) {
            this.push("error", "MACRO_NO_VARIANT", `\u6750\u6599 ${m.materialNo} \u5B8F ${x.name} \u65E0\u53D8\u4F53`);
          }
        }
      }
      const seen = /* @__PURE__ */ new Set();
      for (const list of [pkg.materials, pkg.resources.pictures, pkg.resources.layouts, pkg.resources.macros, pkg.resources.symbols, pkg.resources.features]) {
        for (const item of list) {
          if (seen.has(item.refKey)) {
            this.push("error", "DUP_REFKEY", `refKey \u91CD\u590D: ${item.refKey}`);
          }
          seen.add(item.refKey);
        }
      }
    }
    push(severity, code, message, context) {
      this.diagnostics.push({ severity, code, message, ...context ? { context } : {} });
    }
  };
  function variantName(i) {
    return String.fromCharCode(65 + i % 26);
  }
  function mapToAdsWithDiagnostics(pkg, options) {
    const mapper = new AdsMapper(options);
    const out = mapper.mapToAds(pkg);
    return { pkg: out, diagnostics: mapper.getDiagnostics() };
  }
  function mapToAds(pkg, options) {
    return mapToAdsWithDiagnostics(pkg, options).pkg;
  }

  // node_modules/.pnpm/pako@2.2.0/node_modules/pako/dist/pako.esm.mjs
  var Z_FIXED$1 = 4;
  var Z_BINARY = 0;
  var Z_TEXT = 1;
  var Z_UNKNOWN$1 = 2;
  function zero$1(buf) {
    let len = buf.length;
    while (--len >= 0) {
      buf[len] = 0;
    }
  }
  var STORED_BLOCK = 0;
  var STATIC_TREES = 1;
  var DYN_TREES = 2;
  var MIN_MATCH$1 = 3;
  var MAX_MATCH$1 = 258;
  var LENGTH_CODES$1 = 29;
  var LITERALS$1 = 256;
  var L_CODES$1 = LITERALS$1 + 1 + LENGTH_CODES$1;
  var D_CODES$1 = 30;
  var BL_CODES$1 = 19;
  var HEAP_SIZE$1 = 2 * L_CODES$1 + 1;
  var MAX_BITS$1 = 15;
  var Buf_size = 16;
  var MAX_BL_BITS = 7;
  var END_BLOCK = 256;
  var REP_3_6 = 16;
  var REPZ_3_10 = 17;
  var REPZ_11_138 = 18;
  var extra_lbits = (
    /* extra bits for each length code */
    new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0])
  );
  var extra_dbits = (
    /* extra bits for each distance code */
    new Uint8Array([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13])
  );
  var extra_blbits = (
    /* extra bits for each bit length code */
    new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7])
  );
  var bl_order = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var DIST_CODE_LEN = 512;
  var static_ltree = new Array((L_CODES$1 + 2) * 2);
  zero$1(static_ltree);
  var static_dtree = new Array(D_CODES$1 * 2);
  zero$1(static_dtree);
  var _dist_code = new Array(DIST_CODE_LEN);
  zero$1(_dist_code);
  var _length_code = new Array(MAX_MATCH$1 - MIN_MATCH$1 + 1);
  zero$1(_length_code);
  var base_length = new Array(LENGTH_CODES$1);
  zero$1(base_length);
  var base_dist = new Array(D_CODES$1);
  zero$1(base_dist);
  function StaticTreeDesc(static_tree, extra_bits, extra_base, elems, max_length) {
    this.static_tree = static_tree;
    this.extra_bits = extra_bits;
    this.extra_base = extra_base;
    this.elems = elems;
    this.max_length = max_length;
    this.has_stree = static_tree && static_tree.length;
  }
  var static_l_desc;
  var static_d_desc;
  var static_bl_desc;
  function TreeDesc(dyn_tree, stat_desc) {
    this.dyn_tree = dyn_tree;
    this.max_code = 0;
    this.stat_desc = stat_desc;
  }
  var d_code = (dist) => {
    return dist < 256 ? _dist_code[dist] : _dist_code[256 + (dist >>> 7)];
  };
  var put_short = (s, w) => {
    s.pending_buf[s.pending++] = w & 255;
    s.pending_buf[s.pending++] = w >>> 8 & 255;
  };
  var send_bits = (s, value, length) => {
    if (s.bi_valid > Buf_size - length) {
      s.bi_buf |= value << s.bi_valid & 65535;
      put_short(s, s.bi_buf);
      s.bi_buf = value >> Buf_size - s.bi_valid;
      s.bi_valid += length - Buf_size;
    } else {
      s.bi_buf |= value << s.bi_valid & 65535;
      s.bi_valid += length;
    }
  };
  var send_code = (s, c, tree) => {
    send_bits(
      s,
      tree[c * 2],
      tree[c * 2 + 1]
      /*.Len*/
    );
  };
  var bi_reverse = (code, len) => {
    let res = 0;
    do {
      res |= code & 1;
      code >>>= 1;
      res <<= 1;
    } while (--len > 0);
    return res >>> 1;
  };
  var bi_flush = (s) => {
    if (s.bi_valid === 16) {
      put_short(s, s.bi_buf);
      s.bi_buf = 0;
      s.bi_valid = 0;
    } else if (s.bi_valid >= 8) {
      s.pending_buf[s.pending++] = s.bi_buf & 255;
      s.bi_buf >>= 8;
      s.bi_valid -= 8;
    }
  };
  var gen_bitlen = (s, desc) => {
    const tree = desc.dyn_tree;
    const max_code = desc.max_code;
    const stree = desc.stat_desc.static_tree;
    const has_stree = desc.stat_desc.has_stree;
    const extra = desc.stat_desc.extra_bits;
    const base2 = desc.stat_desc.extra_base;
    const max_length = desc.stat_desc.max_length;
    let h;
    let n2, m;
    let bits;
    let xbits;
    let f;
    let overflow = 0;
    for (bits = 0; bits <= MAX_BITS$1; bits++) {
      s.bl_count[bits] = 0;
    }
    tree[s.heap[s.heap_max] * 2 + 1] = 0;
    for (h = s.heap_max + 1; h < HEAP_SIZE$1; h++) {
      n2 = s.heap[h];
      bits = tree[tree[n2 * 2 + 1] * 2 + 1] + 1;
      if (bits > max_length) {
        bits = max_length;
        overflow++;
      }
      tree[n2 * 2 + 1] = bits;
      if (n2 > max_code) {
        continue;
      }
      s.bl_count[bits]++;
      xbits = 0;
      if (n2 >= base2) {
        xbits = extra[n2 - base2];
      }
      f = tree[n2 * 2];
      s.opt_len += f * (bits + xbits);
      if (has_stree) {
        s.static_len += f * (stree[n2 * 2 + 1] + xbits);
      }
    }
    if (overflow === 0) {
      return;
    }
    do {
      bits = max_length - 1;
      while (s.bl_count[bits] === 0) {
        bits--;
      }
      s.bl_count[bits]--;
      s.bl_count[bits + 1] += 2;
      s.bl_count[max_length]--;
      overflow -= 2;
    } while (overflow > 0);
    for (bits = max_length; bits !== 0; bits--) {
      n2 = s.bl_count[bits];
      while (n2 !== 0) {
        m = s.heap[--h];
        if (m > max_code) {
          continue;
        }
        if (tree[m * 2 + 1] !== bits) {
          s.opt_len += (bits - tree[m * 2 + 1]) * tree[m * 2];
          tree[m * 2 + 1] = bits;
        }
        n2--;
      }
    }
  };
  var gen_codes = (tree, max_code, bl_count) => {
    const next_code = new Array(MAX_BITS$1 + 1);
    let code = 0;
    let bits;
    let n2;
    for (bits = 1; bits <= MAX_BITS$1; bits++) {
      code = code + bl_count[bits - 1] << 1;
      next_code[bits] = code;
    }
    for (n2 = 0; n2 <= max_code; n2++) {
      let len = tree[n2 * 2 + 1];
      if (len === 0) {
        continue;
      }
      tree[n2 * 2] = bi_reverse(next_code[len]++, len);
    }
  };
  var tr_static_init = () => {
    let n2;
    let bits;
    let length;
    let code;
    let dist;
    const bl_count = new Array(MAX_BITS$1 + 1);
    length = 0;
    for (code = 0; code < LENGTH_CODES$1 - 1; code++) {
      base_length[code] = length;
      for (n2 = 0; n2 < 1 << extra_lbits[code]; n2++) {
        _length_code[length++] = code;
      }
    }
    _length_code[length - 1] = code;
    dist = 0;
    for (code = 0; code < 16; code++) {
      base_dist[code] = dist;
      for (n2 = 0; n2 < 1 << extra_dbits[code]; n2++) {
        _dist_code[dist++] = code;
      }
    }
    dist >>= 7;
    for (; code < D_CODES$1; code++) {
      base_dist[code] = dist << 7;
      for (n2 = 0; n2 < 1 << extra_dbits[code] - 7; n2++) {
        _dist_code[256 + dist++] = code;
      }
    }
    for (bits = 0; bits <= MAX_BITS$1; bits++) {
      bl_count[bits] = 0;
    }
    n2 = 0;
    while (n2 <= 143) {
      static_ltree[n2 * 2 + 1] = 8;
      n2++;
      bl_count[8]++;
    }
    while (n2 <= 255) {
      static_ltree[n2 * 2 + 1] = 9;
      n2++;
      bl_count[9]++;
    }
    while (n2 <= 279) {
      static_ltree[n2 * 2 + 1] = 7;
      n2++;
      bl_count[7]++;
    }
    while (n2 <= 287) {
      static_ltree[n2 * 2 + 1] = 8;
      n2++;
      bl_count[8]++;
    }
    gen_codes(static_ltree, L_CODES$1 + 1, bl_count);
    for (n2 = 0; n2 < D_CODES$1; n2++) {
      static_dtree[n2 * 2 + 1] = 5;
      static_dtree[n2 * 2] = bi_reverse(n2, 5);
    }
    static_l_desc = new StaticTreeDesc(static_ltree, extra_lbits, LITERALS$1 + 1, L_CODES$1, MAX_BITS$1);
    static_d_desc = new StaticTreeDesc(static_dtree, extra_dbits, 0, D_CODES$1, MAX_BITS$1);
    static_bl_desc = new StaticTreeDesc(new Array(0), extra_blbits, 0, BL_CODES$1, MAX_BL_BITS);
  };
  var init_block = (s) => {
    let n2;
    for (n2 = 0; n2 < L_CODES$1; n2++) {
      s.dyn_ltree[n2 * 2] = 0;
    }
    for (n2 = 0; n2 < D_CODES$1; n2++) {
      s.dyn_dtree[n2 * 2] = 0;
    }
    for (n2 = 0; n2 < BL_CODES$1; n2++) {
      s.bl_tree[n2 * 2] = 0;
    }
    s.dyn_ltree[END_BLOCK * 2] = 1;
    s.opt_len = s.static_len = 0;
    s.sym_next = s.matches = 0;
  };
  var bi_windup = (s) => {
    if (s.bi_valid > 8) {
      put_short(s, s.bi_buf);
    } else if (s.bi_valid > 0) {
      s.pending_buf[s.pending++] = s.bi_buf;
    }
    s.bi_buf = 0;
    s.bi_valid = 0;
  };
  var smaller = (tree, n2, m, depth) => {
    const _n2 = n2 * 2;
    const _m2 = m * 2;
    return tree[_n2] < tree[_m2] || tree[_n2] === tree[_m2] && depth[n2] <= depth[m];
  };
  var pqdownheap = (s, tree, k) => {
    const v = s.heap[k];
    let j = k << 1;
    while (j <= s.heap_len) {
      if (j < s.heap_len && smaller(tree, s.heap[j + 1], s.heap[j], s.depth)) {
        j++;
      }
      if (smaller(tree, v, s.heap[j], s.depth)) {
        break;
      }
      s.heap[k] = s.heap[j];
      k = j;
      j <<= 1;
    }
    s.heap[k] = v;
  };
  var compress_block = (s, ltree, dtree) => {
    let dist;
    let lc;
    let sx = 0;
    let code;
    let extra;
    if (s.sym_next !== 0) {
      do {
        dist = s.pending_buf[s.sym_buf + sx++] & 255;
        dist += (s.pending_buf[s.sym_buf + sx++] & 255) << 8;
        lc = s.pending_buf[s.sym_buf + sx++];
        if (dist === 0) {
          send_code(s, lc, ltree);
        } else {
          code = _length_code[lc];
          send_code(s, code + LITERALS$1 + 1, ltree);
          extra = extra_lbits[code];
          if (extra !== 0) {
            lc -= base_length[code];
            send_bits(s, lc, extra);
          }
          dist--;
          code = d_code(dist);
          send_code(s, code, dtree);
          extra = extra_dbits[code];
          if (extra !== 0) {
            dist -= base_dist[code];
            send_bits(s, dist, extra);
          }
        }
      } while (sx < s.sym_next);
    }
    send_code(s, END_BLOCK, ltree);
  };
  var build_tree = (s, desc) => {
    const tree = desc.dyn_tree;
    const stree = desc.stat_desc.static_tree;
    const has_stree = desc.stat_desc.has_stree;
    const elems = desc.stat_desc.elems;
    let n2, m;
    let max_code = -1;
    let node;
    s.heap_len = 0;
    s.heap_max = HEAP_SIZE$1;
    for (n2 = 0; n2 < elems; n2++) {
      if (tree[n2 * 2] !== 0) {
        s.heap[++s.heap_len] = max_code = n2;
        s.depth[n2] = 0;
      } else {
        tree[n2 * 2 + 1] = 0;
      }
    }
    while (s.heap_len < 2) {
      node = s.heap[++s.heap_len] = max_code < 2 ? ++max_code : 0;
      tree[node * 2] = 1;
      s.depth[node] = 0;
      s.opt_len--;
      if (has_stree) {
        s.static_len -= stree[node * 2 + 1];
      }
    }
    desc.max_code = max_code;
    for (n2 = s.heap_len >> 1; n2 >= 1; n2--) {
      pqdownheap(s, tree, n2);
    }
    node = elems;
    do {
      n2 = s.heap[
        1
        /*SMALLEST*/
      ];
      s.heap[
        1
        /*SMALLEST*/
      ] = s.heap[s.heap_len--];
      pqdownheap(
        s,
        tree,
        1
        /*SMALLEST*/
      );
      m = s.heap[
        1
        /*SMALLEST*/
      ];
      s.heap[--s.heap_max] = n2;
      s.heap[--s.heap_max] = m;
      tree[node * 2] = tree[n2 * 2] + tree[m * 2];
      s.depth[node] = (s.depth[n2] >= s.depth[m] ? s.depth[n2] : s.depth[m]) + 1;
      tree[n2 * 2 + 1] = tree[m * 2 + 1] = node;
      s.heap[
        1
        /*SMALLEST*/
      ] = node++;
      pqdownheap(
        s,
        tree,
        1
        /*SMALLEST*/
      );
    } while (s.heap_len >= 2);
    s.heap[--s.heap_max] = s.heap[
      1
      /*SMALLEST*/
    ];
    gen_bitlen(s, desc);
    gen_codes(tree, max_code, s.bl_count);
  };
  var scan_tree = (s, tree, max_code) => {
    let n2;
    let prevlen = -1;
    let curlen;
    let nextlen = tree[0 * 2 + 1];
    let count = 0;
    let max_count = 7;
    let min_count = 4;
    if (nextlen === 0) {
      max_count = 138;
      min_count = 3;
    }
    tree[(max_code + 1) * 2 + 1] = 65535;
    for (n2 = 0; n2 <= max_code; n2++) {
      curlen = nextlen;
      nextlen = tree[(n2 + 1) * 2 + 1];
      if (++count < max_count && curlen === nextlen) {
        continue;
      } else if (count < min_count) {
        s.bl_tree[curlen * 2] += count;
      } else if (curlen !== 0) {
        if (curlen !== prevlen) {
          s.bl_tree[curlen * 2]++;
        }
        s.bl_tree[REP_3_6 * 2]++;
      } else if (count <= 10) {
        s.bl_tree[REPZ_3_10 * 2]++;
      } else {
        s.bl_tree[REPZ_11_138 * 2]++;
      }
      count = 0;
      prevlen = curlen;
      if (nextlen === 0) {
        max_count = 138;
        min_count = 3;
      } else if (curlen === nextlen) {
        max_count = 6;
        min_count = 3;
      } else {
        max_count = 7;
        min_count = 4;
      }
    }
  };
  var send_tree = (s, tree, max_code) => {
    let n2;
    let prevlen = -1;
    let curlen;
    let nextlen = tree[0 * 2 + 1];
    let count = 0;
    let max_count = 7;
    let min_count = 4;
    if (nextlen === 0) {
      max_count = 138;
      min_count = 3;
    }
    for (n2 = 0; n2 <= max_code; n2++) {
      curlen = nextlen;
      nextlen = tree[(n2 + 1) * 2 + 1];
      if (++count < max_count && curlen === nextlen) {
        continue;
      } else if (count < min_count) {
        do {
          send_code(s, curlen, s.bl_tree);
        } while (--count !== 0);
      } else if (curlen !== 0) {
        if (curlen !== prevlen) {
          send_code(s, curlen, s.bl_tree);
          count--;
        }
        send_code(s, REP_3_6, s.bl_tree);
        send_bits(s, count - 3, 2);
      } else if (count <= 10) {
        send_code(s, REPZ_3_10, s.bl_tree);
        send_bits(s, count - 3, 3);
      } else {
        send_code(s, REPZ_11_138, s.bl_tree);
        send_bits(s, count - 11, 7);
      }
      count = 0;
      prevlen = curlen;
      if (nextlen === 0) {
        max_count = 138;
        min_count = 3;
      } else if (curlen === nextlen) {
        max_count = 6;
        min_count = 3;
      } else {
        max_count = 7;
        min_count = 4;
      }
    }
  };
  var build_bl_tree = (s) => {
    let max_blindex;
    scan_tree(s, s.dyn_ltree, s.l_desc.max_code);
    scan_tree(s, s.dyn_dtree, s.d_desc.max_code);
    build_tree(s, s.bl_desc);
    for (max_blindex = BL_CODES$1 - 1; max_blindex >= 3; max_blindex--) {
      if (s.bl_tree[bl_order[max_blindex] * 2 + 1] !== 0) {
        break;
      }
    }
    s.opt_len += 3 * (max_blindex + 1) + 5 + 5 + 4;
    return max_blindex;
  };
  var send_all_trees = (s, lcodes, dcodes, blcodes) => {
    let rank2;
    send_bits(s, lcodes - 257, 5);
    send_bits(s, dcodes - 1, 5);
    send_bits(s, blcodes - 4, 4);
    for (rank2 = 0; rank2 < blcodes; rank2++) {
      send_bits(s, s.bl_tree[bl_order[rank2] * 2 + 1], 3);
    }
    send_tree(s, s.dyn_ltree, lcodes - 1);
    send_tree(s, s.dyn_dtree, dcodes - 1);
  };
  var detect_data_type = (s) => {
    let block_mask = 4093624447;
    let n2;
    for (n2 = 0; n2 <= 31; n2++, block_mask >>>= 1) {
      if (block_mask & 1 && s.dyn_ltree[n2 * 2] !== 0) {
        return Z_BINARY;
      }
    }
    if (s.dyn_ltree[9 * 2] !== 0 || s.dyn_ltree[10 * 2] !== 0 || s.dyn_ltree[13 * 2] !== 0) {
      return Z_TEXT;
    }
    for (n2 = 32; n2 < LITERALS$1; n2++) {
      if (s.dyn_ltree[n2 * 2] !== 0) {
        return Z_TEXT;
      }
    }
    return Z_BINARY;
  };
  var static_init_done = false;
  var _tr_init$1 = (s) => {
    if (!static_init_done) {
      tr_static_init();
      static_init_done = true;
    }
    s.l_desc = new TreeDesc(s.dyn_ltree, static_l_desc);
    s.d_desc = new TreeDesc(s.dyn_dtree, static_d_desc);
    s.bl_desc = new TreeDesc(s.bl_tree, static_bl_desc);
    s.bi_buf = 0;
    s.bi_valid = 0;
    init_block(s);
  };
  var _tr_stored_block$1 = (s, buf, stored_len, last) => {
    send_bits(s, (STORED_BLOCK << 1) + (last ? 1 : 0), 3);
    bi_windup(s);
    put_short(s, stored_len);
    put_short(s, ~stored_len);
    if (stored_len) {
      s.pending_buf.set(s.window.subarray(buf, buf + stored_len), s.pending);
    }
    s.pending += stored_len;
  };
  var _tr_align$1 = (s) => {
    send_bits(s, STATIC_TREES << 1, 3);
    send_code(s, END_BLOCK, static_ltree);
    bi_flush(s);
  };
  var _tr_flush_block$1 = (s, buf, stored_len, last) => {
    let opt_lenb, static_lenb;
    let max_blindex = 0;
    if (s.level > 0) {
      if (s.strm.data_type === Z_UNKNOWN$1) {
        s.strm.data_type = detect_data_type(s);
      }
      build_tree(s, s.l_desc);
      build_tree(s, s.d_desc);
      max_blindex = build_bl_tree(s);
      opt_lenb = s.opt_len + 3 + 7 >>> 3;
      static_lenb = s.static_len + 3 + 7 >>> 3;
      if (static_lenb <= opt_lenb) {
        opt_lenb = static_lenb;
      }
    } else {
      opt_lenb = static_lenb = stored_len + 5;
    }
    if (stored_len + 4 <= opt_lenb && buf !== -1) {
      _tr_stored_block$1(s, buf, stored_len, last);
    } else if (s.strategy === Z_FIXED$1 || static_lenb === opt_lenb) {
      send_bits(s, (STATIC_TREES << 1) + (last ? 1 : 0), 3);
      compress_block(s, static_ltree, static_dtree);
    } else {
      send_bits(s, (DYN_TREES << 1) + (last ? 1 : 0), 3);
      send_all_trees(s, s.l_desc.max_code + 1, s.d_desc.max_code + 1, max_blindex + 1);
      compress_block(s, s.dyn_ltree, s.dyn_dtree);
    }
    init_block(s);
    if (last) {
      bi_windup(s);
    }
  };
  var _tr_tally$1 = (s, dist, lc) => {
    s.pending_buf[s.sym_buf + s.sym_next++] = dist;
    s.pending_buf[s.sym_buf + s.sym_next++] = dist >> 8;
    s.pending_buf[s.sym_buf + s.sym_next++] = lc;
    if (dist === 0) {
      s.dyn_ltree[lc * 2]++;
    } else {
      s.matches++;
      dist--;
      s.dyn_ltree[(_length_code[lc] + LITERALS$1 + 1) * 2]++;
      s.dyn_dtree[d_code(dist) * 2]++;
    }
    return s.sym_next === s.sym_end;
  };
  var _tr_init_1 = _tr_init$1;
  var _tr_stored_block_1 = _tr_stored_block$1;
  var _tr_flush_block_1 = _tr_flush_block$1;
  var _tr_tally_1 = _tr_tally$1;
  var _tr_align_1 = _tr_align$1;
  var trees = {
    _tr_init: _tr_init_1,
    _tr_stored_block: _tr_stored_block_1,
    _tr_flush_block: _tr_flush_block_1,
    _tr_tally: _tr_tally_1,
    _tr_align: _tr_align_1
  };
  var adler32 = (adler, buf, len, pos) => {
    let s1 = adler & 65535 | 0, s2 = adler >>> 16 & 65535 | 0, n2 = 0;
    while (len !== 0) {
      n2 = len > 2e3 ? 2e3 : len;
      len -= n2;
      do {
        s1 = s1 + buf[pos++] | 0;
        s2 = s2 + s1 | 0;
      } while (--n2);
      s1 %= 65521;
      s2 %= 65521;
    }
    return s1 | s2 << 16 | 0;
  };
  var adler32_1 = adler32;
  var makeTable = () => {
    let c, table = [];
    for (var n2 = 0; n2 < 256; n2++) {
      c = n2;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      }
      table[n2] = c;
    }
    return table;
  };
  var crcTable = new Uint32Array(makeTable());
  var crc32 = (crc, buf, len, pos) => {
    const t = crcTable;
    const end = pos + len;
    crc ^= -1;
    for (let i = pos; i < end; i++) {
      crc = crc >>> 8 ^ t[(crc ^ buf[i]) & 255];
    }
    return crc ^ -1;
  };
  var crc32_1 = crc32;
  var messages = {
    2: "need dictionary",
    /* Z_NEED_DICT       2  */
    1: "stream end",
    /* Z_STREAM_END      1  */
    0: "",
    /* Z_OK              0  */
    "-1": "file error",
    /* Z_ERRNO         (-1) */
    "-2": "stream error",
    /* Z_STREAM_ERROR  (-2) */
    "-3": "data error",
    /* Z_DATA_ERROR    (-3) */
    "-4": "insufficient memory",
    /* Z_MEM_ERROR     (-4) */
    "-5": "buffer error",
    /* Z_BUF_ERROR     (-5) */
    "-6": "incompatible version"
    /* Z_VERSION_ERROR (-6) */
  };
  var constants$2 = {
    /* Allowed flush values; see deflate() and inflate() below for details */
    Z_NO_FLUSH: 0,
    Z_PARTIAL_FLUSH: 1,
    Z_SYNC_FLUSH: 2,
    Z_FULL_FLUSH: 3,
    Z_FINISH: 4,
    Z_BLOCK: 5,
    Z_TREES: 6,
    /* Return codes for the compression/decompression functions. Negative values
    * are errors, positive values are used for special but normal events.
    */
    Z_OK: 0,
    Z_STREAM_END: 1,
    Z_NEED_DICT: 2,
    Z_ERRNO: -1,
    Z_STREAM_ERROR: -2,
    Z_DATA_ERROR: -3,
    Z_MEM_ERROR: -4,
    Z_BUF_ERROR: -5,
    //Z_VERSION_ERROR: -6,
    /* compression levels */
    Z_NO_COMPRESSION: 0,
    Z_BEST_SPEED: 1,
    Z_BEST_COMPRESSION: 9,
    Z_DEFAULT_COMPRESSION: -1,
    Z_FILTERED: 1,
    Z_HUFFMAN_ONLY: 2,
    Z_RLE: 3,
    Z_FIXED: 4,
    Z_DEFAULT_STRATEGY: 0,
    /* Possible values of the data_type field (though see inflate()) */
    Z_BINARY: 0,
    Z_TEXT: 1,
    //Z_ASCII:                1, // = Z_TEXT (deprecated)
    Z_UNKNOWN: 2,
    /* The deflate compression method */
    Z_DEFLATED: 8
    //Z_NULL:                 null // Use -1 or null inline, depending on var type
  };
  var { _tr_init, _tr_stored_block, _tr_flush_block, _tr_tally, _tr_align } = trees;
  var {
    Z_NO_FLUSH: Z_NO_FLUSH$2,
    Z_PARTIAL_FLUSH,
    Z_FULL_FLUSH: Z_FULL_FLUSH$1,
    Z_FINISH: Z_FINISH$3,
    Z_BLOCK: Z_BLOCK$1,
    Z_OK: Z_OK$3,
    Z_STREAM_END: Z_STREAM_END$3,
    Z_STREAM_ERROR: Z_STREAM_ERROR$2,
    Z_DATA_ERROR: Z_DATA_ERROR$2,
    Z_BUF_ERROR: Z_BUF_ERROR$2,
    Z_DEFAULT_COMPRESSION: Z_DEFAULT_COMPRESSION$1,
    Z_FILTERED,
    Z_HUFFMAN_ONLY,
    Z_RLE,
    Z_FIXED,
    Z_DEFAULT_STRATEGY: Z_DEFAULT_STRATEGY$1,
    Z_UNKNOWN,
    Z_DEFLATED: Z_DEFLATED$2
  } = constants$2;
  var MAX_MEM_LEVEL = 9;
  var MAX_WBITS$1 = 15;
  var DEF_MEM_LEVEL = 8;
  var LENGTH_CODES = 29;
  var LITERALS = 256;
  var L_CODES = LITERALS + 1 + LENGTH_CODES;
  var D_CODES = 30;
  var BL_CODES = 19;
  var HEAP_SIZE = 2 * L_CODES + 1;
  var MAX_BITS = 15;
  var MIN_MATCH = 3;
  var MAX_MATCH = 258;
  var MIN_LOOKAHEAD = MAX_MATCH + MIN_MATCH + 1;
  var PRESET_DICT = 32;
  var INIT_STATE = 42;
  var GZIP_STATE = 57;
  var EXTRA_STATE = 69;
  var NAME_STATE = 73;
  var COMMENT_STATE = 91;
  var HCRC_STATE = 103;
  var BUSY_STATE = 113;
  var FINISH_STATE = 666;
  var BS_NEED_MORE = 1;
  var BS_BLOCK_DONE = 2;
  var BS_FINISH_STARTED = 3;
  var BS_FINISH_DONE = 4;
  var OS_CODE = 3;
  var err = (strm, errorCode) => {
    strm.msg = messages[errorCode];
    return errorCode;
  };
  var rank = (f) => {
    return f * 2 - (f > 4 ? 9 : 0);
  };
  var zero = (buf) => {
    let len = buf.length;
    while (--len >= 0) {
      buf[len] = 0;
    }
  };
  var slide_hash = (s) => {
    let n2, m;
    let p;
    let wsize = s.w_size;
    n2 = s.hash_size;
    p = n2;
    do {
      m = s.head[--p];
      s.head[p] = m >= wsize ? m - wsize : 0;
    } while (--n2);
    n2 = wsize;
    p = n2;
    do {
      m = s.prev[--p];
      s.prev[p] = m >= wsize ? m - wsize : 0;
    } while (--n2);
  };
  var HASH = (s, prev, data) => (prev << s.hash_shift ^ data) & s.hash_mask;
  var INSERT_STRING = (s, str) => {
    let h;
    if (s.legacy_hash) {
      h = s.ins_h = HASH(s, s.ins_h, s.window[str + MIN_MATCH - 1]);
    } else {
      const w = s.window;
      const value = w[str] | w[str + 1] << 8 | w[str + 2] << 16 | w[str + 3] << 24;
      h = s.ins_h = Math.imul(value, 66521) + 66521 >>> 16 & s.hash_mask;
    }
    const hash_head = s.prev[str & s.w_mask] = s.head[h];
    s.head[h] = str;
    return hash_head;
  };
  var flush_pending = (strm) => {
    const s = strm.state;
    let len = s.pending;
    if (len > strm.avail_out) {
      len = strm.avail_out;
    }
    if (len === 0) {
      return;
    }
    strm.output.set(s.pending_buf.subarray(s.pending_out, s.pending_out + len), strm.next_out);
    strm.next_out += len;
    s.pending_out += len;
    strm.total_out += len;
    strm.avail_out -= len;
    s.pending -= len;
    if (s.pending === 0) {
      s.pending_out = 0;
    }
  };
  var flush_block_only = (s, last) => {
    _tr_flush_block(s, s.block_start >= 0 ? s.block_start : -1, s.strstart - s.block_start, last);
    s.block_start = s.strstart;
    flush_pending(s.strm);
  };
  var put_byte = (s, b) => {
    s.pending_buf[s.pending++] = b;
  };
  var putShortMSB = (s, b) => {
    s.pending_buf[s.pending++] = b >>> 8 & 255;
    s.pending_buf[s.pending++] = b & 255;
  };
  var read_buf = (strm, buf, start, size) => {
    let len = strm.avail_in;
    if (len > size) {
      len = size;
    }
    if (len === 0) {
      return 0;
    }
    strm.avail_in -= len;
    buf.set(strm.input.subarray(strm.next_in, strm.next_in + len), start);
    if (strm.state.wrap === 1) {
      strm.adler = adler32_1(strm.adler, buf, len, start);
    } else if (strm.state.wrap === 2) {
      strm.adler = crc32_1(strm.adler, buf, len, start);
    }
    strm.next_in += len;
    strm.total_in += len;
    return len;
  };
  var longest_match = (s, cur_match) => {
    let chain_length = s.max_chain_length;
    let scan = s.strstart;
    let match;
    let len;
    let best_len = s.prev_length;
    let nice_match = s.nice_match;
    const limit = s.strstart > s.w_size - MIN_LOOKAHEAD ? s.strstart - (s.w_size - MIN_LOOKAHEAD) : 0;
    const _win = s.window;
    const wmask = s.w_mask;
    const prev = s.prev;
    const strend = s.strstart + MAX_MATCH;
    let scan_end1 = _win[scan + best_len - 1];
    let scan_end = _win[scan + best_len];
    if (s.prev_length >= s.good_match) {
      chain_length >>= 2;
    }
    if (nice_match > s.lookahead) {
      nice_match = s.lookahead;
    }
    do {
      match = cur_match;
      if (_win[match + best_len] !== scan_end || _win[match + best_len - 1] !== scan_end1 || _win[match] !== _win[scan] || _win[++match] !== _win[scan + 1]) {
        continue;
      }
      scan += 2;
      match++;
      do {
      } while (_win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && _win[++scan] === _win[++match] && scan < strend);
      len = MAX_MATCH - (strend - scan);
      scan = strend - MAX_MATCH;
      if (len > best_len) {
        s.match_start = cur_match;
        best_len = len;
        if (len >= nice_match) {
          break;
        }
        scan_end1 = _win[scan + best_len - 1];
        scan_end = _win[scan + best_len];
      }
    } while ((cur_match = prev[cur_match & wmask]) > limit && --chain_length !== 0);
    if (best_len <= s.lookahead) {
      return best_len;
    }
    return s.lookahead;
  };
  var fill_window = (s) => {
    const _w_size = s.w_size;
    let n2, more, str;
    do {
      more = s.window_size - s.lookahead - s.strstart;
      if (s.strstart >= _w_size + (_w_size - MIN_LOOKAHEAD)) {
        s.window.set(s.window.subarray(_w_size, _w_size + _w_size - more), 0);
        s.match_start -= _w_size;
        s.strstart -= _w_size;
        s.block_start -= _w_size;
        if (s.insert > s.strstart) {
          s.insert = s.strstart;
        }
        slide_hash(s);
        more += _w_size;
      }
      if (s.strm.avail_in === 0) {
        break;
      }
      n2 = read_buf(s.strm, s.window, s.strstart + s.lookahead, more);
      s.lookahead += n2;
      if (!s.legacy_hash) {
        if (s.lookahead + s.insert > MIN_MATCH) {
          str = s.strstart - s.insert;
          while (s.insert) {
            INSERT_STRING(s, str);
            str++;
            s.insert--;
            if (s.lookahead + s.insert <= MIN_MATCH) {
              break;
            }
          }
        }
      } else if (s.lookahead + s.insert >= MIN_MATCH) {
        str = s.strstart - s.insert;
        s.ins_h = s.window[str];
        s.ins_h = HASH(s, s.ins_h, s.window[str + 1]);
        while (s.insert) {
          INSERT_STRING(s, str);
          str++;
          s.insert--;
          if (s.lookahead + s.insert < MIN_MATCH) {
            break;
          }
        }
      }
    } while (s.lookahead < MIN_LOOKAHEAD && s.strm.avail_in !== 0);
  };
  var deflate_stored = (s, flush) => {
    let min_block = s.pending_buf_size - 5 > s.w_size ? s.w_size : s.pending_buf_size - 5;
    let len, left, have, last = 0;
    let used = s.strm.avail_in;
    do {
      len = 65535;
      have = s.bi_valid + 42 >> 3;
      if (s.strm.avail_out < have) {
        break;
      }
      have = s.strm.avail_out - have;
      left = s.strstart - s.block_start;
      if (len > left + s.strm.avail_in) {
        len = left + s.strm.avail_in;
      }
      if (len > have) {
        len = have;
      }
      if (len < min_block && (len === 0 && flush !== Z_FINISH$3 || flush === Z_NO_FLUSH$2 || len !== left + s.strm.avail_in)) {
        break;
      }
      last = flush === Z_FINISH$3 && len === left + s.strm.avail_in ? 1 : 0;
      _tr_stored_block(s, 0, 0, last);
      s.pending_buf[s.pending - 4] = len;
      s.pending_buf[s.pending - 3] = len >> 8;
      s.pending_buf[s.pending - 2] = ~len;
      s.pending_buf[s.pending - 1] = ~len >> 8;
      flush_pending(s.strm);
      if (left) {
        if (left > len) {
          left = len;
        }
        s.strm.output.set(s.window.subarray(s.block_start, s.block_start + left), s.strm.next_out);
        s.strm.next_out += left;
        s.strm.avail_out -= left;
        s.strm.total_out += left;
        s.block_start += left;
        len -= left;
      }
      if (len) {
        read_buf(s.strm, s.strm.output, s.strm.next_out, len);
        s.strm.next_out += len;
        s.strm.avail_out -= len;
        s.strm.total_out += len;
      }
    } while (last === 0);
    used -= s.strm.avail_in;
    if (used) {
      if (used >= s.w_size) {
        s.matches = 2;
        s.window.set(s.strm.input.subarray(s.strm.next_in - s.w_size, s.strm.next_in), 0);
        s.strstart = s.w_size;
        s.insert = s.strstart;
      } else {
        if (s.window_size - s.strstart <= used) {
          s.strstart -= s.w_size;
          s.window.set(s.window.subarray(s.w_size, s.w_size + s.strstart), 0);
          if (s.matches < 2) {
            s.matches++;
          }
          if (s.insert > s.strstart) {
            s.insert = s.strstart;
          }
        }
        s.window.set(s.strm.input.subarray(s.strm.next_in - used, s.strm.next_in), s.strstart);
        s.strstart += used;
        s.insert += used > s.w_size - s.insert ? s.w_size - s.insert : used;
      }
      s.block_start = s.strstart;
    }
    if (s.high_water < s.strstart) {
      s.high_water = s.strstart;
    }
    if (last) {
      return BS_FINISH_DONE;
    }
    if (flush !== Z_NO_FLUSH$2 && flush !== Z_FINISH$3 && s.strm.avail_in === 0 && s.strstart === s.block_start) {
      return BS_BLOCK_DONE;
    }
    have = s.window_size - s.strstart;
    if (s.strm.avail_in > have && s.block_start >= s.w_size) {
      s.block_start -= s.w_size;
      s.strstart -= s.w_size;
      s.window.set(s.window.subarray(s.w_size, s.w_size + s.strstart), 0);
      if (s.matches < 2) {
        s.matches++;
      }
      have += s.w_size;
      if (s.insert > s.strstart) {
        s.insert = s.strstart;
      }
    }
    if (have > s.strm.avail_in) {
      have = s.strm.avail_in;
    }
    if (have) {
      read_buf(s.strm, s.window, s.strstart, have);
      s.strstart += have;
      s.insert += have > s.w_size - s.insert ? s.w_size - s.insert : have;
    }
    if (s.high_water < s.strstart) {
      s.high_water = s.strstart;
    }
    have = s.bi_valid + 42 >> 3;
    have = s.pending_buf_size - have > 65535 ? 65535 : s.pending_buf_size - have;
    min_block = have > s.w_size ? s.w_size : have;
    left = s.strstart - s.block_start;
    if (left >= min_block || (left || flush === Z_FINISH$3) && flush !== Z_NO_FLUSH$2 && s.strm.avail_in === 0 && left <= have) {
      len = left > have ? have : left;
      last = flush === Z_FINISH$3 && s.strm.avail_in === 0 && len === left ? 1 : 0;
      _tr_stored_block(s, s.block_start, len, last);
      s.block_start += len;
      flush_pending(s.strm);
    }
    return last ? BS_FINISH_STARTED : BS_NEED_MORE;
  };
  var deflate_fast = (s, flush) => {
    let hash_head;
    let bflush;
    for (; ; ) {
      if (s.lookahead < MIN_LOOKAHEAD) {
        fill_window(s);
        if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH$2) {
          return BS_NEED_MORE;
        }
        if (s.lookahead === 0) {
          break;
        }
      }
      hash_head = 0;
      if (s.lookahead >= MIN_MATCH) {
        hash_head = INSERT_STRING(s, s.strstart);
      }
      if (hash_head !== 0 && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
        s.match_length = longest_match(s, hash_head);
      }
      if (s.match_length >= MIN_MATCH) {
        bflush = _tr_tally(s, s.strstart - s.match_start, s.match_length - MIN_MATCH);
        s.lookahead -= s.match_length;
        if (s.match_length <= s.max_lazy_match && s.lookahead >= MIN_MATCH) {
          s.match_length--;
          do {
            s.strstart++;
            hash_head = INSERT_STRING(s, s.strstart);
          } while (--s.match_length !== 0);
          s.strstart++;
        } else {
          s.strstart += s.match_length;
          s.match_length = 0;
          if (s.legacy_hash) {
            s.ins_h = s.window[s.strstart];
            s.ins_h = HASH(s, s.ins_h, s.window[s.strstart + 1]);
          }
        }
      } else {
        bflush = _tr_tally(s, 0, s.window[s.strstart]);
        s.lookahead--;
        s.strstart++;
      }
      if (bflush) {
        flush_block_only(s, false);
        if (s.strm.avail_out === 0) {
          return BS_NEED_MORE;
        }
      }
    }
    s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
    if (flush === Z_FINISH$3) {
      flush_block_only(s, true);
      if (s.strm.avail_out === 0) {
        return BS_FINISH_STARTED;
      }
      return BS_FINISH_DONE;
    }
    if (s.sym_next) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
    return BS_BLOCK_DONE;
  };
  var deflate_slow = (s, flush) => {
    let hash_head;
    let bflush;
    let max_insert;
    for (; ; ) {
      if (s.lookahead < MIN_LOOKAHEAD) {
        fill_window(s);
        if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH$2) {
          return BS_NEED_MORE;
        }
        if (s.lookahead === 0) {
          break;
        }
      }
      hash_head = 0;
      if (s.lookahead >= MIN_MATCH) {
        hash_head = INSERT_STRING(s, s.strstart);
      }
      s.prev_length = s.match_length;
      s.prev_match = s.match_start;
      s.match_length = MIN_MATCH - 1;
      if (hash_head !== 0 && s.prev_length < s.max_lazy_match && s.strstart - hash_head <= s.w_size - MIN_LOOKAHEAD) {
        s.match_length = longest_match(s, hash_head);
        if (s.match_length <= 5 && (s.strategy === Z_FILTERED || s.match_length === MIN_MATCH && s.strstart - s.match_start > 4096)) {
          s.match_length = MIN_MATCH - 1;
        }
      }
      if (s.prev_length >= MIN_MATCH && s.match_length <= s.prev_length) {
        max_insert = s.strstart + s.lookahead - MIN_MATCH;
        bflush = _tr_tally(s, s.strstart - 1 - s.prev_match, s.prev_length - MIN_MATCH);
        s.lookahead -= s.prev_length - 1;
        s.prev_length -= 2;
        do {
          if (++s.strstart <= max_insert) {
            hash_head = INSERT_STRING(s, s.strstart);
          }
        } while (--s.prev_length !== 0);
        s.match_available = 0;
        s.match_length = MIN_MATCH - 1;
        s.strstart++;
        if (bflush) {
          flush_block_only(s, false);
          if (s.strm.avail_out === 0) {
            return BS_NEED_MORE;
          }
        }
      } else if (s.match_available) {
        bflush = _tr_tally(s, 0, s.window[s.strstart - 1]);
        if (bflush) {
          flush_block_only(s, false);
        }
        s.strstart++;
        s.lookahead--;
        if (s.strm.avail_out === 0) {
          return BS_NEED_MORE;
        }
      } else {
        s.match_available = 1;
        s.strstart++;
        s.lookahead--;
      }
    }
    if (s.match_available) {
      bflush = _tr_tally(s, 0, s.window[s.strstart - 1]);
      s.match_available = 0;
    }
    s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
    if (flush === Z_FINISH$3) {
      flush_block_only(s, true);
      if (s.strm.avail_out === 0) {
        return BS_FINISH_STARTED;
      }
      return BS_FINISH_DONE;
    }
    if (s.sym_next) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
    return BS_BLOCK_DONE;
  };
  var deflate_rle = (s, flush) => {
    let bflush;
    let prev;
    let scan, strend;
    const _win = s.window;
    for (; ; ) {
      if (s.lookahead <= MAX_MATCH) {
        fill_window(s);
        if (s.lookahead <= MAX_MATCH && flush === Z_NO_FLUSH$2) {
          return BS_NEED_MORE;
        }
        if (s.lookahead === 0) {
          break;
        }
      }
      s.match_length = 0;
      if (s.lookahead >= MIN_MATCH && s.strstart > 0) {
        scan = s.strstart - 1;
        prev = _win[scan];
        if (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan]) {
          strend = s.strstart + MAX_MATCH;
          do {
          } while (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan] && scan < strend);
          s.match_length = MAX_MATCH - (strend - scan);
          if (s.match_length > s.lookahead) {
            s.match_length = s.lookahead;
          }
        }
      }
      if (s.match_length >= MIN_MATCH) {
        bflush = _tr_tally(s, 1, s.match_length - MIN_MATCH);
        s.lookahead -= s.match_length;
        s.strstart += s.match_length;
        s.match_length = 0;
      } else {
        bflush = _tr_tally(s, 0, s.window[s.strstart]);
        s.lookahead--;
        s.strstart++;
      }
      if (bflush) {
        flush_block_only(s, false);
        if (s.strm.avail_out === 0) {
          return BS_NEED_MORE;
        }
      }
    }
    s.insert = 0;
    if (flush === Z_FINISH$3) {
      flush_block_only(s, true);
      if (s.strm.avail_out === 0) {
        return BS_FINISH_STARTED;
      }
      return BS_FINISH_DONE;
    }
    if (s.sym_next) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
    return BS_BLOCK_DONE;
  };
  var deflate_huff = (s, flush) => {
    let bflush;
    for (; ; ) {
      if (s.lookahead === 0) {
        fill_window(s);
        if (s.lookahead === 0) {
          if (flush === Z_NO_FLUSH$2) {
            return BS_NEED_MORE;
          }
          break;
        }
      }
      s.match_length = 0;
      bflush = _tr_tally(s, 0, s.window[s.strstart]);
      s.lookahead--;
      s.strstart++;
      if (bflush) {
        flush_block_only(s, false);
        if (s.strm.avail_out === 0) {
          return BS_NEED_MORE;
        }
      }
    }
    s.insert = 0;
    if (flush === Z_FINISH$3) {
      flush_block_only(s, true);
      if (s.strm.avail_out === 0) {
        return BS_FINISH_STARTED;
      }
      return BS_FINISH_DONE;
    }
    if (s.sym_next) {
      flush_block_only(s, false);
      if (s.strm.avail_out === 0) {
        return BS_NEED_MORE;
      }
    }
    return BS_BLOCK_DONE;
  };
  function Config(good_length, max_lazy, nice_length, max_chain, func) {
    this.good_length = good_length;
    this.max_lazy = max_lazy;
    this.nice_length = nice_length;
    this.max_chain = max_chain;
    this.func = func;
  }
  var configuration_table = [
    /*      good lazy nice chain */
    new Config(0, 0, 0, 0, deflate_stored),
    /* 0 store only */
    new Config(4, 4, 8, 4, deflate_fast),
    /* 1 max speed, no lazy matches */
    new Config(4, 5, 16, 8, deflate_fast),
    /* 2 */
    new Config(4, 6, 32, 32, deflate_fast),
    /* 3 */
    new Config(4, 4, 16, 16, deflate_slow),
    /* 4 lazy matches */
    new Config(8, 16, 32, 32, deflate_slow),
    /* 5 */
    new Config(8, 16, 128, 128, deflate_slow),
    /* 6 */
    new Config(8, 32, 128, 256, deflate_slow),
    /* 7 */
    new Config(32, 128, 258, 1024, deflate_slow),
    /* 8 */
    new Config(32, 258, 258, 4096, deflate_slow)
    /* 9 max compression */
  ];
  var lm_init = (s) => {
    s.window_size = 2 * s.w_size;
    zero(s.head);
    s.max_lazy_match = configuration_table[s.level].max_lazy;
    s.good_match = configuration_table[s.level].good_length;
    s.nice_match = configuration_table[s.level].nice_length;
    s.max_chain_length = configuration_table[s.level].max_chain;
    s.strstart = 0;
    s.block_start = 0;
    s.lookahead = 0;
    s.insert = 0;
    s.match_length = s.prev_length = MIN_MATCH - 1;
    s.match_available = 0;
    s.ins_h = 0;
  };
  function DeflateState() {
    this.strm = null;
    this.status = 0;
    this.pending_buf = null;
    this.pending_buf_size = 0;
    this.pending_out = 0;
    this.pending = 0;
    this.wrap = 0;
    this.gzhead = null;
    this.gzindex = 0;
    this.method = Z_DEFLATED$2;
    this.last_flush = -1;
    this.w_size = 0;
    this.w_bits = 0;
    this.w_mask = 0;
    this.window = null;
    this.window_size = 0;
    this.prev = null;
    this.head = null;
    this.ins_h = 0;
    this.legacy_hash = 0;
    this.hash_size = 0;
    this.hash_bits = 0;
    this.hash_mask = 0;
    this.hash_shift = 0;
    this.block_start = 0;
    this.match_length = 0;
    this.prev_match = 0;
    this.match_available = 0;
    this.strstart = 0;
    this.match_start = 0;
    this.lookahead = 0;
    this.prev_length = 0;
    this.max_chain_length = 0;
    this.max_lazy_match = 0;
    this.level = 0;
    this.strategy = 0;
    this.good_match = 0;
    this.nice_match = 0;
    this.dyn_ltree = new Uint16Array(HEAP_SIZE * 2);
    this.dyn_dtree = new Uint16Array((2 * D_CODES + 1) * 2);
    this.bl_tree = new Uint16Array((2 * BL_CODES + 1) * 2);
    zero(this.dyn_ltree);
    zero(this.dyn_dtree);
    zero(this.bl_tree);
    this.l_desc = null;
    this.d_desc = null;
    this.bl_desc = null;
    this.bl_count = new Uint16Array(MAX_BITS + 1);
    this.heap = new Uint16Array(2 * L_CODES + 1);
    zero(this.heap);
    this.heap_len = 0;
    this.heap_max = 0;
    this.depth = new Uint16Array(2 * L_CODES + 1);
    zero(this.depth);
    this.sym_buf = 0;
    this.lit_bufsize = 0;
    this.sym_next = 0;
    this.sym_end = 0;
    this.opt_len = 0;
    this.static_len = 0;
    this.matches = 0;
    this.insert = 0;
    this.bi_buf = 0;
    this.bi_valid = 0;
  }
  var deflateStateCheck = (strm) => {
    if (!strm) {
      return 1;
    }
    const s = strm.state;
    if (!s || s.strm !== strm || s.status !== INIT_STATE && //#ifdef GZIP
    s.status !== GZIP_STATE && //#endif
    s.status !== EXTRA_STATE && s.status !== NAME_STATE && s.status !== COMMENT_STATE && s.status !== HCRC_STATE && s.status !== BUSY_STATE && s.status !== FINISH_STATE) {
      return 1;
    }
    return 0;
  };
  var deflateResetKeep = (strm) => {
    if (deflateStateCheck(strm)) {
      return err(strm, Z_STREAM_ERROR$2);
    }
    strm.total_in = strm.total_out = 0;
    strm.data_type = Z_UNKNOWN;
    const s = strm.state;
    s.pending = 0;
    s.pending_out = 0;
    if (s.wrap < 0) {
      s.wrap = -s.wrap;
    }
    s.status = //#ifdef GZIP
    s.wrap === 2 ? GZIP_STATE : (
      //#endif
      s.wrap ? INIT_STATE : BUSY_STATE
    );
    strm.adler = s.wrap === 2 ? 0 : 1;
    s.last_flush = -2;
    _tr_init(s);
    return Z_OK$3;
  };
  var deflateReset = (strm) => {
    const ret = deflateResetKeep(strm);
    if (ret === Z_OK$3) {
      lm_init(strm.state);
    }
    return ret;
  };
  var deflateSetHeader = (strm, head) => {
    if (deflateStateCheck(strm) || strm.state.wrap !== 2) {
      return Z_STREAM_ERROR$2;
    }
    strm.state.gzhead = head;
    return Z_OK$3;
  };
  var deflateInit2 = (strm, level, method, windowBits, memLevel, strategy, legacyHash) => {
    if (!strm) {
      return Z_STREAM_ERROR$2;
    }
    let wrap = 1;
    if (level === Z_DEFAULT_COMPRESSION$1) {
      level = 6;
    }
    if (windowBits < 0) {
      wrap = 0;
      windowBits = -windowBits;
    } else if (windowBits > 15) {
      wrap = 2;
      windowBits -= 16;
    }
    if (memLevel < 1 || memLevel > MAX_MEM_LEVEL || method !== Z_DEFLATED$2 || windowBits < 8 || windowBits > 15 || level < 0 || level > 9 || strategy < 0 || strategy > Z_FIXED || windowBits === 8 && wrap !== 1) {
      return err(strm, Z_STREAM_ERROR$2);
    }
    if (windowBits === 8) {
      windowBits = 9;
    }
    const s = new DeflateState();
    strm.state = s;
    s.strm = strm;
    s.status = INIT_STATE;
    s.wrap = wrap;
    s.gzhead = null;
    s.w_bits = windowBits;
    s.w_size = 1 << s.w_bits;
    s.w_mask = s.w_size - 1;
    s.legacy_hash = legacyHash ? 1 : 0;
    s.hash_bits = memLevel + 7;
    if (!s.legacy_hash && s.hash_bits < 15) {
      s.hash_bits = 15;
    }
    s.hash_size = 1 << s.hash_bits;
    s.hash_mask = s.hash_size - 1;
    s.hash_shift = ~~((s.hash_bits + MIN_MATCH - 1) / MIN_MATCH);
    s.window = new Uint8Array(s.w_size * 2);
    s.head = new Uint16Array(s.hash_size);
    s.prev = new Uint16Array(s.w_size);
    s.lit_bufsize = 1 << memLevel + 6;
    s.pending_buf_size = s.lit_bufsize * 4;
    s.pending_buf = new Uint8Array(s.pending_buf_size);
    s.sym_buf = s.lit_bufsize;
    s.sym_end = (s.lit_bufsize - 1) * 3;
    s.level = level;
    s.strategy = strategy;
    s.method = method;
    return deflateReset(strm);
  };
  var deflateInit = (strm, level) => {
    return deflateInit2(strm, level, Z_DEFLATED$2, MAX_WBITS$1, DEF_MEM_LEVEL, Z_DEFAULT_STRATEGY$1);
  };
  var deflate$2 = (strm, flush) => {
    if (deflateStateCheck(strm) || flush > Z_BLOCK$1 || flush < 0) {
      return strm ? err(strm, Z_STREAM_ERROR$2) : Z_STREAM_ERROR$2;
    }
    const s = strm.state;
    if (!strm.output || strm.avail_in !== 0 && !strm.input || s.status === FINISH_STATE && flush !== Z_FINISH$3) {
      return err(strm, strm.avail_out === 0 ? Z_BUF_ERROR$2 : Z_STREAM_ERROR$2);
    }
    const old_flush = s.last_flush;
    s.last_flush = flush;
    if (s.pending !== 0) {
      flush_pending(strm);
      if (strm.avail_out === 0) {
        s.last_flush = -1;
        return Z_OK$3;
      }
    } else if (strm.avail_in === 0 && rank(flush) <= rank(old_flush) && flush !== Z_FINISH$3) {
      return err(strm, Z_BUF_ERROR$2);
    }
    if (s.status === FINISH_STATE && strm.avail_in !== 0) {
      return err(strm, Z_BUF_ERROR$2);
    }
    if (s.status === INIT_STATE && s.wrap === 0) {
      s.status = BUSY_STATE;
    }
    if (s.status === INIT_STATE) {
      let header = Z_DEFLATED$2 + (s.w_bits - 8 << 4) << 8;
      let level_flags = -1;
      if (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2) {
        level_flags = 0;
      } else if (s.level < 6) {
        level_flags = 1;
      } else if (s.level === 6) {
        level_flags = 2;
      } else {
        level_flags = 3;
      }
      header |= level_flags << 6;
      if (s.strstart !== 0) {
        header |= PRESET_DICT;
      }
      header += 31 - header % 31;
      putShortMSB(s, header);
      if (s.strstart !== 0) {
        putShortMSB(s, strm.adler >>> 16);
        putShortMSB(s, strm.adler & 65535);
      }
      strm.adler = 1;
      s.status = BUSY_STATE;
      flush_pending(strm);
      if (s.pending !== 0) {
        s.last_flush = -1;
        return Z_OK$3;
      }
    }
    if (s.status === GZIP_STATE) {
      strm.adler = 0;
      put_byte(s, 31);
      put_byte(s, 139);
      put_byte(s, 8);
      if (!s.gzhead) {
        put_byte(s, 0);
        put_byte(s, 0);
        put_byte(s, 0);
        put_byte(s, 0);
        put_byte(s, 0);
        put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
        put_byte(s, OS_CODE);
        s.status = BUSY_STATE;
        flush_pending(strm);
        if (s.pending !== 0) {
          s.last_flush = -1;
          return Z_OK$3;
        }
      } else {
        put_byte(
          s,
          (s.gzhead.text ? 1 : 0) + (s.gzhead.hcrc ? 2 : 0) + (!s.gzhead.extra ? 0 : 4) + (!s.gzhead.name ? 0 : 8) + (!s.gzhead.comment ? 0 : 16)
        );
        put_byte(s, s.gzhead.time & 255);
        put_byte(s, s.gzhead.time >> 8 & 255);
        put_byte(s, s.gzhead.time >> 16 & 255);
        put_byte(s, s.gzhead.time >> 24 & 255);
        put_byte(s, s.level === 9 ? 2 : s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ? 4 : 0);
        put_byte(s, s.gzhead.os & 255);
        if (s.gzhead.extra && s.gzhead.extra.length) {
          put_byte(s, s.gzhead.extra.length & 255);
          put_byte(s, s.gzhead.extra.length >> 8 & 255);
        }
        if (s.gzhead.hcrc) {
          strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending, 0);
        }
        s.gzindex = 0;
        s.status = EXTRA_STATE;
      }
    }
    if (s.status === EXTRA_STATE) {
      if (s.gzhead.extra) {
        let beg = s.pending;
        let left = (s.gzhead.extra.length & 65535) - s.gzindex;
        while (s.pending + left > s.pending_buf_size) {
          let copy = s.pending_buf_size - s.pending;
          s.pending_buf.set(s.gzhead.extra.subarray(s.gzindex, s.gzindex + copy), s.pending);
          s.pending = s.pending_buf_size;
          if (s.gzhead.hcrc && s.pending > beg) {
            strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
          }
          s.gzindex += copy;
          flush_pending(strm);
          if (s.pending !== 0) {
            s.last_flush = -1;
            return Z_OK$3;
          }
          beg = 0;
          left -= copy;
        }
        let gzhead_extra = new Uint8Array(s.gzhead.extra);
        s.pending_buf.set(gzhead_extra.subarray(s.gzindex, s.gzindex + left), s.pending);
        s.pending += left;
        if (s.gzhead.hcrc && s.pending > beg) {
          strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
        }
        s.gzindex = 0;
      }
      s.status = NAME_STATE;
    }
    if (s.status === NAME_STATE) {
      if (s.gzhead.name) {
        let beg = s.pending;
        let val;
        do {
          if (s.pending === s.pending_buf_size) {
            if (s.gzhead.hcrc && s.pending > beg) {
              strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
            }
            flush_pending(strm);
            if (s.pending !== 0) {
              s.last_flush = -1;
              return Z_OK$3;
            }
            beg = 0;
          }
          if (s.gzindex < s.gzhead.name.length) {
            val = s.gzhead.name.charCodeAt(s.gzindex++) & 255;
          } else {
            val = 0;
          }
          put_byte(s, val);
        } while (val !== 0);
        if (s.gzhead.hcrc && s.pending > beg) {
          strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
        }
        s.gzindex = 0;
      }
      s.status = COMMENT_STATE;
    }
    if (s.status === COMMENT_STATE) {
      if (s.gzhead.comment) {
        let beg = s.pending;
        let val;
        do {
          if (s.pending === s.pending_buf_size) {
            if (s.gzhead.hcrc && s.pending > beg) {
              strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
            }
            flush_pending(strm);
            if (s.pending !== 0) {
              s.last_flush = -1;
              return Z_OK$3;
            }
            beg = 0;
          }
          if (s.gzindex < s.gzhead.comment.length) {
            val = s.gzhead.comment.charCodeAt(s.gzindex++) & 255;
          } else {
            val = 0;
          }
          put_byte(s, val);
        } while (val !== 0);
        if (s.gzhead.hcrc && s.pending > beg) {
          strm.adler = crc32_1(strm.adler, s.pending_buf, s.pending - beg, beg);
        }
      }
      s.status = HCRC_STATE;
    }
    if (s.status === HCRC_STATE) {
      if (s.gzhead.hcrc) {
        if (s.pending + 2 > s.pending_buf_size) {
          flush_pending(strm);
          if (s.pending !== 0) {
            s.last_flush = -1;
            return Z_OK$3;
          }
        }
        put_byte(s, strm.adler & 255);
        put_byte(s, strm.adler >> 8 & 255);
        strm.adler = 0;
      }
      s.status = BUSY_STATE;
      flush_pending(strm);
      if (s.pending !== 0) {
        s.last_flush = -1;
        return Z_OK$3;
      }
    }
    if (strm.avail_in !== 0 || s.lookahead !== 0 || flush !== Z_NO_FLUSH$2 && s.status !== FINISH_STATE) {
      let bstate = s.level === 0 ? deflate_stored(s, flush) : s.strategy === Z_HUFFMAN_ONLY ? deflate_huff(s, flush) : s.strategy === Z_RLE ? deflate_rle(s, flush) : configuration_table[s.level].func(s, flush);
      if (bstate === BS_FINISH_STARTED || bstate === BS_FINISH_DONE) {
        s.status = FINISH_STATE;
      }
      if (bstate === BS_NEED_MORE || bstate === BS_FINISH_STARTED) {
        if (strm.avail_out === 0) {
          s.last_flush = -1;
        }
        return Z_OK$3;
      }
      if (bstate === BS_BLOCK_DONE) {
        if (flush === Z_PARTIAL_FLUSH) {
          _tr_align(s);
        } else if (flush !== Z_BLOCK$1) {
          _tr_stored_block(s, 0, 0, false);
          if (flush === Z_FULL_FLUSH$1) {
            zero(s.head);
            if (s.lookahead === 0) {
              s.strstart = 0;
              s.block_start = 0;
              s.insert = 0;
            }
          }
        }
        flush_pending(strm);
        if (strm.avail_out === 0) {
          s.last_flush = -1;
          return Z_OK$3;
        }
      }
    }
    if (flush !== Z_FINISH$3) {
      return Z_OK$3;
    }
    if (s.wrap <= 0) {
      return Z_STREAM_END$3;
    }
    if (s.wrap === 2) {
      put_byte(s, strm.adler & 255);
      put_byte(s, strm.adler >> 8 & 255);
      put_byte(s, strm.adler >> 16 & 255);
      put_byte(s, strm.adler >> 24 & 255);
      put_byte(s, strm.total_in & 255);
      put_byte(s, strm.total_in >> 8 & 255);
      put_byte(s, strm.total_in >> 16 & 255);
      put_byte(s, strm.total_in >> 24 & 255);
    } else {
      putShortMSB(s, strm.adler >>> 16);
      putShortMSB(s, strm.adler & 65535);
    }
    flush_pending(strm);
    if (s.wrap > 0) {
      s.wrap = -s.wrap;
    }
    return s.pending !== 0 ? Z_OK$3 : Z_STREAM_END$3;
  };
  var deflateEnd = (strm) => {
    if (deflateStateCheck(strm)) {
      return Z_STREAM_ERROR$2;
    }
    const status = strm.state.status;
    strm.state = null;
    return status === BUSY_STATE ? err(strm, Z_DATA_ERROR$2) : Z_OK$3;
  };
  var deflateSetDictionary = (strm, dictionary) => {
    let dictLength = dictionary.length;
    if (deflateStateCheck(strm)) {
      return Z_STREAM_ERROR$2;
    }
    const s = strm.state;
    const wrap = s.wrap;
    if (wrap === 2 || wrap === 1 && s.status !== INIT_STATE || s.lookahead) {
      return Z_STREAM_ERROR$2;
    }
    if (wrap === 1) {
      strm.adler = adler32_1(strm.adler, dictionary, dictLength, 0);
    }
    s.wrap = 0;
    if (dictLength >= s.w_size) {
      if (wrap === 0) {
        zero(s.head);
        s.strstart = 0;
        s.block_start = 0;
        s.insert = 0;
      }
      let tmpDict = new Uint8Array(s.w_size);
      tmpDict.set(dictionary.subarray(dictLength - s.w_size, dictLength), 0);
      dictionary = tmpDict;
      dictLength = s.w_size;
    }
    const avail = strm.avail_in;
    const next = strm.next_in;
    const input = strm.input;
    strm.avail_in = dictLength;
    strm.next_in = 0;
    strm.input = dictionary;
    fill_window(s);
    while (s.lookahead >= MIN_MATCH) {
      let str = s.strstart;
      let n2 = s.lookahead - (MIN_MATCH - 1);
      do {
        INSERT_STRING(s, str);
        str++;
      } while (--n2);
      s.strstart = str;
      s.lookahead = MIN_MATCH - 1;
      fill_window(s);
    }
    s.strstart += s.lookahead;
    s.block_start = s.strstart;
    s.insert = s.lookahead;
    s.lookahead = 0;
    s.match_length = s.prev_length = MIN_MATCH - 1;
    s.match_available = 0;
    strm.next_in = next;
    strm.input = input;
    strm.avail_in = avail;
    s.wrap = wrap;
    return Z_OK$3;
  };
  var deflateInit_1 = deflateInit;
  var deflateInit2_1 = deflateInit2;
  var deflateReset_1 = deflateReset;
  var deflateResetKeep_1 = deflateResetKeep;
  var deflateSetHeader_1 = deflateSetHeader;
  var deflate_2$1 = deflate$2;
  var deflateEnd_1 = deflateEnd;
  var deflateSetDictionary_1 = deflateSetDictionary;
  var deflateInfo = "pako deflate (from Nodeca project)";
  var deflate_1$2 = {
    deflateInit: deflateInit_1,
    deflateInit2: deflateInit2_1,
    deflateReset: deflateReset_1,
    deflateResetKeep: deflateResetKeep_1,
    deflateSetHeader: deflateSetHeader_1,
    deflate: deflate_2$1,
    deflateEnd: deflateEnd_1,
    deflateSetDictionary: deflateSetDictionary_1,
    deflateInfo
  };
  var _has = (obj, key3) => {
    return Object.prototype.hasOwnProperty.call(obj, key3);
  };
  var assign = function(obj) {
    const sources = Array.prototype.slice.call(arguments, 1);
    while (sources.length) {
      const source = sources.shift();
      if (!source) {
        continue;
      }
      if (typeof source !== "object") {
        throw new TypeError(source + "must be non-object");
      }
      for (const p in source) {
        if (_has(source, p)) {
          obj[p] = source[p];
        }
      }
    }
    return obj;
  };
  var flattenChunks = (chunks) => {
    let len = 0;
    for (let i = 0, l = chunks.length; i < l; i++) {
      len += chunks[i].length;
    }
    const result = new Uint8Array(len);
    for (let i = 0, pos = 0, l = chunks.length; i < l; i++) {
      let chunk = chunks[i];
      result.set(chunk, pos);
      pos += chunk.length;
    }
    return result;
  };
  var common = {
    assign,
    flattenChunks
  };
  var STR_APPLY_UIA_OK = true;
  try {
    String.fromCharCode.apply(null, new Uint8Array(1));
  } catch (__) {
    STR_APPLY_UIA_OK = false;
  }
  var _utf8len = new Uint8Array(256);
  for (let q = 0; q < 256; q++) {
    _utf8len[q] = q >= 252 ? 6 : q >= 248 ? 5 : q >= 240 ? 4 : q >= 224 ? 3 : q >= 192 ? 2 : 1;
  }
  _utf8len[254] = _utf8len[255] = 1;
  var string2buf = (str) => {
    if (typeof TextEncoder === "function" && TextEncoder.prototype.encode) {
      return new TextEncoder().encode(str);
    }
    let buf, c, c2, m_pos, i, str_len = str.length, buf_len = 0;
    for (m_pos = 0; m_pos < str_len; m_pos++) {
      c = str.charCodeAt(m_pos);
      if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
        c2 = str.charCodeAt(m_pos + 1);
        if ((c2 & 64512) === 56320) {
          c = 65536 + (c - 55296 << 10) + (c2 - 56320);
          m_pos++;
        }
      }
      buf_len += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
    }
    buf = new Uint8Array(buf_len);
    for (i = 0, m_pos = 0; i < buf_len; m_pos++) {
      c = str.charCodeAt(m_pos);
      if ((c & 64512) === 55296 && m_pos + 1 < str_len) {
        c2 = str.charCodeAt(m_pos + 1);
        if ((c2 & 64512) === 56320) {
          c = 65536 + (c - 55296 << 10) + (c2 - 56320);
          m_pos++;
        }
      }
      if (c < 128) {
        buf[i++] = c;
      } else if (c < 2048) {
        buf[i++] = 192 | c >>> 6;
        buf[i++] = 128 | c & 63;
      } else if (c < 65536) {
        buf[i++] = 224 | c >>> 12;
        buf[i++] = 128 | c >>> 6 & 63;
        buf[i++] = 128 | c & 63;
      } else {
        buf[i++] = 240 | c >>> 18;
        buf[i++] = 128 | c >>> 12 & 63;
        buf[i++] = 128 | c >>> 6 & 63;
        buf[i++] = 128 | c & 63;
      }
    }
    return buf;
  };
  var buf2binstring = (buf, len) => {
    if (len < 65534) {
      if (buf.subarray && STR_APPLY_UIA_OK) {
        return String.fromCharCode.apply(null, buf.length === len ? buf : buf.subarray(0, len));
      }
    }
    let result = "";
    for (let i = 0; i < len; i++) {
      result += String.fromCharCode(buf[i]);
    }
    return result;
  };
  var buf2string = (buf, max) => {
    const len = max || buf.length;
    if (typeof TextDecoder === "function" && TextDecoder.prototype.decode) {
      return new TextDecoder().decode(buf.subarray(0, max));
    }
    let i, out;
    const utf16buf = new Array(len * 2);
    for (out = 0, i = 0; i < len; ) {
      let c = buf[i++];
      if (c < 128) {
        utf16buf[out++] = c;
        continue;
      }
      let c_len = _utf8len[c];
      if (c_len > 4) {
        utf16buf[out++] = 65533;
        i += c_len - 1;
        continue;
      }
      c &= c_len === 2 ? 31 : c_len === 3 ? 15 : 7;
      while (c_len > 1 && i < len) {
        c = c << 6 | buf[i++] & 63;
        c_len--;
      }
      if (c_len > 1) {
        utf16buf[out++] = 65533;
        continue;
      }
      if (c < 65536) {
        utf16buf[out++] = c;
      } else {
        c -= 65536;
        utf16buf[out++] = 55296 | c >> 10 & 1023;
        utf16buf[out++] = 56320 | c & 1023;
      }
    }
    return buf2binstring(utf16buf, out);
  };
  var utf8border = (buf, max) => {
    max = max || buf.length;
    if (max > buf.length) {
      max = buf.length;
    }
    let pos = max - 1;
    while (pos >= 0 && (buf[pos] & 192) === 128) {
      pos--;
    }
    if (pos < 0) {
      return max;
    }
    if (pos === 0) {
      return max;
    }
    return pos + _utf8len[buf[pos]] > max ? pos : max;
  };
  var strings = {
    string2buf,
    buf2string,
    utf8border
  };
  function ZStream() {
    this.input = null;
    this.next_in = 0;
    this.avail_in = 0;
    this.total_in = 0;
    this.output = null;
    this.next_out = 0;
    this.avail_out = 0;
    this.total_out = 0;
    this.msg = "";
    this.state = null;
    this.data_type = 2;
    this.adler = 0;
  }
  var zstream = ZStream;
  var toString$1 = Object.prototype.toString;
  var {
    Z_NO_FLUSH: Z_NO_FLUSH$1,
    Z_SYNC_FLUSH,
    Z_FULL_FLUSH,
    Z_FINISH: Z_FINISH$2,
    Z_OK: Z_OK$2,
    Z_STREAM_END: Z_STREAM_END$2,
    Z_DEFAULT_COMPRESSION,
    Z_DEFAULT_STRATEGY,
    Z_DEFLATED: Z_DEFLATED$1
  } = constants$2;
  var defaultOptions$1 = {
    level: Z_DEFAULT_COMPRESSION,
    method: Z_DEFLATED$1,
    chunkSize: 16384,
    windowBits: 15,
    memLevel: 8,
    strategy: Z_DEFAULT_STRATEGY,
    legacyHash: true
  };
  function Deflate$1(options) {
    this.options = common.assign({}, defaultOptions$1, options || {});
    let opt = this.options;
    if (opt.raw && opt.windowBits > 0) {
      opt.windowBits = -opt.windowBits;
    } else if (opt.gzip && opt.windowBits > 0 && opt.windowBits < 16) {
      opt.windowBits += 16;
    }
    this.err = 0;
    this.msg = "";
    this.ended = false;
    this.chunks = [];
    this.strm = new zstream();
    this.strm.avail_out = 0;
    let status = deflate_1$2.deflateInit2(
      this.strm,
      opt.level,
      opt.method,
      opt.windowBits,
      opt.memLevel,
      opt.strategy,
      opt.legacyHash
    );
    if (status !== Z_OK$2) {
      throw new Error(messages[status]);
    }
    if (opt.header) {
      deflate_1$2.deflateSetHeader(this.strm, opt.header);
    }
    if (opt.dictionary) {
      let dict;
      if (typeof opt.dictionary === "string") {
        dict = strings.string2buf(opt.dictionary);
      } else if (toString$1.call(opt.dictionary) === "[object ArrayBuffer]") {
        dict = new Uint8Array(opt.dictionary);
      } else {
        dict = opt.dictionary;
      }
      status = deflate_1$2.deflateSetDictionary(this.strm, dict);
      if (status !== Z_OK$2) {
        throw new Error(messages[status]);
      }
      this._dict_set = true;
    }
  }
  Deflate$1.prototype.push = function(data, flush_mode) {
    const strm = this.strm;
    const chunkSize = this.options.chunkSize;
    let status, _flush_mode;
    if (this.ended) {
      return false;
    }
    if (flush_mode === ~~flush_mode) _flush_mode = flush_mode;
    else _flush_mode = flush_mode === true ? Z_FINISH$2 : Z_NO_FLUSH$1;
    if (typeof data === "string") {
      strm.input = strings.string2buf(data);
    } else if (toString$1.call(data) === "[object ArrayBuffer]") {
      strm.input = new Uint8Array(data);
    } else {
      strm.input = data;
    }
    strm.next_in = 0;
    strm.avail_in = strm.input.length;
    for (; ; ) {
      if (strm.avail_out === 0) {
        strm.output = new Uint8Array(chunkSize);
        strm.next_out = 0;
        strm.avail_out = chunkSize;
      }
      if ((_flush_mode === Z_SYNC_FLUSH || _flush_mode === Z_FULL_FLUSH) && strm.avail_out <= 6) {
        this.onData(strm.output.subarray(0, strm.next_out));
        strm.avail_out = 0;
        continue;
      }
      status = deflate_1$2.deflate(strm, _flush_mode);
      if (status === Z_STREAM_END$2) {
        if (strm.next_out > 0) {
          this.onData(strm.output.subarray(0, strm.next_out));
        }
        status = deflate_1$2.deflateEnd(this.strm);
        this.onEnd(status);
        this.ended = true;
        return status === Z_OK$2;
      }
      if (strm.avail_out === 0) {
        this.onData(strm.output);
        continue;
      }
      if (_flush_mode > 0 && strm.next_out > 0) {
        this.onData(strm.output.subarray(0, strm.next_out));
        strm.avail_out = 0;
        continue;
      }
      if (strm.avail_in === 0) break;
    }
    return true;
  };
  Deflate$1.prototype.onData = function(chunk) {
    this.chunks.push(chunk);
  };
  Deflate$1.prototype.onEnd = function(status) {
    if (status === Z_OK$2) {
      this.result = common.flattenChunks(this.chunks);
    }
    this.chunks = [];
    this.err = status;
    this.msg = this.strm.msg;
  };
  function deflate$1(input, options) {
    const deflator = new Deflate$1(options);
    deflator.push(input, true);
    if (deflator.err) {
      throw deflator.msg || messages[deflator.err];
    }
    return deflator.result;
  }
  function deflateRaw$1(input, options) {
    options = options || {};
    options.raw = true;
    return deflate$1(input, options);
  }
  function gzip$1(input, options) {
    options = options || {};
    options.gzip = true;
    return deflate$1(input, options);
  }
  var Deflate_1$1 = Deflate$1;
  var deflate_2 = deflate$1;
  var deflateRaw_1$1 = deflateRaw$1;
  var gzip_1$1 = gzip$1;
  var constants$1 = constants$2;
  var deflate_1$1 = {
    Deflate: Deflate_1$1,
    deflate: deflate_2,
    deflateRaw: deflateRaw_1$1,
    gzip: gzip_1$1,
    constants: constants$1
  };
  var BAD$1 = 16209;
  var TYPE$1 = 16191;
  var inffast = function inflate_fast(strm, start) {
    let _in;
    let last;
    let _out;
    let beg;
    let end;
    let dmax;
    let wsize;
    let whave;
    let wnext;
    let s_window;
    let hold;
    let bits;
    let lcode;
    let dcode;
    let lmask;
    let dmask;
    let here;
    let op;
    let len;
    let dist;
    let from;
    let from_source;
    let input, output;
    const state = strm.state;
    _in = strm.next_in;
    input = strm.input;
    last = _in + (strm.avail_in - 5);
    _out = strm.next_out;
    output = strm.output;
    beg = _out - (start - strm.avail_out);
    end = _out + (strm.avail_out - 257);
    dmax = state.dmax;
    wsize = state.wsize;
    whave = state.whave;
    wnext = state.wnext;
    s_window = state.window;
    hold = state.hold;
    bits = state.bits;
    lcode = state.lencode;
    dcode = state.distcode;
    lmask = (1 << state.lenbits) - 1;
    dmask = (1 << state.distbits) - 1;
    top:
      do {
        if (bits < 15) {
          hold += input[_in++] << bits;
          bits += 8;
          hold += input[_in++] << bits;
          bits += 8;
        }
        here = lcode[hold & lmask];
        dolen:
          for (; ; ) {
            op = here >>> 24;
            hold >>>= op;
            bits -= op;
            op = here >>> 16 & 255;
            if (op === 0) {
              output[_out++] = here & 65535;
            } else if (op & 16) {
              len = here & 65535;
              op &= 15;
              if (op) {
                if (bits < op) {
                  hold += input[_in++] << bits;
                  bits += 8;
                }
                len += hold & (1 << op) - 1;
                hold >>>= op;
                bits -= op;
              }
              if (bits < 15) {
                hold += input[_in++] << bits;
                bits += 8;
                hold += input[_in++] << bits;
                bits += 8;
              }
              here = dcode[hold & dmask];
              dodist:
                for (; ; ) {
                  op = here >>> 24;
                  hold >>>= op;
                  bits -= op;
                  op = here >>> 16 & 255;
                  if (op & 16) {
                    dist = here & 65535;
                    op &= 15;
                    if (bits < op) {
                      hold += input[_in++] << bits;
                      bits += 8;
                      if (bits < op) {
                        hold += input[_in++] << bits;
                        bits += 8;
                      }
                    }
                    dist += hold & (1 << op) - 1;
                    if (dist > dmax) {
                      strm.msg = "invalid distance too far back";
                      state.mode = BAD$1;
                      break top;
                    }
                    hold >>>= op;
                    bits -= op;
                    op = _out - beg;
                    if (dist > op) {
                      op = dist - op;
                      if (op > whave) {
                        if (state.sane) {
                          strm.msg = "invalid distance too far back";
                          state.mode = BAD$1;
                          break top;
                        }
                      }
                      from = 0;
                      from_source = s_window;
                      if (wnext === 0) {
                        from += wsize - op;
                        if (op < len) {
                          len -= op;
                          do {
                            output[_out++] = s_window[from++];
                          } while (--op);
                          from = _out - dist;
                          from_source = output;
                        }
                      } else if (wnext < op) {
                        from += wsize + wnext - op;
                        op -= wnext;
                        if (op < len) {
                          len -= op;
                          do {
                            output[_out++] = s_window[from++];
                          } while (--op);
                          from = 0;
                          if (wnext < len) {
                            op = wnext;
                            len -= op;
                            do {
                              output[_out++] = s_window[from++];
                            } while (--op);
                            from = _out - dist;
                            from_source = output;
                          }
                        }
                      } else {
                        from += wnext - op;
                        if (op < len) {
                          len -= op;
                          do {
                            output[_out++] = s_window[from++];
                          } while (--op);
                          from = _out - dist;
                          from_source = output;
                        }
                      }
                      while (len > 2) {
                        output[_out++] = from_source[from++];
                        output[_out++] = from_source[from++];
                        output[_out++] = from_source[from++];
                        len -= 3;
                      }
                      if (len) {
                        output[_out++] = from_source[from++];
                        if (len > 1) {
                          output[_out++] = from_source[from++];
                        }
                      }
                    } else {
                      from = _out - dist;
                      do {
                        output[_out++] = output[from++];
                        output[_out++] = output[from++];
                        output[_out++] = output[from++];
                        len -= 3;
                      } while (len > 2);
                      if (len) {
                        output[_out++] = output[from++];
                        if (len > 1) {
                          output[_out++] = output[from++];
                        }
                      }
                    }
                  } else if ((op & 64) === 0) {
                    here = dcode[(here & 65535) + (hold & (1 << op) - 1)];
                    continue dodist;
                  } else {
                    strm.msg = "invalid distance code";
                    state.mode = BAD$1;
                    break top;
                  }
                  break;
                }
            } else if ((op & 64) === 0) {
              here = lcode[(here & 65535) + (hold & (1 << op) - 1)];
              continue dolen;
            } else if (op & 32) {
              state.mode = TYPE$1;
              break top;
            } else {
              strm.msg = "invalid literal/length code";
              state.mode = BAD$1;
              break top;
            }
            break;
          }
      } while (_in < last && _out < end);
    len = bits >> 3;
    _in -= len;
    bits -= len << 3;
    hold &= (1 << bits) - 1;
    strm.next_in = _in;
    strm.next_out = _out;
    strm.avail_in = _in < last ? 5 + (last - _in) : 5 - (_in - last);
    strm.avail_out = _out < end ? 257 + (end - _out) : 257 - (_out - end);
    state.hold = hold;
    state.bits = bits;
    return;
  };
  var MAXBITS = 15;
  var ENOUGH_LENS$1 = 852;
  var ENOUGH_DISTS$1 = 592;
  var CODES$1 = 0;
  var LENS$1 = 1;
  var DISTS$1 = 2;
  var lbase = new Uint16Array([
    /* Length codes 257..285 base */
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    11,
    13,
    15,
    17,
    19,
    23,
    27,
    31,
    35,
    43,
    51,
    59,
    67,
    83,
    99,
    115,
    131,
    163,
    195,
    227,
    258,
    0,
    0
  ]);
  var lext = new Uint8Array([
    /* Length codes 257..285 extra */
    16,
    16,
    16,
    16,
    16,
    16,
    16,
    16,
    17,
    17,
    17,
    17,
    18,
    18,
    18,
    18,
    19,
    19,
    19,
    19,
    20,
    20,
    20,
    20,
    21,
    21,
    21,
    21,
    16,
    199,
    75
  ]);
  var dbase = new Uint16Array([
    /* Distance codes 0..29 base */
    1,
    2,
    3,
    4,
    5,
    7,
    9,
    13,
    17,
    25,
    33,
    49,
    65,
    97,
    129,
    193,
    257,
    385,
    513,
    769,
    1025,
    1537,
    2049,
    3073,
    4097,
    6145,
    8193,
    12289,
    16385,
    24577,
    0,
    0
  ]);
  var dext = new Uint8Array([
    /* Distance codes 0..29 extra */
    16,
    16,
    16,
    16,
    17,
    17,
    18,
    18,
    19,
    19,
    20,
    20,
    21,
    21,
    22,
    22,
    23,
    23,
    24,
    24,
    25,
    25,
    26,
    26,
    27,
    27,
    28,
    28,
    29,
    29,
    64,
    64
  ]);
  var inflate_table = (type, lens, lens_index, codes, table, table_index, work, opts) => {
    const bits = opts.bits;
    let len = 0;
    let sym = 0;
    let min = 0, max = 0;
    let root = 0;
    let curr = 0;
    let drop = 0;
    let left = 0;
    let used = 0;
    let huff = 0;
    let incr;
    let fill;
    let low;
    let mask;
    let next;
    let base2 = null;
    let match;
    const count = new Uint16Array(MAXBITS + 1);
    const offs = new Uint16Array(MAXBITS + 1);
    let extra = null;
    let here_bits, here_op, here_val;
    for (len = 0; len <= MAXBITS; len++) {
      count[len] = 0;
    }
    for (sym = 0; sym < codes; sym++) {
      count[lens[lens_index + sym]]++;
    }
    root = bits;
    for (max = MAXBITS; max >= 1; max--) {
      if (count[max] !== 0) {
        break;
      }
    }
    if (root > max) {
      root = max;
    }
    if (max === 0) {
      table[table_index++] = 1 << 24 | 64 << 16 | 0;
      table[table_index++] = 1 << 24 | 64 << 16 | 0;
      opts.bits = 1;
      return 0;
    }
    for (min = 1; min < max; min++) {
      if (count[min] !== 0) {
        break;
      }
    }
    if (root < min) {
      root = min;
    }
    left = 1;
    for (len = 1; len <= MAXBITS; len++) {
      left <<= 1;
      left -= count[len];
      if (left < 0) {
        return -1;
      }
    }
    if (left > 0 && (type === CODES$1 || max !== 1)) {
      return -1;
    }
    offs[1] = 0;
    for (len = 1; len < MAXBITS; len++) {
      offs[len + 1] = offs[len] + count[len];
    }
    for (sym = 0; sym < codes; sym++) {
      if (lens[lens_index + sym] !== 0) {
        work[offs[lens[lens_index + sym]]++] = sym;
      }
    }
    if (type === CODES$1) {
      base2 = extra = work;
      match = 20;
    } else if (type === LENS$1) {
      base2 = lbase;
      extra = lext;
      match = 257;
    } else {
      base2 = dbase;
      extra = dext;
      match = 0;
    }
    huff = 0;
    sym = 0;
    len = min;
    next = table_index;
    curr = root;
    drop = 0;
    low = -1;
    used = 1 << root;
    mask = used - 1;
    if (type === LENS$1 && used > ENOUGH_LENS$1 || type === DISTS$1 && used > ENOUGH_DISTS$1) {
      return 1;
    }
    for (; ; ) {
      here_bits = len - drop;
      if (work[sym] + 1 < match) {
        here_op = 0;
        here_val = work[sym];
      } else if (work[sym] >= match) {
        here_op = extra[work[sym] - match];
        here_val = base2[work[sym] - match];
      } else {
        here_op = 32 + 64;
        here_val = 0;
      }
      incr = 1 << len - drop;
      fill = 1 << curr;
      min = fill;
      do {
        fill -= incr;
        table[next + (huff >> drop) + fill] = here_bits << 24 | here_op << 16 | here_val | 0;
      } while (fill !== 0);
      incr = 1 << len - 1;
      while (huff & incr) {
        incr >>= 1;
      }
      if (incr !== 0) {
        huff &= incr - 1;
        huff += incr;
      } else {
        huff = 0;
      }
      sym++;
      if (--count[len] === 0) {
        if (len === max) {
          break;
        }
        len = lens[lens_index + work[sym]];
      }
      if (len > root && (huff & mask) !== low) {
        if (drop === 0) {
          drop = root;
        }
        next += min;
        curr = len - drop;
        left = 1 << curr;
        while (curr + drop < max) {
          left -= count[curr + drop];
          if (left <= 0) {
            break;
          }
          curr++;
          left <<= 1;
        }
        used += 1 << curr;
        if (type === LENS$1 && used > ENOUGH_LENS$1 || type === DISTS$1 && used > ENOUGH_DISTS$1) {
          return 1;
        }
        low = huff & mask;
        table[low] = root << 24 | curr << 16 | next - table_index | 0;
      }
    }
    if (huff !== 0) {
      table[next + huff] = len - drop << 24 | 64 << 16 | 0;
    }
    opts.bits = root;
    return 0;
  };
  var inftrees = inflate_table;
  var CODES = 0;
  var LENS = 1;
  var DISTS = 2;
  var {
    Z_FINISH: Z_FINISH$1,
    Z_BLOCK,
    Z_TREES,
    Z_OK: Z_OK$1,
    Z_STREAM_END: Z_STREAM_END$1,
    Z_NEED_DICT: Z_NEED_DICT$1,
    Z_STREAM_ERROR: Z_STREAM_ERROR$1,
    Z_DATA_ERROR: Z_DATA_ERROR$1,
    Z_MEM_ERROR: Z_MEM_ERROR$1,
    Z_BUF_ERROR: Z_BUF_ERROR$1,
    Z_DEFLATED
  } = constants$2;
  var HEAD = 16180;
  var FLAGS = 16181;
  var TIME = 16182;
  var OS = 16183;
  var EXLEN = 16184;
  var EXTRA = 16185;
  var NAME = 16186;
  var COMMENT = 16187;
  var HCRC = 16188;
  var DICTID = 16189;
  var DICT = 16190;
  var TYPE = 16191;
  var TYPEDO = 16192;
  var STORED = 16193;
  var COPY_ = 16194;
  var COPY = 16195;
  var TABLE = 16196;
  var LENLENS = 16197;
  var CODELENS = 16198;
  var LEN_ = 16199;
  var LEN = 16200;
  var LENEXT = 16201;
  var DIST = 16202;
  var DISTEXT = 16203;
  var MATCH = 16204;
  var LIT = 16205;
  var CHECK = 16206;
  var LENGTH = 16207;
  var DONE = 16208;
  var BAD = 16209;
  var MEM = 16210;
  var SYNC = 16211;
  var ENOUGH_LENS = 852;
  var ENOUGH_DISTS = 592;
  var MAX_WBITS = 15;
  var DEF_WBITS = MAX_WBITS;
  var zswap32 = (q) => {
    return (q >>> 24 & 255) + (q >>> 8 & 65280) + ((q & 65280) << 8) + ((q & 255) << 24);
  };
  function InflateState() {
    this.strm = null;
    this.mode = 0;
    this.last = false;
    this.wrap = 0;
    this.havedict = false;
    this.flags = 0;
    this.dmax = 0;
    this.check = 0;
    this.total = 0;
    this.head = null;
    this.wbits = 0;
    this.wsize = 0;
    this.whave = 0;
    this.wnext = 0;
    this.window = null;
    this.hold = 0;
    this.bits = 0;
    this.length = 0;
    this.offset = 0;
    this.extra = 0;
    this.lencode = null;
    this.distcode = null;
    this.lenbits = 0;
    this.distbits = 0;
    this.ncode = 0;
    this.nlen = 0;
    this.ndist = 0;
    this.have = 0;
    this.next = null;
    this.lens = new Uint16Array(320);
    this.work = new Uint16Array(288);
    this.lendyn = null;
    this.distdyn = null;
    this.sane = 0;
    this.back = 0;
    this.was = 0;
  }
  var inflateStateCheck = (strm) => {
    if (!strm) {
      return 1;
    }
    const state = strm.state;
    if (!state || state.strm !== strm || state.mode < HEAD || state.mode > SYNC) {
      return 1;
    }
    return 0;
  };
  var inflateResetKeep = (strm) => {
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    const state = strm.state;
    strm.total_in = strm.total_out = state.total = 0;
    strm.msg = "";
    if (state.wrap) {
      strm.adler = state.wrap & 1;
    }
    state.mode = HEAD;
    state.last = 0;
    state.havedict = 0;
    state.flags = -1;
    state.dmax = 32768;
    state.head = null;
    state.hold = 0;
    state.bits = 0;
    state.lencode = state.lendyn = new Int32Array(ENOUGH_LENS);
    state.distcode = state.distdyn = new Int32Array(ENOUGH_DISTS);
    state.sane = 1;
    state.back = -1;
    return Z_OK$1;
  };
  var inflateReset = (strm) => {
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    const state = strm.state;
    state.wsize = 0;
    state.whave = 0;
    state.wnext = 0;
    return inflateResetKeep(strm);
  };
  var inflateReset2 = (strm, windowBits) => {
    let wrap;
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    const state = strm.state;
    if (windowBits < 0) {
      wrap = 0;
      windowBits = -windowBits;
    } else {
      wrap = (windowBits >> 4) + 5;
      if (windowBits < 48) {
        windowBits &= 15;
      }
    }
    if (windowBits && (windowBits < 8 || windowBits > 15)) {
      return Z_STREAM_ERROR$1;
    }
    if (state.window !== null && state.wbits !== windowBits) {
      state.window = null;
    }
    state.wrap = wrap;
    state.wbits = windowBits;
    return inflateReset(strm);
  };
  var inflateInit2 = (strm, windowBits) => {
    if (!strm) {
      return Z_STREAM_ERROR$1;
    }
    const state = new InflateState();
    strm.state = state;
    state.strm = strm;
    state.window = null;
    state.mode = HEAD;
    const ret = inflateReset2(strm, windowBits);
    if (ret !== Z_OK$1) {
      strm.state = null;
    }
    return ret;
  };
  var inflateInit = (strm) => {
    return inflateInit2(strm, DEF_WBITS);
  };
  var virgin = true;
  var lenfix;
  var distfix;
  var fixedtables = (state) => {
    if (virgin) {
      lenfix = new Int32Array(512);
      distfix = new Int32Array(32);
      let sym = 0;
      while (sym < 144) {
        state.lens[sym++] = 8;
      }
      while (sym < 256) {
        state.lens[sym++] = 9;
      }
      while (sym < 280) {
        state.lens[sym++] = 7;
      }
      while (sym < 288) {
        state.lens[sym++] = 8;
      }
      inftrees(LENS, state.lens, 0, 288, lenfix, 0, state.work, { bits: 9 });
      sym = 0;
      while (sym < 32) {
        state.lens[sym++] = 5;
      }
      inftrees(DISTS, state.lens, 0, 32, distfix, 0, state.work, { bits: 5 });
      virgin = false;
    }
    state.lencode = lenfix;
    state.lenbits = 9;
    state.distcode = distfix;
    state.distbits = 5;
  };
  var updatewindow = (strm, src, end, copy) => {
    let dist;
    const state = strm.state;
    if (state.window === null) {
      state.window = new Uint8Array(1 << state.wbits);
    }
    if (state.wsize === 0) {
      state.wsize = 1 << state.wbits;
      state.wnext = 0;
      state.whave = 0;
    }
    if (copy >= state.wsize) {
      state.window.set(src.subarray(end - state.wsize, end), 0);
      state.wnext = 0;
      state.whave = state.wsize;
    } else {
      dist = state.wsize - state.wnext;
      if (dist > copy) {
        dist = copy;
      }
      state.window.set(src.subarray(end - copy, end - copy + dist), state.wnext);
      copy -= dist;
      if (copy) {
        state.window.set(src.subarray(end - copy, end), 0);
        state.wnext = copy;
        state.whave = state.wsize;
      } else {
        state.wnext += dist;
        if (state.wnext === state.wsize) {
          state.wnext = 0;
        }
        if (state.whave < state.wsize) {
          state.whave += dist;
        }
      }
    }
    return 0;
  };
  var inflate$2 = (strm, flush) => {
    let state;
    let input, output;
    let next;
    let put;
    let have, left;
    let hold;
    let bits;
    let _in, _out;
    let copy;
    let from;
    let from_source;
    let here = 0;
    let here_bits, here_op, here_val;
    let last_bits, last_op, last_val;
    let len;
    let ret;
    const hbuf = new Uint8Array(4);
    let opts;
    let n2;
    const order = (
      /* permutation of code lengths */
      new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15])
    );
    if (inflateStateCheck(strm) || !strm.output || !strm.input && strm.avail_in !== 0) {
      return Z_STREAM_ERROR$1;
    }
    state = strm.state;
    if (state.mode === TYPE) {
      state.mode = TYPEDO;
    }
    put = strm.next_out;
    output = strm.output;
    left = strm.avail_out;
    next = strm.next_in;
    input = strm.input;
    have = strm.avail_in;
    hold = state.hold;
    bits = state.bits;
    _in = have;
    _out = left;
    ret = Z_OK$1;
    inf_leave:
      for (; ; ) {
        switch (state.mode) {
          case HEAD:
            if (state.wrap === 0) {
              state.mode = TYPEDO;
              break;
            }
            while (bits < 16) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (state.wrap & 2 && hold === 35615) {
              if (state.wbits === 0) {
                state.wbits = 15;
              }
              state.check = 0;
              hbuf[0] = hold & 255;
              hbuf[1] = hold >>> 8 & 255;
              state.check = crc32_1(state.check, hbuf, 2, 0);
              hold = 0;
              bits = 0;
              state.mode = FLAGS;
              break;
            }
            if (state.head) {
              state.head.done = false;
            }
            if (!(state.wrap & 1) || /* check if zlib header allowed */
            (((hold & 255) << 8) + (hold >> 8)) % 31) {
              strm.msg = "incorrect header check";
              state.mode = BAD;
              break;
            }
            if ((hold & 15) !== Z_DEFLATED) {
              strm.msg = "unknown compression method";
              state.mode = BAD;
              break;
            }
            hold >>>= 4;
            bits -= 4;
            len = (hold & 15) + 8;
            if (state.wbits === 0) {
              state.wbits = len;
            }
            if (len > 15 || len > state.wbits) {
              strm.msg = "invalid window size";
              state.mode = BAD;
              break;
            }
            state.dmax = 1 << state.wbits;
            state.flags = 0;
            strm.adler = state.check = 1;
            state.mode = hold & 512 ? DICTID : TYPE;
            hold = 0;
            bits = 0;
            break;
          case FLAGS:
            while (bits < 16) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.flags = hold;
            if ((state.flags & 255) !== Z_DEFLATED) {
              strm.msg = "unknown compression method";
              state.mode = BAD;
              break;
            }
            if (state.flags & 57344) {
              strm.msg = "unknown header flags set";
              state.mode = BAD;
              break;
            }
            if (state.head) {
              state.head.text = hold >> 8 & 1;
            }
            if (state.flags & 512 && state.wrap & 4) {
              hbuf[0] = hold & 255;
              hbuf[1] = hold >>> 8 & 255;
              state.check = crc32_1(state.check, hbuf, 2, 0);
            }
            hold = 0;
            bits = 0;
            state.mode = TIME;
          case TIME:
            while (bits < 32) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (state.head) {
              state.head.time = hold;
            }
            if (state.flags & 512 && state.wrap & 4) {
              hbuf[0] = hold & 255;
              hbuf[1] = hold >>> 8 & 255;
              hbuf[2] = hold >>> 16 & 255;
              hbuf[3] = hold >>> 24 & 255;
              state.check = crc32_1(state.check, hbuf, 4, 0);
            }
            hold = 0;
            bits = 0;
            state.mode = OS;
          case OS:
            while (bits < 16) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (state.head) {
              state.head.xflags = hold & 255;
              state.head.os = hold >> 8;
            }
            if (state.flags & 512 && state.wrap & 4) {
              hbuf[0] = hold & 255;
              hbuf[1] = hold >>> 8 & 255;
              state.check = crc32_1(state.check, hbuf, 2, 0);
            }
            hold = 0;
            bits = 0;
            state.mode = EXLEN;
          case EXLEN:
            if (state.flags & 1024) {
              while (bits < 16) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              state.length = hold;
              if (state.head) {
                state.head.extra_len = hold;
              }
              if (state.flags & 512 && state.wrap & 4) {
                hbuf[0] = hold & 255;
                hbuf[1] = hold >>> 8 & 255;
                state.check = crc32_1(state.check, hbuf, 2, 0);
              }
              hold = 0;
              bits = 0;
            } else if (state.head) {
              state.head.extra = null;
            }
            state.mode = EXTRA;
          case EXTRA:
            if (state.flags & 1024) {
              copy = state.length;
              if (copy > have) {
                copy = have;
              }
              if (copy) {
                if (state.head) {
                  len = state.head.extra_len - state.length;
                  if (!state.head.extra) {
                    state.head.extra = new Uint8Array(state.head.extra_len);
                  }
                  state.head.extra.set(
                    input.subarray(
                      next,
                      // extra field is limited to 65536 bytes
                      // - no need for additional size check
                      next + copy
                    ),
                    /*len + copy > state.head.extra_max - len ? state.head.extra_max : copy,*/
                    len
                  );
                }
                if (state.flags & 512 && state.wrap & 4) {
                  state.check = crc32_1(state.check, input, copy, next);
                }
                have -= copy;
                next += copy;
                state.length -= copy;
              }
              if (state.length) {
                break inf_leave;
              }
            }
            state.length = 0;
            state.mode = NAME;
          case NAME:
            if (state.flags & 2048) {
              if (have === 0) {
                break inf_leave;
              }
              copy = 0;
              do {
                len = input[next + copy++];
                if (state.head && len && state.length < 65536) {
                  state.head.name += String.fromCharCode(len);
                }
              } while (len && copy < have);
              if (state.flags & 512 && state.wrap & 4) {
                state.check = crc32_1(state.check, input, copy, next);
              }
              have -= copy;
              next += copy;
              if (len) {
                break inf_leave;
              }
            } else if (state.head) {
              state.head.name = null;
            }
            state.length = 0;
            state.mode = COMMENT;
          case COMMENT:
            if (state.flags & 4096) {
              if (have === 0) {
                break inf_leave;
              }
              copy = 0;
              do {
                len = input[next + copy++];
                if (state.head && len && state.length < 65536) {
                  state.head.comment += String.fromCharCode(len);
                }
              } while (len && copy < have);
              if (state.flags & 512 && state.wrap & 4) {
                state.check = crc32_1(state.check, input, copy, next);
              }
              have -= copy;
              next += copy;
              if (len) {
                break inf_leave;
              }
            } else if (state.head) {
              state.head.comment = null;
            }
            state.mode = HCRC;
          case HCRC:
            if (state.flags & 512) {
              while (bits < 16) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              if (state.wrap & 4 && hold !== (state.check & 65535)) {
                strm.msg = "header crc mismatch";
                state.mode = BAD;
                break;
              }
              hold = 0;
              bits = 0;
            }
            if (state.head) {
              state.head.hcrc = state.flags >> 9 & 1;
              state.head.done = true;
            }
            strm.adler = state.check = 0;
            state.mode = TYPE;
            break;
          case DICTID:
            while (bits < 32) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            strm.adler = state.check = zswap32(hold);
            hold = 0;
            bits = 0;
            state.mode = DICT;
          case DICT:
            if (state.havedict === 0) {
              strm.next_out = put;
              strm.avail_out = left;
              strm.next_in = next;
              strm.avail_in = have;
              state.hold = hold;
              state.bits = bits;
              return Z_NEED_DICT$1;
            }
            strm.adler = state.check = 1;
            state.mode = TYPE;
          case TYPE:
            if (flush === Z_BLOCK || flush === Z_TREES) {
              break inf_leave;
            }
          case TYPEDO:
            if (state.last) {
              hold >>>= bits & 7;
              bits -= bits & 7;
              state.mode = CHECK;
              break;
            }
            while (bits < 3) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.last = hold & 1;
            hold >>>= 1;
            bits -= 1;
            switch (hold & 3) {
              case 0:
                state.mode = STORED;
                break;
              case 1:
                fixedtables(state);
                state.mode = LEN_;
                if (flush === Z_TREES) {
                  hold >>>= 2;
                  bits -= 2;
                  break inf_leave;
                }
                break;
              case 2:
                state.mode = TABLE;
                break;
              case 3:
                strm.msg = "invalid block type";
                state.mode = BAD;
            }
            hold >>>= 2;
            bits -= 2;
            break;
          case STORED:
            hold >>>= bits & 7;
            bits -= bits & 7;
            while (bits < 32) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if ((hold & 65535) !== (hold >>> 16 ^ 65535)) {
              strm.msg = "invalid stored block lengths";
              state.mode = BAD;
              break;
            }
            state.length = hold & 65535;
            hold = 0;
            bits = 0;
            state.mode = COPY_;
            if (flush === Z_TREES) {
              break inf_leave;
            }
          case COPY_:
            state.mode = COPY;
          case COPY:
            copy = state.length;
            if (copy) {
              if (copy > have) {
                copy = have;
              }
              if (copy > left) {
                copy = left;
              }
              if (copy === 0) {
                break inf_leave;
              }
              output.set(input.subarray(next, next + copy), put);
              have -= copy;
              next += copy;
              left -= copy;
              put += copy;
              state.length -= copy;
              break;
            }
            state.mode = TYPE;
            break;
          case TABLE:
            while (bits < 14) {
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            state.nlen = (hold & 31) + 257;
            hold >>>= 5;
            bits -= 5;
            state.ndist = (hold & 31) + 1;
            hold >>>= 5;
            bits -= 5;
            state.ncode = (hold & 15) + 4;
            hold >>>= 4;
            bits -= 4;
            if (state.nlen > 286 || state.ndist > 30) {
              strm.msg = "too many length or distance symbols";
              state.mode = BAD;
              break;
            }
            state.have = 0;
            state.mode = LENLENS;
          case LENLENS:
            while (state.have < state.ncode) {
              while (bits < 3) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              state.lens[order[state.have++]] = hold & 7;
              hold >>>= 3;
              bits -= 3;
            }
            while (state.have < 19) {
              state.lens[order[state.have++]] = 0;
            }
            state.lencode = state.lendyn;
            state.lenbits = 7;
            opts = { bits: state.lenbits };
            ret = inftrees(CODES, state.lens, 0, 19, state.lencode, 0, state.work, opts);
            state.lenbits = opts.bits;
            if (ret) {
              strm.msg = "invalid code lengths set";
              state.mode = BAD;
              break;
            }
            state.have = 0;
            state.mode = CODELENS;
          case CODELENS:
            while (state.have < state.nlen + state.ndist) {
              for (; ; ) {
                here = state.lencode[hold & (1 << state.lenbits) - 1];
                here_bits = here >>> 24;
                here_op = here >>> 16 & 255;
                here_val = here & 65535;
                if (here_bits <= bits) {
                  break;
                }
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              if (here_val < 16) {
                hold >>>= here_bits;
                bits -= here_bits;
                state.lens[state.have++] = here_val;
              } else {
                if (here_val === 16) {
                  n2 = here_bits + 2;
                  while (bits < n2) {
                    if (have === 0) {
                      break inf_leave;
                    }
                    have--;
                    hold += input[next++] << bits;
                    bits += 8;
                  }
                  hold >>>= here_bits;
                  bits -= here_bits;
                  if (state.have === 0) {
                    strm.msg = "invalid bit length repeat";
                    state.mode = BAD;
                    break;
                  }
                  len = state.lens[state.have - 1];
                  copy = 3 + (hold & 3);
                  hold >>>= 2;
                  bits -= 2;
                } else if (here_val === 17) {
                  n2 = here_bits + 3;
                  while (bits < n2) {
                    if (have === 0) {
                      break inf_leave;
                    }
                    have--;
                    hold += input[next++] << bits;
                    bits += 8;
                  }
                  hold >>>= here_bits;
                  bits -= here_bits;
                  len = 0;
                  copy = 3 + (hold & 7);
                  hold >>>= 3;
                  bits -= 3;
                } else {
                  n2 = here_bits + 7;
                  while (bits < n2) {
                    if (have === 0) {
                      break inf_leave;
                    }
                    have--;
                    hold += input[next++] << bits;
                    bits += 8;
                  }
                  hold >>>= here_bits;
                  bits -= here_bits;
                  len = 0;
                  copy = 11 + (hold & 127);
                  hold >>>= 7;
                  bits -= 7;
                }
                if (state.have + copy > state.nlen + state.ndist) {
                  strm.msg = "invalid bit length repeat";
                  state.mode = BAD;
                  break;
                }
                while (copy--) {
                  state.lens[state.have++] = len;
                }
              }
            }
            if (state.mode === BAD) {
              break;
            }
            if (state.lens[256] === 0) {
              strm.msg = "invalid code -- missing end-of-block";
              state.mode = BAD;
              break;
            }
            state.lenbits = 9;
            opts = { bits: state.lenbits };
            ret = inftrees(LENS, state.lens, 0, state.nlen, state.lencode, 0, state.work, opts);
            state.lenbits = opts.bits;
            if (ret) {
              strm.msg = "invalid literal/lengths set";
              state.mode = BAD;
              break;
            }
            state.distbits = 6;
            state.distcode = state.distdyn;
            opts = { bits: state.distbits };
            ret = inftrees(DISTS, state.lens, state.nlen, state.ndist, state.distcode, 0, state.work, opts);
            state.distbits = opts.bits;
            if (ret) {
              strm.msg = "invalid distances set";
              state.mode = BAD;
              break;
            }
            state.mode = LEN_;
            if (flush === Z_TREES) {
              break inf_leave;
            }
          case LEN_:
            state.mode = LEN;
          case LEN:
            if (have >= 6 && left >= 258) {
              strm.next_out = put;
              strm.avail_out = left;
              strm.next_in = next;
              strm.avail_in = have;
              state.hold = hold;
              state.bits = bits;
              inffast(strm, _out);
              put = strm.next_out;
              output = strm.output;
              left = strm.avail_out;
              next = strm.next_in;
              input = strm.input;
              have = strm.avail_in;
              hold = state.hold;
              bits = state.bits;
              if (state.mode === TYPE) {
                state.back = -1;
              }
              break;
            }
            state.back = 0;
            for (; ; ) {
              here = state.lencode[hold & (1 << state.lenbits) - 1];
              here_bits = here >>> 24;
              here_op = here >>> 16 & 255;
              here_val = here & 65535;
              if (here_bits <= bits) {
                break;
              }
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if (here_op && (here_op & 240) === 0) {
              last_bits = here_bits;
              last_op = here_op;
              last_val = here_val;
              for (; ; ) {
                here = state.lencode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
                here_bits = here >>> 24;
                here_op = here >>> 16 & 255;
                here_val = here & 65535;
                if (last_bits + here_bits <= bits) {
                  break;
                }
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              hold >>>= last_bits;
              bits -= last_bits;
              state.back += last_bits;
            }
            hold >>>= here_bits;
            bits -= here_bits;
            state.back += here_bits;
            state.length = here_val;
            if (here_op === 0) {
              state.mode = LIT;
              break;
            }
            if (here_op & 32) {
              state.back = -1;
              state.mode = TYPE;
              break;
            }
            if (here_op & 64) {
              strm.msg = "invalid literal/length code";
              state.mode = BAD;
              break;
            }
            state.extra = here_op & 15;
            state.mode = LENEXT;
          case LENEXT:
            if (state.extra) {
              n2 = state.extra;
              while (bits < n2) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              state.length += hold & (1 << state.extra) - 1;
              hold >>>= state.extra;
              bits -= state.extra;
              state.back += state.extra;
            }
            state.was = state.length;
            state.mode = DIST;
          case DIST:
            for (; ; ) {
              here = state.distcode[hold & (1 << state.distbits) - 1];
              here_bits = here >>> 24;
              here_op = here >>> 16 & 255;
              here_val = here & 65535;
              if (here_bits <= bits) {
                break;
              }
              if (have === 0) {
                break inf_leave;
              }
              have--;
              hold += input[next++] << bits;
              bits += 8;
            }
            if ((here_op & 240) === 0) {
              last_bits = here_bits;
              last_op = here_op;
              last_val = here_val;
              for (; ; ) {
                here = state.distcode[last_val + ((hold & (1 << last_bits + last_op) - 1) >> last_bits)];
                here_bits = here >>> 24;
                here_op = here >>> 16 & 255;
                here_val = here & 65535;
                if (last_bits + here_bits <= bits) {
                  break;
                }
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              hold >>>= last_bits;
              bits -= last_bits;
              state.back += last_bits;
            }
            hold >>>= here_bits;
            bits -= here_bits;
            state.back += here_bits;
            if (here_op & 64) {
              strm.msg = "invalid distance code";
              state.mode = BAD;
              break;
            }
            state.offset = here_val;
            state.extra = here_op & 15;
            state.mode = DISTEXT;
          case DISTEXT:
            if (state.extra) {
              n2 = state.extra;
              while (bits < n2) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              state.offset += hold & (1 << state.extra) - 1;
              hold >>>= state.extra;
              bits -= state.extra;
              state.back += state.extra;
            }
            if (state.offset > state.dmax) {
              strm.msg = "invalid distance too far back";
              state.mode = BAD;
              break;
            }
            state.mode = MATCH;
          case MATCH:
            if (left === 0) {
              break inf_leave;
            }
            copy = _out - left;
            if (state.offset > copy) {
              copy = state.offset - copy;
              if (copy > state.whave) {
                if (state.sane) {
                  strm.msg = "invalid distance too far back";
                  state.mode = BAD;
                  break;
                }
              }
              if (copy > state.wnext) {
                copy -= state.wnext;
                from = state.wsize - copy;
              } else {
                from = state.wnext - copy;
              }
              if (copy > state.length) {
                copy = state.length;
              }
              from_source = state.window;
            } else {
              from_source = output;
              from = put - state.offset;
              copy = state.length;
            }
            if (copy > left) {
              copy = left;
            }
            left -= copy;
            state.length -= copy;
            do {
              output[put++] = from_source[from++];
            } while (--copy);
            if (state.length === 0) {
              state.mode = LEN;
            }
            break;
          case LIT:
            if (left === 0) {
              break inf_leave;
            }
            output[put++] = state.length;
            left--;
            state.mode = LEN;
            break;
          case CHECK:
            if (state.wrap) {
              while (bits < 32) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold |= input[next++] << bits;
                bits += 8;
              }
              _out -= left;
              strm.total_out += _out;
              state.total += _out;
              if (state.wrap & 4 && _out) {
                strm.adler = state.check = /*UPDATE_CHECK(state.check, put - _out, _out);*/
                state.flags ? crc32_1(state.check, output, _out, put - _out) : adler32_1(state.check, output, _out, put - _out);
              }
              _out = left;
              if (state.wrap & 4 && (state.flags ? hold : zswap32(hold)) !== state.check) {
                strm.msg = "incorrect data check";
                state.mode = BAD;
                break;
              }
              hold = 0;
              bits = 0;
            }
            state.mode = LENGTH;
          case LENGTH:
            if (state.wrap && state.flags) {
              while (bits < 32) {
                if (have === 0) {
                  break inf_leave;
                }
                have--;
                hold += input[next++] << bits;
                bits += 8;
              }
              if (state.wrap & 4 && hold !== (state.total & 4294967295)) {
                strm.msg = "incorrect length check";
                state.mode = BAD;
                break;
              }
              hold = 0;
              bits = 0;
            }
            state.mode = DONE;
          case DONE:
            ret = Z_STREAM_END$1;
            break inf_leave;
          case BAD:
            ret = Z_DATA_ERROR$1;
            break inf_leave;
          case MEM:
            return Z_MEM_ERROR$1;
          case SYNC:
          default:
            return Z_STREAM_ERROR$1;
        }
      }
    strm.next_out = put;
    strm.avail_out = left;
    strm.next_in = next;
    strm.avail_in = have;
    state.hold = hold;
    state.bits = bits;
    if (state.wsize || _out !== strm.avail_out && state.mode < BAD && (state.mode < CHECK || flush !== Z_FINISH$1)) {
      if (updatewindow(strm, strm.output, strm.next_out, _out - strm.avail_out)) ;
    }
    _in -= strm.avail_in;
    _out -= strm.avail_out;
    strm.total_in += _in;
    strm.total_out += _out;
    state.total += _out;
    if (state.wrap & 4 && _out) {
      strm.adler = state.check = /*UPDATE_CHECK(state.check, strm.next_out - _out, _out);*/
      state.flags ? crc32_1(state.check, output, _out, strm.next_out - _out) : adler32_1(state.check, output, _out, strm.next_out - _out);
    }
    strm.data_type = state.bits + (state.last ? 64 : 0) + (state.mode === TYPE ? 128 : 0) + (state.mode === LEN_ || state.mode === COPY_ ? 256 : 0);
    if ((_in === 0 && _out === 0 || flush === Z_FINISH$1) && ret === Z_OK$1) {
      ret = Z_BUF_ERROR$1;
    }
    return ret;
  };
  var inflateEnd = (strm) => {
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    let state = strm.state;
    if (state.window) {
      state.window = null;
    }
    strm.state = null;
    return Z_OK$1;
  };
  var inflateGetHeader = (strm, head) => {
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    const state = strm.state;
    if ((state.wrap & 2) === 0) {
      return Z_STREAM_ERROR$1;
    }
    state.head = head;
    head.done = false;
    return Z_OK$1;
  };
  var inflateSetDictionary = (strm, dictionary) => {
    const dictLength = dictionary.length;
    let state;
    let dictid;
    let ret;
    if (inflateStateCheck(strm)) {
      return Z_STREAM_ERROR$1;
    }
    state = strm.state;
    if (state.wrap !== 0 && state.mode !== DICT) {
      return Z_STREAM_ERROR$1;
    }
    if (state.mode === DICT) {
      dictid = 1;
      dictid = adler32_1(dictid, dictionary, dictLength, 0);
      if (dictid !== state.check) {
        return Z_DATA_ERROR$1;
      }
    }
    ret = updatewindow(strm, dictionary, dictLength, dictLength);
    if (ret) {
      state.mode = MEM;
      return Z_MEM_ERROR$1;
    }
    state.havedict = 1;
    return Z_OK$1;
  };
  var inflateReset_1 = inflateReset;
  var inflateReset2_1 = inflateReset2;
  var inflateResetKeep_1 = inflateResetKeep;
  var inflateInit_1 = inflateInit;
  var inflateInit2_1 = inflateInit2;
  var inflate_2$1 = inflate$2;
  var inflateEnd_1 = inflateEnd;
  var inflateGetHeader_1 = inflateGetHeader;
  var inflateSetDictionary_1 = inflateSetDictionary;
  var inflateInfo = "pako inflate (from Nodeca project)";
  var inflate_1$2 = {
    inflateReset: inflateReset_1,
    inflateReset2: inflateReset2_1,
    inflateResetKeep: inflateResetKeep_1,
    inflateInit: inflateInit_1,
    inflateInit2: inflateInit2_1,
    inflate: inflate_2$1,
    inflateEnd: inflateEnd_1,
    inflateGetHeader: inflateGetHeader_1,
    inflateSetDictionary: inflateSetDictionary_1,
    inflateInfo
  };
  function GZheader() {
    this.text = 0;
    this.time = 0;
    this.xflags = 0;
    this.os = 0;
    this.extra = null;
    this.extra_len = 0;
    this.name = "";
    this.comment = "";
    this.hcrc = 0;
    this.done = false;
  }
  var gzheader = GZheader;
  var toString = Object.prototype.toString;
  var {
    Z_NO_FLUSH,
    Z_FINISH,
    Z_OK,
    Z_STREAM_END,
    Z_NEED_DICT,
    Z_STREAM_ERROR,
    Z_DATA_ERROR,
    Z_MEM_ERROR,
    Z_BUF_ERROR
  } = constants$2;
  var defaultOptions = {
    chunkSize: 1024 * 64,
    windowBits: 15,
    to: ""
  };
  function Inflate$1(options) {
    this.options = common.assign({}, defaultOptions, options || {});
    const opt = this.options;
    if (opt.raw && opt.windowBits >= 0 && opt.windowBits < 16) {
      opt.windowBits = -opt.windowBits;
      if (opt.windowBits === 0) {
        opt.windowBits = -15;
      }
    }
    if (opt.windowBits >= 0 && opt.windowBits < 16 && !(options && options.windowBits)) {
      opt.windowBits += 32;
    }
    if (opt.windowBits > 15 && opt.windowBits < 48) {
      if ((opt.windowBits & 15) === 0) {
        opt.windowBits |= 15;
      }
    }
    this.err = 0;
    this.msg = "";
    this.ended = false;
    this.chunks = [];
    this.strm = new zstream();
    this.strm.avail_out = 0;
    let status = inflate_1$2.inflateInit2(
      this.strm,
      opt.windowBits
    );
    if (status !== Z_OK) {
      throw new Error(messages[status]);
    }
    this.header = new gzheader();
    inflate_1$2.inflateGetHeader(this.strm, this.header);
    if (opt.dictionary) {
      if (typeof opt.dictionary === "string") {
        opt.dictionary = strings.string2buf(opt.dictionary);
      } else if (toString.call(opt.dictionary) === "[object ArrayBuffer]") {
        opt.dictionary = new Uint8Array(opt.dictionary);
      }
      if (opt.raw) {
        status = inflate_1$2.inflateSetDictionary(this.strm, opt.dictionary);
        if (status !== Z_OK) {
          throw new Error(messages[status]);
        }
      }
    }
  }
  Inflate$1.prototype.push = function(data, flush_mode) {
    const strm = this.strm;
    const chunkSize = this.options.chunkSize;
    const dictionary = this.options.dictionary;
    let status, _flush_mode, last_avail_out;
    if (this.ended) return false;
    if (flush_mode === ~~flush_mode) _flush_mode = flush_mode;
    else _flush_mode = flush_mode === true ? Z_FINISH : Z_NO_FLUSH;
    if (toString.call(data) === "[object ArrayBuffer]") {
      strm.input = new Uint8Array(data);
    } else {
      strm.input = data;
    }
    strm.next_in = 0;
    strm.avail_in = strm.input.length;
    for (; ; ) {
      if (strm.avail_out === 0) {
        strm.output = new Uint8Array(chunkSize);
        strm.next_out = 0;
        strm.avail_out = chunkSize;
      }
      status = inflate_1$2.inflate(strm, _flush_mode);
      if (status === Z_NEED_DICT && dictionary) {
        status = inflate_1$2.inflateSetDictionary(strm, dictionary);
        if (status === Z_OK) {
          status = inflate_1$2.inflate(strm, _flush_mode);
        } else if (status === Z_DATA_ERROR) {
          status = Z_NEED_DICT;
        }
      }
      while (strm.avail_in > 0 && status === Z_STREAM_END && strm.state.wrap & 2 && strm.state.flags !== 0 && strm.input[strm.next_in] !== 0) {
        inflate_1$2.inflateReset(strm);
        status = inflate_1$2.inflate(strm, _flush_mode);
      }
      switch (status) {
        case Z_STREAM_ERROR:
        case Z_DATA_ERROR:
        case Z_NEED_DICT:
        case Z_MEM_ERROR:
          this.onEnd(status);
          this.ended = true;
          return false;
      }
      last_avail_out = strm.avail_out;
      if (strm.next_out) {
        if (strm.avail_out === 0 || status === Z_STREAM_END || _flush_mode > 0) {
          if (this.options.to === "string") {
            let next_out_utf8 = strings.utf8border(strm.output, strm.next_out);
            let tail = strm.next_out - next_out_utf8;
            let utf8str = strings.buf2string(strm.output, next_out_utf8);
            strm.next_out = tail;
            strm.avail_out = chunkSize - tail;
            if (tail) strm.output.set(strm.output.subarray(next_out_utf8, next_out_utf8 + tail), 0);
            this.onData(utf8str);
          } else {
            this.onData(strm.output.length === strm.next_out ? strm.output : strm.output.subarray(0, strm.next_out));
            strm.avail_out = 0;
            strm.next_out = 0;
          }
        }
      }
      if ((status === Z_OK || status === Z_BUF_ERROR) && last_avail_out === 0) continue;
      if (status === Z_STREAM_END) {
        status = inflate_1$2.inflateEnd(this.strm);
        this.onEnd(status);
        this.ended = true;
        return true;
      }
      if (strm.avail_in === 0) {
        if (_flush_mode === Z_FINISH) {
          status = inflate_1$2.inflateEnd(this.strm);
          this.onEnd(status === Z_OK ? Z_BUF_ERROR : status);
          this.ended = true;
          return false;
        }
        break;
      }
    }
    return true;
  };
  Inflate$1.prototype.onData = function(chunk) {
    this.chunks.push(chunk);
  };
  Inflate$1.prototype.onEnd = function(status) {
    if (status === Z_OK) {
      if (this.options.to === "string") {
        this.result = this.chunks.join("");
      } else {
        this.result = common.flattenChunks(this.chunks);
      }
    }
    this.chunks = [];
    this.err = status;
    this.msg = this.strm.msg;
  };
  function inflate$1(input, options) {
    const inflator = new Inflate$1(options);
    inflator.push(input, true);
    if (inflator.err) throw inflator.msg || messages[inflator.err];
    return inflator.result;
  }
  function inflateRaw$1(input, options) {
    options = options || {};
    options.raw = true;
    return inflate$1(input, options);
  }
  var Inflate_1$1 = Inflate$1;
  var inflate_2 = inflate$1;
  var inflateRaw_1$1 = inflateRaw$1;
  var ungzip$1 = inflate$1;
  var constants = constants$2;
  var inflate_1$1 = {
    Inflate: Inflate_1$1,
    inflate: inflate_2,
    inflateRaw: inflateRaw_1$1,
    ungzip: ungzip$1,
    constants
  };
  var { Deflate, deflate, deflateRaw, gzip } = deflate_1$1;
  var { Inflate, inflate, inflateRaw, ungzip } = inflate_1$1;
  var gzip_1 = gzip;
  var ungzip_1 = ungzip;

  // packages/ads-mapper/dist/packager.js
  function encodeUtf8(s) {
    if (typeof TextEncoder !== "undefined")
      return new TextEncoder().encode(s);
    return new Uint8Array(Buffer.from(s, "utf-8"));
  }
  function decodeUtf8(b) {
    if (typeof TextDecoder !== "undefined")
      return new TextDecoder("utf-8").decode(b);
    return Buffer.from(b).toString("utf-8");
  }
  function checkBoxFrames(graphs, wires, at, errors) {
    const name = (g) => g?.symbolInfo?.symbolName;
    const boxes = graphs.filter((g) => name(g) === "PLCC" || name(g) === "DC");
    const ids = new Set(boxes.map((g) => g.id));
    if (ids.size !== boxes.length)
      errors.push(`${at} \u76D2\u5B50 ID \u91CD\u590D`);
    const graphIds = new Set(graphs.map((g) => g?.id));
    for (const m of graphs) {
      if (m?.boxGraph != null && !graphIds.has(m.boxGraph))
        errors.push(`${at} \u56FE\u5143 ${m.id} \u7684 boxGraph \u6CA1\u6709\u5BF9\u5E94\u76D2\u5B50`);
    }
    for (const g of boxes) {
      const kind = name(g) === "DC" ? "\u8BBE\u5907" : "PLC";
      const { variantName: variantName2, variant } = g.symbolInfo;
      const w = Number(g.width), h = Number(g.height);
      if ((variantName2 ?? variant) !== "A" || variant && variant !== "A" || !Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1)
        errors.push(`${at} ${kind} \u76D2\u5B50\u5FC5\u987B\u4E3A A \u53D8\u4F53\u4E14\u5BBD\u9AD8\u81F3\u5C11 1 mm`);
      const members = graphs.filter((m) => m?.boxGraph === g.id);
      if (!members.some((m) => name(m) === "DCP" || name(m) === "PCP"))
        errors.push(`${at} ${kind} \u76D2\u5B50 ${g.id} \u7F3A\u5C11\u672C\u76D2\u7684 DCP/PCP \u57FA\u51C6\u70B9`);
      if (!Array.isArray(g.position))
        continue;
      const [x, y] = g.position.map(Number);
      for (const m of members) {
        if (!Array.isArray(m.position))
          continue;
        const [px2, py] = m.position.map(Number);
        if (px2 < x - 1e-3 || py < y - 1e-3 || px2 > x + w + 1e-3 || py > y + h + 1e-3)
          errors.push(`${at} ${kind} \u7AEF\u70B9 ${m.id} \u5728\u76D2\u5B50\u8303\u56F4\u4E4B\u5916`);
      }
    }
    if (Array.isArray(wires) && wires.some((w) => ids.has(w?.fromSymbol) || ids.has(w?.toSymbol)))
      errors.push(`${at} \u5BFC\u7EBF\u4E0D\u5F97\u76F4\u63A5\u8FDE\u63A5\u76D2\u5B50`);
  }
  function checkPlcBindings(graphs, extra, at, errors) {
    const { plcPoints, plcBasePoints } = extra;
    if (!Array.isArray(plcPoints) && !Array.isArray(plcBasePoints))
      return;
    const byId = new Map(graphs.map((g) => [g?.id, g]));
    const name = (id) => byId.get(id)?.symbolInfo?.symbolName;
    const bases = /* @__PURE__ */ new Set();
    if (Array.isArray(plcBasePoints))
      for (const b of plcBasePoints) {
        if (!b || bases.has(b.boxGraph) || name(b.boxGraph) !== "PLCC" || name(b.graphId) !== "DCP" || byId.get(b.graphId)?.boxGraph !== b.boxGraph || !["PLCCP", "NWB1CPPOJIC"].includes(b.originalSymbol) || !["network", "common"].includes(b.role)) {
          errors.push(`${at} PLC \u57FA\u51C6\u70B9\u4E0E\u76D2\u5B50\u6216\u539F\u59CB\u7B26\u53F7\u4E0D\u7B26`);
          continue;
        }
        bases.add(b.boxGraph);
      }
    if (Array.isArray(plcPoints))
      for (const p of plcPoints) {
        if (p?.nativeCode == null)
          continue;
        const record = byId.get(p.graphId)?.attributeRecord;
        if (!validPlcCode(p.nativeCode) || !p.address || p.conflict || !["PLCCP", "PLC_CBOX_LEFT", "PLC_CBOX_CON"].includes(String(name(p.graphId))) || record?.[p.nativeCode] !== p.address)
          errors.push(`${at} PLC \u7AEF\u70B9 ${p.graphId} \u539F\u751F\u5730\u5740\u5C5E\u6027\u4E0E\u6765\u6E90\u4E0D\u4E00\u81F4`);
      }
  }
  function checkWires(graphs, wires, at, errors) {
    const symbols = /* @__PURE__ */ new Set(), ids = /* @__PURE__ */ new Set(), pairs = /* @__PURE__ */ new Set();
    for (const g of graphs) {
      if (typeof g?.id !== "string")
        continue;
      if (ids.has(g.id))
        errors.push(`${at} \u91CD\u590D\u56FE\u5143 id ${g.id}`);
      ids.add(g.id);
      if (String(g.type).toLowerCase() === "symbol")
        symbols.add(g.id);
    }
    for (const [index, wire] of wires.entries()) {
      const where = `${at} wires[${index}]`;
      const w = wire;
      if (!w || typeof w.id !== "string" || !w.id.trim() || ids.has(w.id)) {
        errors.push(`${where} \u7F3A\u5C11\u6216\u91CD\u590D\u5BFC\u7EBF id`);
        continue;
      }
      ids.add(w.id);
      const ends = [];
      for (const side of ["from", "to"]) {
        const sym = w[side + "Symbol"], pin = w[side + "Pin"];
        if (typeof sym !== "string" || !symbols.has(sym) || typeof pin !== "number" || !Number.isSafeInteger(pin) || pin <= 0) {
          errors.push(`${where} ${side} \u7B26\u53F7\u6216\u5F15\u811A\u5F15\u7528\u65E0\u6548`);
        } else
          ends.push(JSON.stringify([sym, pin]));
      }
      if (ends.length !== 2)
        continue;
      const pair = JSON.stringify(ends.sort());
      if (ends[0] === ends[1] || pairs.has(pair))
        errors.push(`${where} \u81EA\u8FDE\u6216\u91CD\u590D\u5BFC\u7EBF`);
      pairs.add(pair);
    }
  }
  function checkSvgAttributes(svg, at, errors) {
    const tags = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[A-Za-z_][\w:.-]*/g;
    const attr = /\s+([\w:.-]+)\s*=\s*(['"])/y;
    const seen = /* @__PURE__ */ new Set();
    let tag;
    while (tag = tags.exec(svg)) {
      if (tag[0].startsWith("<!"))
        continue;
      seen.clear();
      attr.lastIndex = tags.lastIndex;
      let pair;
      while (pair = attr.exec(svg)) {
        const [, key3, quote] = pair;
        if (seen.has(key3)) {
          errors.push(`${at} SVG \u5143\u7D20 ${tag[0].slice(1)} \u91CD\u590D\u5C5E\u6027 ${key3}`);
          return;
        }
        seen.add(key3);
        const end = svg.indexOf(quote, attr.lastIndex);
        if (end < 0)
          return;
        tags.lastIndex = attr.lastIndex = end + 1;
      }
    }
  }
  var AdsPackager = class {
    /**
     * 打包 ADS 包为 gzip 字节（`.ads` 文件内容）。
     *
     * 返回 `Uint8Array` 而非 `Buffer`：浏览器可直接 `new Blob([bytes])`，
     * Node 侧 `fs.writeFileSync` 同样接受。
     */
    pack(adsPackage) {
      const jsonString = JSON.stringify(adsPackage, null, 0);
      return gzip_1(encodeUtf8(jsonString));
    }
    /**
     * 解包 `.ads` 字节
     */
    unpack(compressedData) {
      const jsonString = decodeUtf8(ungzip_1(compressedData));
      const adsPackage = JSON.parse(jsonString);
      if (adsPackage.format !== "ea-part-ads") {
        throw new Error(`\u65E0\u6548\u7684ADS\u683C\u5F0F: ${adsPackage.format}`);
      }
      return adsPackage;
    }
    /**
     * 验证 ADS 包结构 —— 覆盖导入器会**硬 throw** 的全部前置条件。
     *
     * 取证来源（`eleace_index.js`）：
     * - `Mde`：version 必须在 `['1.0']`；materials 必须数组
     * - `svt`：`categoryPath` 为空 → throw「部件分组路径为空」
     * - `zP`：representationType 只接受 `'1'|'10'|'11'|1|10|11` 或 Graphics/ArticlePlacement
     * - `LHe`：同一资源混表达类型时只允许 10/11 互补，否则 throw
     * - `iX`：shapes 内 EA 精简项与产品格式**不可混用**
     * - `GHe`：pictureRefKey / layoutRefKey / macroRefKey 解析不到名称 → throw
     * - `pve`/`mve`：`Number(refKey.split('::').at(-1))` 必须可数值化
     * - `qHe`：featureDefinition 名不存在或重名 → throw（本层只校验非空，
     *   唯一性由 `feature-map-data.json` 离线保证）
     * - `ZHe`：功能行 symbolLibraryName 与 symbolName 必须同时存在或同时缺失
     */
    validate(pkg) {
      const errors = [];
      const warnings = [];
      if (pkg.format !== "ea-part-ads")
        errors.push(`format \u975E\u6CD5: ${String(pkg.format)}`);
      if (pkg.version !== "1.0")
        errors.push(`version \u4E0D\u53D7\u652F\u6301: ${String(pkg.version)}\uFF08\u4EC5 '1.0'\uFF09`);
      if (!pkg.exportedAt)
        errors.push("\u7F3A\u5C11 exportedAt");
      if (!Array.isArray(pkg.materials))
        errors.push("materials \u5FC5\u987B\u662F\u6570\u7EC4");
      if (!pkg.resources)
        errors.push("\u7F3A\u5C11 resources");
      if (!pkg.resources)
        return { valid: false, errors, warnings };
      const r = pkg.resources;
      for (const k of ["categoryTree", "brands", "macros", "pictures", "layouts", "features", "symbols"]) {
        if (!Array.isArray(r[k]))
          errors.push(`resources.${k} \u5FC5\u987B\u662F\u6570\u7EC4`);
      }
      if (!r.folderTrees || !Array.isArray(r.folderTrees.macro) || !Array.isArray(r.folderTrees.mainImage) || !Array.isArray(r.folderTrees.layout)) {
        errors.push("resources.folderTrees \u5FC5\u987B\u542B macro/mainImage/layout \u4E09\u4E2A\u6570\u7EC4");
      }
      const REP_OK = /* @__PURE__ */ new Set(["1", "10", "11", "Graphics", "ArticlePlacement"]);
      const normRep = (v) => {
        if (v === "Graphics")
          return "11";
        if (v === "ArticlePlacement")
          return "10";
        return String(v ?? "");
      };
      const checkResource = (list, kind, expectRep) => {
        const seen = /* @__PURE__ */ new Set();
        for (const [i, item] of list.entries()) {
          const at = `${kind}[${i}] ${item.name || item.refKey}`;
          if (!item.refKey)
            errors.push(`${at} \u7F3A\u5C11 refKey`);
          else if (seen.has(item.refKey))
            errors.push(`${at} refKey \u91CD\u590D: ${item.refKey}`);
          else
            seen.add(item.refKey);
          if (!item.name?.trim())
            errors.push(`${at} \u7F3A\u5C11 name\uFF08\u5BFC\u5165\u5668\u6309\u540D\u79F0\u843D\u5E93\uFF0C\u4F1A throw\uFF09`);
          if (!Array.isArray(item.folderPath))
            errors.push(`${at} folderPath \u5FC5\u987B\u662F\u6570\u7EC4`);
          const rep = normRep(item.representationType);
          if (!REP_OK.has(String(item.representationType))) {
            errors.push(`${at} representationType \u975E\u6CD5: ${JSON.stringify(item.representationType)}`);
          } else if (rep !== expectRep) {
            errors.push(`${at} representationType=${rep} \u4E0E\u843D\u70B9 ${kind}\uFF08\u5E94\u4E3A ${expectRep}\uFF09\u4E0D\u7B26`);
          }
          const tail = Number(String(item.refKey).split("::").at(-1));
          if (!Number.isFinite(tail) || tail <= 0) {
            errors.push(`${at} refKey \u672B\u6BB5\u5FC5\u987B\u662F\u6B63\u6574\u6570\u5E8F\u53F7: ${item.refKey}`);
          }
          if (!item.variants?.length) {
            errors.push(`${at} \u81F3\u5C11\u9700\u8981\u4E00\u4E2A\u53D8\u4F53`);
            continue;
          }
          const reps = /* @__PURE__ */ new Set();
          for (const v of item.variants) {
            reps.add(normRep(v.representationType ?? item.representationType));
            if (v.shapes)
              this.checkShapes(v.shapes, `${at}/${v.name ?? "A"}`, errors);
            if (v.content)
              this.checkContent(v.content, `${at}/${v.name ?? "A"}`, errors);
          }
          if (reps.size > 1) {
            const ok = reps.size === 2 && reps.has("10") && reps.has("11");
            if (!ok)
              errors.push(`${at} \u6DF7\u8868\u8FBE\u7C7B\u578B ${[...reps].join("/")}\uFF0C\u4EC5\u652F\u6301 10/11 \u4E92\u8865\u62C6\u5206`);
            else if (!reps.has(expectRep))
              errors.push(`${at} \u7F3A\u5C11\u672C\u8D44\u6E90\u4E3B\u8868\u8FBE\u7C7B\u578B ${expectRep} \u7684\u53D8\u4F53`);
          }
        }
      };
      checkResource(r.pictures, "pictures", "11");
      checkResource(r.layouts, "layouts", "10");
      checkResource(r.symbols, "symbols", "1");
      const brandKeys = /* @__PURE__ */ new Set();
      const seriesKeys = /* @__PURE__ */ new Set();
      for (const b of r.brands) {
        if (!b.refKey || !b.name)
          errors.push(`\u54C1\u724C ${b.name || b.refKey} \u7F3A\u5C11 refKey/name`);
        if (brandKeys.has(b.refKey))
          errors.push(`\u54C1\u724C refKey \u91CD\u590D: ${b.refKey}`);
        brandKeys.add(b.refKey);
        if (!Array.isArray(b.series))
          errors.push(`\u54C1\u724C ${b.name} series \u5FC5\u987B\u662F\u6570\u7EC4`);
        for (const s of b.series ?? []) {
          if (seriesKeys.has(s.refKey))
            errors.push(`\u7CFB\u5217 refKey \u91CD\u590D: ${s.refKey}`);
          seriesKeys.add(s.refKey);
        }
      }
      const featKeys = /* @__PURE__ */ new Set();
      for (const f of r.features) {
        if (!f.refKey || !f.name)
          errors.push(`\u529F\u80FD ${f.name || f.refKey} \u7F3A\u5C11 refKey/name`);
        if (!f.featurePath?.length)
          errors.push(`\u529F\u80FD ${f.name} \u7F3A\u5C11 featurePath`);
        if (featKeys.has(f.refKey))
          errors.push(`\u529F\u80FD refKey \u91CD\u590D: ${f.refKey}`);
        featKeys.add(f.refKey);
      }
      const picMap = new Map(r.pictures.map((p) => [p.refKey, p.name]));
      const layMap = new Map(r.layouts.map((l) => [l.refKey, l.name]));
      const macMap = new Map(r.macros.map((m) => [m.refKey, m.name]));
      const matKeys = /* @__PURE__ */ new Set();
      const materialRows = /* @__PURE__ */ new Map();
      for (const [i, m] of (pkg.materials ?? []).entries()) {
        const at = `\u6750\u6599[${i}] ${m.materialNo || m.refKey}`;
        if (!m.refKey)
          errors.push(`${at} \u7F3A\u5C11 refKey`);
        else if (matKeys.has(m.refKey))
          errors.push(`${at} refKey \u91CD\u590D: ${m.refKey}`);
        else
          matKeys.add(m.refKey);
        if (!m.categoryPath?.length)
          errors.push(`${at} categoryPath \u4E3A\u7A7A\uFF08\u5BFC\u5165\u4F1A throw\uFF09`);
        if (m.brandRefKey && !brandKeys.has(m.brandRefKey))
          errors.push(`${at} brandRefKey \u672A\u5B9A\u4E49: ${m.brandRefKey}`);
        if (m.seriesRefKey && !seriesKeys.has(m.seriesRefKey))
          errors.push(`${at} seriesRefKey \u672A\u5B9A\u4E49: ${m.seriesRefKey}`);
        if (m.pictureRefKey && !picMap.get(m.pictureRefKey)?.trim())
          errors.push(`${at} pictureRefKey \u89E3\u6790\u4E0D\u5230\u540D\u79F0: ${m.pictureRefKey}`);
        if (m.layoutRefKey && !layMap.get(m.layoutRefKey)?.trim())
          errors.push(`${at} layoutRefKey \u89E3\u6790\u4E0D\u5230\u540D\u79F0: ${m.layoutRefKey}`);
        if (m.macroRefKey && !macMap.get(m.macroRefKey)?.trim())
          errors.push(`${at} macroRefKey \u89E3\u6790\u4E0D\u5230\u540D\u79F0: ${m.macroRefKey}`);
        if (m.otherAttributes) {
          let other;
          try {
            other = JSON.parse(m.otherAttributes);
          } catch (e) {
            errors.push(`${at} otherAttributes JSON \u89E3\u6790\u5931\u8D25: ${String(e)}`);
            continue;
          }
          if (!other || typeof other !== "object" || Array.isArray(other)) {
            errors.push(`${at} otherAttributes \u5FC5\u987B\u662F\u5BF9\u8C61`);
            continue;
          }
          const feats = other.features;
          if (feats != null && !Array.isArray(feats)) {
            errors.push(`${at} otherAttributes.features \u5FC5\u987B\u662F\u6570\u7EC4`);
            continue;
          }
          const ext = other.edzImport;
          if (Array.isArray(feats))
            materialRows.set(m.refKey, { rows: feats, windowMacroRefKey: ext?.windowMacroRefKey });
          for (const [j, f] of (feats ?? []).entries()) {
            const fa = `${at} \u529F\u80FD\u884C[${j}]`;
            const lib = String(f.symbolLibraryName ?? "").trim();
            const sym = String(f.symbolName ?? "").trim();
            if (!!lib !== !!sym) {
              errors.push(`${fa} symbolLibraryName \u4E0E symbolName \u5FC5\u987B\u540C\u65F6\u5B58\u5728\uFF08lib="${lib}" sym="${sym}"\uFF09`);
            }
            if (!lib && !sym && !String(f.featureDefinition ?? "").trim()) {
              errors.push(`${fa} \u7F3A\u5C11\u7B26\u53F7\u4E0E\u529F\u80FD\u5B9A\u4E49\uFF0C\u5BFC\u5165\u4F1A throw`);
            }
            if ("featureId" in f || "symbolId" in f || "symbolLibraryId" in f) {
              warnings.push(`${fa} \u5305\u5185\u4E0D\u5E94\u5199 featureId/symbolId/symbolLibraryId\uFF08schema \u7EA6\u5B9A\uFF09`);
            }
          }
        }
      }
      this.checkMacros(r.macros, errors, warnings, materialRows);
      return { valid: errors.length === 0, errors, warnings };
    }
    /**
     * 宏资源校验。**不能复用 `checkResource`**：
     *
     * 1. 宏的表达类型是字符串枚举（`Multi-line`/`Single-line`/`Overview`/`D2_layout`），
     *    不是 symbols/layouts 的 `'1'/'10'/'11'`。
     * 2. 宏**允许变体表达类型异构** —— `cvt`@3321146 只用首变体的 rep 决定宏 rep，
     *    其余变体各自保留（`e1(n.slice(1).map(u=>({...u,representationType:u.representationType||'Multi-line'})))`）。
     *    而 `checkResource` 的「仅 10/11 互补」规则会误报。
     * 3. 宏 content 是 `{graphs,wires,linkInfos,defs}`，不是 `{shapes}` / `{offset,pins}`。
     *
     * 硬约束（逐字取证）：
     * - `FHe`：symbol 图元的 `symbolInfo` 必须同时有库名/符号名/变体名，缺一即跳过 → `Kk` 丢行
     * - `nHe`：symbol 的 `position` 必须是可数值化的 [x,y]（mm）
     * - `nHe`：非 symbol 基元必须有 `svg`（EA 精简）或 `transform`（产品 px），否则 **throw**
     * - `sHe`：宏含盒子（DC/SC/PLCC/PAN）且无 DCP/PCP → **throw**
     * - `Kk`：只有 `Multi-line` 变体会产功能行
     */
    checkMacros(list, errors, warnings, materialRows) {
      const REP_OK = /* @__PURE__ */ new Set(["Multi-line", "Single-line", "Overview", "D2_layout"]);
      const CAT_OK = /* @__PURE__ */ new Set(["WINDOW_MACRO", "SYMBOL_MACRO", "PAGE_MACRO"]);
      const BOX = /* @__PURE__ */ new Set(["DC", "SC", "PLCC", "PAN", "DC2", "PLCC3", "SC2"]);
      const DCP = /* @__PURE__ */ new Set(["DCP", "PCP"]);
      const EA_WHITELIST = /* @__PURE__ */ new Set([
        "line",
        "rect",
        "polyline",
        "polygon",
        "path",
        "circle",
        "arc",
        "pin",
        "ellipse",
        "text",
        "basetext",
        "dynamictext",
        "picture",
        "placeholder"
      ]);
      const seen = /* @__PURE__ */ new Set();
      for (const [i, m] of (list ?? []).entries()) {
        const at = `macros[${i}] ${m.name || m.refKey}`;
        if (!m.refKey)
          errors.push(`${at} \u7F3A\u5C11 refKey`);
        else if (seen.has(m.refKey))
          errors.push(`${at} refKey \u91CD\u590D: ${m.refKey}`);
        else
          seen.add(m.refKey);
        if (!m.name?.trim())
          errors.push(`${at} \u7F3A\u5C11 name\uFF08GHe \u89E3\u6790\u4E0D\u5230\u540D\u79F0\u4F1A throw\uFF09`);
        if (!Array.isArray(m.folderPath))
          errors.push(`${at} folderPath \u5FC5\u987B\u662F\u6570\u7EC4`);
        if (m.category != null && !CAT_OK.has(String(m.category))) {
          errors.push(`${at} category \u975E\u6CD5: ${String(m.category)}`);
        }
        const tail = Number(String(m.refKey).split("::").at(-1));
        if (!Number.isFinite(tail) || tail <= 0) {
          errors.push(`${at} refKey \u672B\u6BB5\u5FC5\u987B\u662F\u6B63\u6574\u6570\u5E8F\u53F7: ${m.refKey}`);
        }
        if (!m.variants?.length) {
          errors.push(`${at} \u81F3\u5C11\u9700\u8981\u4E00\u4E2A\u53D8\u4F53`);
          continue;
        }
        let multiLine = 0;
        let peMaterial;
        for (const [vi, v] of m.variants.entries()) {
          const va = `${at}/${v.name ?? String.fromCharCode(65 + vi)}`;
          if (!v.name?.trim())
            errors.push(`${va} \u7F3A\u5C11\u53D8\u4F53\u540D`);
          const rep = String(v.representationType ?? "Multi-line");
          if (!REP_OK.has(rep))
            errors.push(`${va} representationType \u975E\u6CD5: ${rep}`);
          if (rep === "Multi-line")
            multiLine++;
          if (!v.content) {
            errors.push(`${va} \u7F3A\u5C11 content`);
            continue;
          }
          let c;
          try {
            c = JSON.parse(v.content);
          } catch (e) {
            errors.push(`${va} content JSON \u89E3\u6790\u5931\u8D25: ${String(e)}`);
            continue;
          }
          if (!c || typeof c !== "object" || Array.isArray(c)) {
            errors.push(`${va} content \u5FC5\u987B\u662F\u5BF9\u8C61`);
            continue;
          }
          if (!Array.isArray(c.graphs)) {
            errors.push(`${va} content.graphs \u5FC5\u987B\u662F\u6570\u7EC4\uFF08nHe \u4F1A throw\uFF09`);
            continue;
          }
          for (const k of ["wires", "linkInfos", "defs"]) {
            if (c[k] != null && !Array.isArray(c[k]))
              errors.push(`${va} content.${k} \u5FC5\u987B\u662F\u6570\u7EC4`);
          }
          const boxes = [];
          const dcps = [];
          let symbolCount = 0;
          for (const [gi, g] of c.graphs.entries()) {
            const ga = `${va} graphs[${gi}]`;
            if (!g || typeof g !== "object") {
              errors.push(`${ga} \u975E\u6CD5\u56FE\u5143`);
              continue;
            }
            if (!g.id)
              errors.push(`${ga} \u7F3A\u5C11 id`);
            const type = String(g.type ?? "").toLowerCase();
            if (!type) {
              errors.push(`${ga} \u7F3A\u5C11 type`);
              continue;
            }
            if (type === "symbol") {
              symbolCount++;
              const si = g.symbolInfo ?? {};
              const lib = String(si.symbolLibraryName ?? "").trim();
              const sym = String(si.symbolName ?? "").trim();
              const varName = String(si.variant ?? si.variantName ?? "").trim();
              if (!lib || !sym || !varName) {
                errors.push(`${ga} symbolInfo \u4E0D\u5B8C\u6574\uFF08lib="${lib}" name="${sym}" variant="${varName}"\uFF09\uFF0CFHe \u4F1A\u8DF3\u8FC7\u8BE5\u56FE\u5143\u5BFC\u81F4\u529F\u80FD\u884C\u4E22\u5931`);
              }
              const pos = g.position;
              if (!Array.isArray(pos) || pos.length < 2 || !Number.isFinite(Number(pos[0])) || !Number.isFinite(Number(pos[1]))) {
                errors.push(`${ga} symbol.position \u987B\u4E3A\u53EF\u6570\u503C\u5316\u7684 [x,y]\uFF08mm\uFF09: ${JSON.stringify(pos)}`);
              }
              if (BOX.has(sym))
                boxes.push(sym);
              if (DCP.has(sym))
                dcps.push(sym);
              continue;
            }
            const hasSvg = typeof g.svg === "string";
            const hasTransform = !!g.transform && typeof g.transform === "object" && !Array.isArray(g.transform);
            const isText = type === "text" || type === "basetext" || type === "dynamictext";
            if (!hasSvg && !hasTransform && !isText) {
              errors.push(`${ga} \u65E2\u65E0 svg \u4E5F\u65E0 transform\uFF08type=${type}\uFF09\uFF0CnHe \u4F1A throw\u300C\u4E0D\u662F EA \u7CBE\u7B80\u683C\u5F0F\u300D`);
            }
            if (hasSvg)
              checkSvgAttributes(g.svg, ga, errors);
            if (hasSvg && !EA_WHITELIST.has(type)) {
              errors.push(`${ga} \u4E0D\u652F\u6301\u7684 EA \u57FA\u5143\u7C7B\u578B: ${type}`);
            }
            if (hasTransform && !hasSvg && !isText) {
              warnings.push(`${ga} \u4EA7\u54C1\u5F62\u6001\u56FE\u5143\u5E26 transform \u21D2 \u5750\u6807\u6309 px \u539F\u6837\u900F\u4F20\uFF08\u4E0D\u6362\u7B97\uFF09\uFF0C\u5199 mm \u4F1A\u7F29\u5C0F 5 \u500D`);
            }
            if (type === "dynamictext") {
              const code = Number(g.binding?.code);
              if (![22001, 22002, 22003].includes(code)) {
                errors.push(`${ga} dynamicText.binding.code=${code} \u4E0D\u5728\u5B8F\u767D\u540D\u5355\uFF0822001/22002/22003\uFF09\uFF0C\u56FE\u5143\u4F1A\u88AB\u4E22\u5F03`);
              }
            }
          }
          if (Array.isArray(c.wires) && c.wires.length)
            checkWires(c.graphs, c.wires, va, errors);
          if (c.extra)
            checkPlcBindings(c.graphs, c.extra, va, errors);
          const links = c.extra?.peRowLinks;
          if (links !== void 0) {
            const key3 = Array.isArray(links) ? links[0]?.materialRefKey : void 0;
            const material = materialRows.get(key3);
            const pairs = material && pePairs(material.rows, c.graphs);
            if (!Array.isArray(links) || links.length !== 2 || !pairs || peMaterial && peMaterial !== key3 || material?.windowMacroRefKey && material.windowMacroRefKey !== m.refKey || !pairs.every((p) => links.some((l) => l?.graphId === p.graphId && l.materialRefKey === key3 && l.featureRowId === p.featureRowId))) {
              errors.push(`${va} peRowLinks \u4E0E\u6750\u6599\u884C\u6216\u4E09\u76F8\u7AEF\u5B50\u7EC4\u4E0D\u4E00\u81F4`);
            }
            peMaterial = key3;
          }
          if (boxes.includes("PLCC") || boxes.includes("DC"))
            checkBoxFrames(c.graphs, c.wires, va, errors);
          if (boxes.length && !dcps.length) {
            errors.push(`${va} \u542B\u76D2\u5B50\u7B26\u53F7 ${boxes.join("/")} \u4F46\u65E0 DCP/PCP\uFF0CsHe \u4F1A throw\u300C\u5B8F\u76D2\u5B50\u65E0\u8FDE\u63A5\u70B9\uFF0C\u65E0\u6CD5\u5B9A\u57FA\u51C6\u70B9\u300D`);
          }
          if (rep === "Multi-line" && !symbolCount) {
            warnings.push(`${va} Multi-line \u53D8\u4F53\u65E0 symbol \u56FE\u5143\uFF0CKk \u4E0D\u4F1A\u4EA7\u51FA\u529F\u80FD\u884C`);
          }
        }
        if (!multiLine) {
          warnings.push(`${at} \u65E0 Multi-line \u53D8\u4F53\uFF0CKk \u53EA\u8BA4 Multi-line \u21D2 \u8BE5\u5B8F\u4E0D\u4EA7\u529F\u80FD\u884C\uFF0C\u6750\u6599 features \u4F1A\u88AB\u6E05\u7A7A`);
        }
      }
    }
    /** shapes：EA 精简项与产品格式不可混用；精简项必须有 svg 且类型在白名单 */
    checkShapes(raw, at, errors) {
      let payload;
      try {
        payload = JSON.parse(raw);
      } catch (e) {
        errors.push(`${at} shapes JSON \u89E3\u6790\u5931\u8D25: ${String(e)}`);
        return;
      }
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        errors.push(`${at} shapes \u5FC5\u987B\u662F { shapes: [...] } \u5BF9\u8C61`);
        return;
      }
      const list = payload.shapes;
      if (!Array.isArray(list)) {
        errors.push(`${at} shapes.shapes \u5FC5\u987B\u662F\u6570\u7EC4`);
        return;
      }
      if (!list.length)
        return;
      const ea = list.filter((s) => !!s && typeof s === "object" && typeof s.svg === "string");
      if (ea.length !== 0 && ea.length !== list.length) {
        errors.push(`${at} shapes \u6DF7\u6709 EA \u7CBE\u7B80\u683C\u5F0F\u4E0E\u4EA7\u54C1\u683C\u5F0F\uFF08EA ${ea.length}/${list.length}\uFF09\uFF0C\u5BFC\u5165\u4F1A throw`);
        return;
      }
      if (!ea.length) {
        this.checkProductShapes(list, at, errors);
        return;
      }
      const WHITELIST = /* @__PURE__ */ new Set([
        "line",
        "rect",
        "polyline",
        "polygon",
        "path",
        "circle",
        "arc",
        "pin",
        "ellipse",
        "text",
        "basetext",
        "dynamictext",
        "picture",
        "placeholder"
      ]);
      for (const [i, s] of ea.entries()) {
        const svg = String(s.svg ?? "");
        checkSvgAttributes(svg, `${at} shapes[${i}]`, errors);
        const tag = /^<\s*([a-zA-Z][\w:-]*)/.exec(svg.trim())?.[1]?.toLowerCase().replace(/^svg:/, "");
        if (!tag) {
          errors.push(`${at} shapes[${i}] \u65E0\u6CD5\u89E3\u6790 svg \u6839\u6807\u7B7E`);
          continue;
        }
        const declared = String(s.type ?? "").toLowerCase();
        const norm2 = declared === "basetext" ? "text" : declared === "dynamictext" ? "dynamictext" : declared === "image" || declared === "picture" || tag === "image" ? "picture" : declared || tag;
        if (!WHITELIST.has(norm2)) {
          errors.push(`${at} shapes[${i}] \u4E0D\u652F\u6301\u7684 EA shape \u7C7B\u578B: type=${declared} tag=${tag}`);
        }
        if (norm2 === "pin") {
          const pid = Number(s.pinId ?? s.index);
          if (!Number.isFinite(pid) || pid <= 0) {
            errors.push(`${at} shapes[${i}] pin \u7F3A\u5C11\u6709\u6548 pinId\uFF08\u987B Number >0\uFF09`);
          }
        }
      }
    }
    /**
     * 产品形态 shapes 校验（对齐落库 `nvt` → `sl(type)` + `fromJson`）。
     *
     * 取证契约：
     * - `sl(type)`：类型不在映射表内 → `nvt` throw「不支持的 shape 类型」
     * - 基类 `iu.fromJson`：读 `t.transform.rotate` 与 `t.macroInfo`
     *   ⇒ **transform 必须是对象**，否则 TypeError
     * - `pm`(line)：`startPoint`/`endPoint`/`attrs`
     * - `cd`(polyline)/`Bd`(polygon)：`points`（首项须存在）/`attrs`
     * - `rh`(circle)：`center`/`radius`/`attrs`
     * - `W0`(rect)：`position`/`size`/`attrs`
     * - `ma`(text)：`text`/`position`/`attrs`/`transform`；
     *   `autoWrap:false && isDxfText:true` 走 DOM 实测，否则 `sizeTo(...t.size)`
     *   ⇒ 非该组合时 `size` 必填
     *
     * 坐标与描边宽单位 **px**（产品形态不再经 `iX`/`Ode` 换算）。
     */
    checkProductShapes(list, at, errors) {
      const TYPES = /* @__PURE__ */ new Set([
        "line",
        "rect",
        "polyline",
        "polygon",
        "path",
        "circle",
        "arc",
        "pin",
        "ellipse",
        "text",
        "dynamicText",
        "picture",
        "dxf",
        "colText",
        "rowText",
        "colGroup",
        "rowGroup",
        "combinedAttribute",
        "tableHeader",
        "tableRow",
        "tableFooter",
        "linemark",
        "continuousmark",
        "incrementmark",
        "baselinemark",
        "radiusmark",
        "crossArea",
        "attrArea"
      ]);
      const pair = (v, label2) => {
        if (!Array.isArray(v) || v.length < 2) {
          errors.push(`${at} ${label2} \u987B\u4E3A [x,y]`);
          return false;
        }
        if (!Number.isFinite(Number(v[0])) || !Number.isFinite(Number(v[1]))) {
          errors.push(`${at} ${label2} \u5750\u6807\u975E\u6CD5: ${JSON.stringify(v)}`);
          return false;
        }
        return true;
      };
      for (const [i, s] of list.entries()) {
        const p = `${at} shapes[${i}]`;
        if (!s || typeof s !== "object") {
          errors.push(`${p} \u975E\u6CD5\uFF08\u987B\u4E3A\u5BF9\u8C61\uFF09`);
          continue;
        }
        const type = String(s.type ?? "");
        if (!TYPES.has(type)) {
          errors.push(`${p} \u4E0D\u652F\u6301\u7684 shape \u7C7B\u578B: ${type}\uFF08nvt \u4F1A throw\uFF09`);
          continue;
        }
        if (!s.transform || typeof s.transform !== "object" || Array.isArray(s.transform)) {
          errors.push(`${p} \u7F3A transform \u5BF9\u8C61\uFF08iu.fromJson \u8BFB transform.rotate \u4F1A throw\uFF09`);
        }
        const isText = type === "text" || type === "dynamicText";
        if (!isText && (!s.attrs || typeof s.attrs !== "object")) {
          errors.push(`${p} \u7F3A attrs \u5BF9\u8C61\uFF08fromJson \u904D\u5386 Object.keys(attrs) \u4F1A throw\uFF09`);
        }
        switch (type) {
          case "line":
            pair(s.startPoint, `${p}.startPoint`);
            pair(s.endPoint, `${p}.endPoint`);
            break;
          case "polyline":
          case "polygon": {
            const pts = s.points;
            if (!Array.isArray(pts) || pts.length < 2) {
              errors.push(`${p}.points \u987B\u4E3A \u22652 \u70B9\u6570\u7EC4`);
            } else {
              for (const q of pts) {
                if (Array.isArray(q) && typeof q[0] === "number")
                  pair(q, `${p}.points[]`);
                else if (!Array.isArray(q) || q.length < 3)
                  errors.push(`${p}.points[] \u975E\u6CD5: ${JSON.stringify(q)}`);
              }
            }
            break;
          }
          case "circle":
            pair(s.center, `${p}.center`);
            if (!(Number(s.radius) > 0))
              errors.push(`${p}.radius \u987B >0`);
            break;
          case "rect":
            pair(s.position, `${p}.position`);
            pair(s.size, `${p}.size`);
            break;
          case "text":
          case "dynamicText": {
            pair(s.position, `${p}.position`);
            if (!s.attrs || typeof s.attrs !== "object") {
              errors.push(`${p} \u7F3A attrs \u5BF9\u8C61\uFF08ma.fromJson \u904D\u5386 attrs \u4F1A throw\uFF09`);
            }
            const autoResize = s.autoWrap === false && s.isDxfText === true;
            if (!autoResize)
              pair(s.size, `${p}.size\uFF08\u975E autoWrap:false+isDxfText:true \u65F6\u5FC5\u586B\uFF09`);
            break;
          }
        }
      }
    }
    /** content：必须是对象；offset/pins[].offset 须为 [x,y] 有限数 */
    checkContent(raw, at, errors) {
      let c;
      try {
        c = JSON.parse(raw);
      } catch (e) {
        errors.push(`${at} content JSON \u89E3\u6790\u5931\u8D25: ${String(e)}`);
        return;
      }
      if (!c || typeof c !== "object" || Array.isArray(c)) {
        errors.push(`${at} content \u5FC5\u987B\u662F\u5BF9\u8C61`);
        return;
      }
      const pair = (v, label2) => {
        if (!Array.isArray(v) || v.length < 2) {
          errors.push(`${at} ${label2} \u987B\u4E3A [x,y]`);
          return;
        }
        if (!Number.isFinite(Number(v[0])) || !Number.isFinite(Number(v[1]))) {
          errors.push(`${at} ${label2} \u5750\u6807\u975E\u6CD5: ${JSON.stringify(v)}`);
        }
      };
      if (typeof c.symbol === "string")
        checkSvgAttributes(c.symbol, `${at} content.symbol`, errors);
      if (c.offset != null)
        pair(c.offset, "content.offset");
      for (const key3 of ["pins", "pinTexts"]) {
        const list = c[key3];
        if (list == null)
          continue;
        if (!Array.isArray(list)) {
          errors.push(`${at} content.${key3} \u5FC5\u987B\u662F\u6570\u7EC4`);
          continue;
        }
        for (const [i, item] of list.entries()) {
          if (item?.offset != null)
            pair(item.offset, `content.${key3}[${i}].offset`);
        }
      }
      if (c.symbol != null && typeof c.symbol !== "string") {
        errors.push(`${at} content.symbol \u5FC5\u987B\u662F\u5B57\u7B26\u4E32`);
      }
    }
  };
  function packAds(adsPackage) {
    const packager = new AdsPackager();
    return packager.pack(adsPackage);
  }
  function unpackAds(compressedData) {
    const packager = new AdsPackager();
    return packager.unpack(compressedData);
  }
  function validateAds(adsPackage) {
    const packager = new AdsPackager();
    return packager.validate(adsPackage);
  }

  // packages/ads-mapper/dist/connection-fold.js
  var FOLD_TOLERANCE_MM = 1.5;
  var FOLD_RENAME = {
    PLCCP2: "PLCCP",
    DCP2: "DCP"
  };
  var PAIR_SYMBOL = "ACBP";
  function expectedSide(variant) {
    switch (variant.toUpperCase()) {
      case "A":
        return "below";
      case "C":
        return "above";
      case "B":
        return "right";
      case "D":
        return "left";
      default:
        return null;
    }
  }
  function isPaired(dual, acbp) {
    const side = expectedSide(dual.variant);
    if (!side)
      return false;
    const dx = acbp.position[0] - dual.position[0];
    const dy = acbp.position[1] - dual.position[1];
    switch (side) {
      case "below":
        return dy > 0 && Math.abs(dx) <= FOLD_TOLERANCE_MM;
      case "above":
        return dy < 0 && Math.abs(dx) <= FOLD_TOLERANCE_MM;
      case "right":
        return dx > 0 && Math.abs(dy) <= FOLD_TOLERANCE_MM;
      case "left":
        return dx < 0 && Math.abs(dy) <= FOLD_TOLERANCE_MM;
    }
  }
  function foldConnectionPoints(rows) {
    const kept = rows.map((r) => ({ ...r, position: [...r.position] }));
    const decisions = [];
    const groups = /* @__PURE__ */ new Map();
    for (const r of kept) {
      const key3 = `${r.variant.toUpperCase()}|${r.representationType}`;
      const list = groups.get(key3) ?? [];
      list.push(r);
      groups.set(key3, list);
    }
    const removed = /* @__PURE__ */ new Set();
    for (const list of groups.values()) {
      const duals = list.filter((r) => FOLD_RENAME[r.symbolName] != null);
      const acbps = list.filter((r) => r.symbolName === PAIR_SYMBOL);
      if (!duals.length || !acbps.length)
        continue;
      const used = /* @__PURE__ */ new Set();
      for (const dual of duals) {
        let best = null;
        let bestDist = Infinity;
        for (const a of acbps) {
          if (used.has(a.id))
            continue;
          if (!isPaired(dual, a))
            continue;
          const d = Math.hypot(a.position[0] - dual.position[0], a.position[1] - dual.position[1]);
          if (d < bestDist) {
            bestDist = d;
            best = a;
          }
        }
        if (!best)
          continue;
        used.add(best.id);
        removed.add(best.id);
        const to = FOLD_RENAME[dual.symbolName];
        decisions.push({
          renameId: dual.id,
          from: dual.symbolName,
          to,
          removeId: best.id,
          replaced: true
        });
        dual.symbolName = to;
      }
    }
    return { kept: kept.filter((r) => !removed.has(r.id)), decisions };
  }

  // packages/ads-mapper/dist/index.js
  function convertToAdsResult(intermediate, options) {
    const mapper = new AdsMapper(options);
    const ads = mapper.mapToAds(intermediate);
    const diagnostics = mapper.getDiagnostics();
    const validation = validateAds(ads);
    const report = mapper.getReport();
    return { bytes: packAds(ads), ads, diagnostics, validation, report };
  }
  function convertToAds(intermediate, options) {
    const r = convertToAdsResult(intermediate, options);
    if (!r.validation.valid) {
      throw new Error(`ADS\u5305\u9A8C\u8BC1\u5931\u8D25: ${r.validation.errors.join(", ")}`);
    }
    return r.bytes;
  }
  return __toCommonJS(dist_exports);
})();

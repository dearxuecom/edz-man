# EDZ to ADS Converter - Technical Specification

## 1. Project Overview

### 1.1 Purpose
Build a web-based converter that transforms EPLAN EDZ (component library) files into the proprietary ADS format, enabling seamless import of manufacturer component data into the existing platform without requiring customer-side software installation.

### 1.2 Goals
- **Zero Customer Installation**: No EPLAN, Rust, Node.js, Python, 7-Zip, Electron, or Tauri required on customer machines
- **Web-Based Experience**: Single-page upload → inspect → import/download workflow
- **Comprehensive Data Extraction**: Support manufacturer identity, parts, specifications, images, 2D macros, and symbols
- **Future Extensibility**: Architecture supporting additional source formats beyond EDZ
- **Diagnostic-Driven**: Clear per-part conversion status and warnings

### 1.3 Scope
**In Scope (V1):**
- Manufacturer and part identification
- Order numbers, models, descriptions, categories
- Technical attributes, dimensions, weight
- Product images and function templates
- Connection points and terminal descriptions
- 2D function symbols and window/page macros
- Component relationships and accessories

**Deferred (Post-V1):**
- 3D model resources (requires ADS schema extension)
- Complex macro semantics and advanced variants
- Enhanced accessory/component-group reconstruction
- Browser-local WebAssembly conversion option

## 2. Architecture

### 2.1 System Design
**Hybrid TypeScript + Rust architecture** with server-side processing:

```
┌─────────────────────────────────────────────────────┐
│          Existing Web Platform (TypeScript)         │
│  ┌───────────────────────────────────────────────┐  │
│  │  Upload Interface                             │  │
│  │  • EDZ file upload                           │  │
│  │  • Conversion progress tracking               │  │
│  │  • Result inspection UI                       │  │
│  └───────────────────────────────────────────────┘  │
│                        ↓                            │
│  ┌───────────────────────────────────────────────┐  │
│  │  Conversion Service (Backend)                 │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Rust EDZ Worker                        │  │  │
│  │  │  • Archive extraction (7-Zip/ZIP)       │  │  │
│  │  │  • Manifest parsing                     │  │  │
│  │  │  • EPLAN XML decoding                   │  │  │
│  │  │  • Macro/asset collection               │  │  │
│  │  │  → Outputs: Neutral Component Model     │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                   ↓                            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Intermediate Model (JSON)              │  │  │
│  │  │  Vendor-neutral representation:         │  │  │
│  │  │  • Parts, brands, categories            │  │  │
│  │  │  • Specs, functions, pins               │  │  │
│  │  │  • Graphics, diagnostics                │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                   ↓                            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  TypeScript ADS Mapper                  │  │  │
│  │  │  • Maps to AdsPackage contract          │  │  │
│  │  │  • Validates references                 │  │  │
│  │  │  • Generates diagnostics                │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                   ↓                            │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  ADS Packager                           │  │  │
│  │  │  • UTF-8 JSON serialization             │  │  │
│  │  │  • Gzip compression                     │  │  │
│  │  │  • .ads file generation                 │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
│                        ↓                            │
│  ┌───────────────────────────────────────────────┐  │
│  │  Result Delivery                              │  │
│  │  • Direct platform import                     │  │
│  │  • .ads file download                         │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### 2.2 Component Responsibilities

**Rust EDZ Worker:**
- Archive extraction supporting both 7-Zip EDZ and ZIP-based variants
- Manifest.xml parsing and file-to-part association
- EPLAN part XML normalization
- Property extraction and standardization
- Macro (.ema) decoding for 2D representations
- Asset collection (images, symbols, macros)
- Conversion problem tracking

**Intermediate Component Model:**
- Vendor-neutral JSON representation
- Decouples EPLAN specifics from ADS specifics
- Enables future support for other formats (e.g., AutoCAD Electrical, E3.series)
- Contains: parts, brands, categories, specifications, functions, pins, graphics, diagnostics

**TypeScript ADS Mapper:**
- Transforms neutral model to exact `AdsPackage` schema
- Validates all reference keys (brands, categories, pictures, symbols)
- Generates per-part conversion diagnostics
- Handles schema version requirements

**ADS Packager:**
- Serializes to UTF-8 JSON
- Applies gzip compression
- Generates `.ads` file with correct format markers

## 3. Input Format: EPLAN EDZ

### 3.1 EDZ Structure
EPLAN Device Exchange format comes in two variants:
- **7-Zip EDZ**: Proprietary 7-Zip compressed archive
- **ZIP-based EDZ**: Standard ZIP archive (used by some manufacturers like ABB)

### 3.2 Key EDZ Components
- `manifest.xml`: Package metadata and file listings
- Part XML files: Component specifications, properties, function templates
- Images: Manufacturer product photos (various formats)
- Macros: `.ema` files containing 2D/3D representations, connection points, symbols
- Supporting files: Documentation, certificates, datasheets

### 3.3 Supported Manufacturers
Target validation against packages from:
- Siemens
- Schneider Electric
- Phoenix Contact
- ABB
- WAGO
- Weidmüller

## 4. Output Format: ADS

### 4.1 ADS Package Structure
`.ads` file is a gzip-compressed UTF-8 JSON file with root structure:
- **Format marker**: `"format": "ea-part-ads"`
- **Version**: `1.0`
- **Root type**: `AdsPackage`

### 4.2 ADS Data Model
Based on `ea-part-structure.types.ts` schema:

**Core Entities:**
- `AdsMaterial`: Individual component/part with identity, description, specifications
- `AdsBrand`: Manufacturer information
- `AdsCategory`: Product classification hierarchy

**Resources:**
- `pictures`: Product images
- `symbols`: 2D function symbols
- `macros`: 2D window/page macro representations
- `layouts`: 2D layout views
- `features`: Function templates and capabilities
- `categoryTree`: Classification taxonomy

**Relationships:**
- Reference keys link materials to brands, categories, pictures, symbols
- Accessories and component groups tracked via relationships
- Variants handled through feature sets

### 4.3 Current Schema Limitations
**Gap Identified:** No 3D model resource type in current ADS contract.

**Resolution Options:**
1. Report 3D models as "not imported" in V1 diagnostics
2. Propose ADS schema extension for future support
3. Store 3D references as opaque metadata for later processing

## 5. Data Mapping: EPLAN → ADS

| EPLAN Source | ADS Destination | Notes |
|--------------|----------------|-------|
| Part number, order number, type | `AdsMaterial` identity fields | Primary identifiers |
| Part name, description | `AdsMaterial.description` | Human-readable labels |
| Manufacturer name, logo | `AdsBrand`, `AdsMaterial.brandRefKey` | Brand reference linkage |
| Product group, subgroup | `AdsMaterial.categoryPath`, `resources.categoryTree` | Hierarchical classification |
| Dimensions (W×H×D), weight | `otherAttributes.attributes` | Physical specifications |
| Technical properties (voltage, current, etc.) | `otherAttributes.attributes` | Electrical/mechanical specs |
| Function templates | `otherAttributes.features`, `resources.features` | Functional capabilities |
| Terminal descriptions, connection points | `otherAttributes.features`, macro pins | Connectivity information |
| Manufacturer product image | `resources.pictures`, `pictureRefKey` | Visual representation |
| 2D function symbols | `resources.symbols` | Schematic symbols |
| 2D window/page macros | `resources.macros` | Panel layout representations |
| 2D layout representations | `resources.layouts` | Alternative views |
| Component accessories | Material relationships | Linked components |
| 3D models | ⚠️ **Not mapped in V1** | Requires schema extension |

### 5.1 Mapping Details

**Identity Mapping:**
- EPLAN `T_ARTICLE_NR` → `AdsMaterial.partNumber`
- EPLAN `T_ORDER_NR` → `AdsMaterial.orderNumber`
- EPLAN `T_ARTICLE_TYPE` → `AdsMaterial.type`

**Classification Mapping:**
- EPLAN product groups → `categoryTree` hierarchy construction
- Multi-level category paths normalized to ADS format

**Attribute Mapping:**
- EPLAN properties extracted as key-value pairs
- Units preserved where available
- Standard property names mapped to ADS conventions

**Graphic Asset Mapping:**
- Image files associated via manifest → `pictures` resources
- Macro geometry decoded → `symbols`/`macros` resources
- Connection points from macros → pin definitions

## 6. Repository Analysis and Reuse Strategy

### 6.1 OpenECraft (Primary Parser Foundation)
**Repository**: https://github.com/nilres/OpenECraft  
**License**: MIT or Apache-2.0  
**Status**: ✅ **Use as first parser**

**Capabilities:**
- Recognizes both 7-Zip and ZIP-based EDZ variants
- Parses `manifest.xml` and associates files with parts
- Decodes EPLAN part XML with property normalization
- Associates images, macros, files with correct parts
- Attempts `.ema` macro decoding and 3D geometry extraction
- Explicit conversion problem tracking

**Integration Approach:**
- Evaluate `openecraft-edz` crate against real-world packages (Stage 0)
- Reuse as-is if validation succeeds
- Fork/extend if modifications needed for missing manufacturers or formats
- Build Rust service wrapper around the crate

### 6.2 OpenWiring (Reference Study Only)
**Repository**: https://github.com/elconfa/OpenWiring  
**License**: GPL-3.0  
**Status**: ⚠️ **Study only, do not copy code**

**Capabilities:**
- TypeScript EDZ importer using `7z-wasm`
- Reads article data, function templates, pictures
- Converts XML-format EPLAN macros to 2D symbols

**Limitations:**
- Does NOT read binary macros
- Does NOT support 3D macros or page macros
- GPL license incompatible with proprietary codebase

**Usage:**
- Study TypeScript conversion workflow patterns
- Review diagnostic/error handling approaches
- Understand browser-based extraction challenges
- **Do NOT copy code** due to GPL-3.0 restrictions

### 6.3 ecad-view (Architecture Reference)
**Repository**: https://github.com/Canary-ECAD/ecad-view  
**License**: Check repository  
**Status**: ℹ️ **Architecture ideas only**

**Capabilities:**
- Browser-based viewer for `.epdz` projects and `.e3d` models
- Local 7-Zip extraction
- E3D model rendering

**Limitations:**
- NOT an EDZ component-library importer
- Focused on project viewing, not part data extraction

**Usage:**
- Borrow browser-first architecture concepts
- Consider UI/UX patterns for file inspection
- **Do NOT use** for parser implementation

### 6.4 eplan-scripting-skill (Future Automation)
**Repository**: https://github.com/Canary-ECAD/eplan-scripting-skill  
**Status**: 📌 **Keep for future reference**

**Purpose:**
- Agent instructions for EPLAN API automation
- C# scripting, Remote Client workflows

**Current Relevance:**
- **Not applicable for uploaded EDZ parser** (requires running EPLAN)
- Retain for potential future EPLAN automation tasks
- May be useful for direct EPLAN integration scenarios

## 7. Technical Decisions and Rationale

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Customer deployment** | Web platform only | Zero installation burden; universal access |
| **Parser language** | Rust | Performance, memory safety, OpenECraft compatibility |
| **Business logic language** | TypeScript | Existing platform integration; rapid development |
| **Parser execution** | Server-side isolated worker | Security, resource control, consistent environment |
| **EDZ parser** | OpenECraft (evaluate first) | Most complete open-source solution; MIT/Apache license |
| **Intermediate model** | Vendor-neutral JSON | Enables future format support; clean separation |
| **Export format** | Gzip-compressed .ads | Matches existing ADS contract |
| **Desktop helper** | Do not build for V1 | Avoid installation complexity; web-first approach |
| **EPLAN installation** | Not required | Converter works from EDZ files alone |
| **3D model support** | Defer to post-V1 | Requires ADS schema extension; focus on 2D first |

### 7.1 Why Hybrid TypeScript + Rust

**Rust for Parsing:**
- Complex binary format handling (7-Zip, ZIP)
- Performance-critical decompression and XML parsing
- Memory-safe handling of untrusted archives
- OpenECraft ecosystem compatibility

**TypeScript for Business Logic:**
- Seamless integration with existing web platform
- Rapid ADS mapping and validation logic development
- Easier maintenance by existing team
- Rich JSON manipulation and schema validation libraries

**Separation via Intermediate Model:**
- Clean boundary between formats
- Independent evolution of parser and mapper
- Testability: validate each layer independently
- Extensibility: add other source formats without touching ADS logic

### 7.2 Security and Resource Considerations

**Archive Extraction Limits:**
- Maximum compressed file size (e.g., 500 MB)
- Maximum expanded size (e.g., 2 GB)
- Maximum file count per archive (e.g., 10,000 files)
- Execution timeout (e.g., 5 minutes)
- Memory limit per worker instance

**Privacy:**
- Uploaded packages remain private by default
- Secure temporary storage with automatic cleanup
- No package data shared between customers

**Validation:**
- Archive bomb detection (compression ratio checks)
- Path traversal prevention during extraction
- Malformed XML rejection
- Resource exhaustion protection

## 8. User Experience Flow

### 8.1 Upload Page
```
┌─────────────────────────────────────────┐
│  EDZ to ADS Converter                   │
│                                         │
│  Upload your EPLAN EDZ package:         │
│  ┌─────────────────────────────────┐   │
│  │ [Drop EDZ file or click to browse] │
│  └─────────────────────────────────┘   │
│                                         │
│  Supported formats:                     │
│  • 7-Zip EDZ (.edz)                    │
│  • ZIP-based EDZ (.edz, .zip)          │
│                                         │
│           [Upload & Convert]            │
└─────────────────────────────────────────┘
```

### 8.2 Processing View
```
┌─────────────────────────────────────────┐
│  Converting: Phoenix_Contact_Catalog.edz│
│                                         │
│  ✓ Extracting archive                  │
│  ✓ Reading manifest                    │
│  ⟳ Processing parts (127/245)         │
│  ⋯ Mapping to ADS format               │
│  ⋯ Validating references               │
│                                         │
│  Progress: ████████░░░ 52%             │
└─────────────────────────────────────────┘
```

### 8.3 Results View
```
┌─────────────────────────────────────────────────────┐
│  Conversion Complete                                │
│                                                     │
│  ✓ 245 parts converted                            │
│  ⚠ 3 parts with warnings                          │
│  ✓ 128 images imported                            │
│  ✓ 95 symbols imported                            │
│  ⚠ 12 3D models not supported (deferred)          │
│                                                     │
│  ┌────────────────────────────────────────────┐   │
│  │ Part List Preview:                         │   │
│  │ ☑ 2904185 - CLIPLINE Terminal Block       │   │
│  │ ☑ 3002751 - Fuse Terminal Block           │   │
│  │ ⚠ 3003840 - Relay Base (missing symbol)   │   │
│  │ ...                                        │   │
│  └────────────────────────────────────────────┘   │
│                                                     │
│  [Import to Library]  [Download .ads]  [View Log]  │
└─────────────────────────────────────────────────────┘
```

### 8.4 Diagnostic Log Example
```
Package: Phoenix_Contact_Catalog.edz
Manufacturer: Phoenix Contact
Parts processed: 245

Part: 2904185 - CLIPLINE Terminal Block
  ✓ Basic attributes
  ✓ Product image
  ✓ 2D symbol
  ✓ Function template
  
Part: 3003840 - Relay Base
  ✓ Basic attributes
  ✓ Product image
  ⚠ No 2D symbol found in EDZ
  ✓ Function template

Part: 3010452 - Contactor Relay
  ✓ Basic attributes
  ✓ Product image
  ✓ 2D symbol
  ⚠ 3D model found but not imported (not supported in V1)
```

## 9. Success Criteria

### 9.1 Functional Requirements
- ✅ Customer uploads EDZ without installing software
- ✅ Converter extracts parts, brands, categories, attributes
- ✅ Product images correctly associated with parts
- ✅ 2D symbols and macros rendered with connection points
- ✅ Generated .ads file imports without manual editing
- ✅ Diagnostics clearly report any unsupported data

### 9.2 Quality Requirements
- ✅ 95%+ of parts from major manufacturers convert successfully
- ✅ Zero data corruption or cross-part contamination
- ✅ Processing time < 2 minutes for typical catalogs (< 500 parts)
- ✅ Clear diagnostics for any dropped or approximated data

### 9.3 Non-Functional Requirements
- ✅ Security: No arbitrary code execution from uploaded files
- ✅ Reliability: Graceful handling of malformed EDZ files
- ✅ Scalability: Multiple concurrent conversions supported
- ✅ Maintainability: Clear separation between parser and mapper

## 10. Future Considerations

### 10.1 Post-V1 Enhancements
- 3D model resource support (requires ADS schema extension)
- Complex macro semantics (nested, parameterized, conditional)
- Enhanced accessory graph reconstruction
- Multi-language support for part descriptions
- Batch conversion of entire manufacturer catalogs

### 10.2 Alternative Architectures
- **Browser-local conversion**: Compile Rust to WebAssembly, run entirely client-side
  - Pros: Zero server cost, instant processing, enhanced privacy
  - Cons: Browser compatibility, memory limits, initial download size
  - Decision: Defer until server-side approach validated

### 10.3 Additional Source Formats
Intermediate model designed to support:
- AutoCAD Electrical part libraries
- E3.series component databases
- Generic XML/CSV part lists
- Other ECAD vendor formats

---

**Document Version**: 1.0  
**Last Updated**: 2026-12-07  
**Status**: Active

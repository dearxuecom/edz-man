# EDZ to ADS Converter - Implementation Plan

## Overview

This document outlines the staged implementation approach for the EDZ to ADS converter, ensuring incremental delivery of validated functionality with clear acceptance criteria at each stage.

## Stage 0: Parser Validation

**Goal**: Prove that `openecraft-edz` can reliably extract data from real-world EDZ packages before committing to the architecture.

### 0.1 Test Package Collection

**Objective**: Gather representative EDZ packages from multiple manufacturers and variants.

**Target Manufacturers:**
- Siemens
- Schneider Electric
- Phoenix Contact
- ABB
- WAGO
- Weidmüller

**Package Variants to Test:**
- 7-Zip EDZ format (Siemens, Schneider, Phoenix Contact, WAGO, Weidmüller)
- ZIP-based EDZ format (ABB and others)
- Single-part packages (simple validation)
- Multi-part packages (complex catalogs with 100+ parts)
- Packages with rich assets (multiple images, 2D/3D macros)
- Packages with minimal data (basic part info only)
- Packages with unusual/missing files (edge case handling)

**Success Criteria:**
- ✅ Minimum 3 packages per manufacturer
- ✅ Both 7-Zip and ZIP variants represented
- ✅ Range from simple (< 10 parts) to complex (200+ parts)
- ✅ Mix of asset-rich and minimal packages

### 0.2 Parser Integration Test

**Objective**: Create minimal Rust test harness that exercises `openecraft-edz` against collected packages.

**Tasks:**
1. Set up Rust project with `openecraft-edz` dependency
2. Write extraction test for each package:
   - Archive opens successfully
   - Manifest.xml parsed correctly
   - Part count matches expected
   - Files associated with correct parts
3. Document extraction outcomes per package
4. Identify gaps or failures

**Test Harness Structure:**
```rust
// tests/parser_validation.rs
#[test]
fn test_siemens_package_extraction() {
    let edz_path = "test-data/siemens_catalog.edz";
    let result = openecraft_edz::extract(edz_path);
    
    assert!(result.is_ok());
    let package = result.unwrap();
    
    assert_eq!(package.parts.len(), 245);
    assert!(package.manifest.is_some());
    // ... additional assertions
}
```

**Deliverable**: Extraction capability matrix

| Manufacturer | Package | Parts | 7z/ZIP | Extract | Manifest | Images | Macros | Notes |
|--------------|---------|-------|--------|---------|----------|--------|--------|-------|
| Siemens | catalog_01.edz | 245 | 7-Zip | ✅ | ✅ | ✅ | ✅ | - |
| Schneider | products.edz | 128 | 7-Zip | ✅ | ✅ | ✅ | ⚠️ | 3 macros failed |
| Phoenix Contact | terminal.edz | 89 | 7-Zip | ✅ | ✅ | ✅ | ✅ | - |
| ABB | switches.edz | 42 | ZIP | ✅ | ✅ | ✅ | ❌ | No macros in package |
| WAGO | connectors.edz | 156 | 7-Zip | ✅ | ⚠️ | ✅ | ✅ | Manifest schema variant |
| Weidmüller | automation.edz | 203 | 7-Zip | ✅ | ✅ | ✅ | ✅ | - |

**Success Criteria:**
- ✅ 90%+ packages extract successfully
- ✅ All manufacturers represented in successful extractions
- ✅ Clear documentation of any failures or limitations
- ✅ Decision made: use openecraft-edz as-is, fork, or build custom

**Decision Point**: If openecraft-edz succeeds on 90%+ test cases → proceed to Stage 1. If significant failures → evaluate fork/modify or alternative parser approach.

### 0.3 Data Structure Validation

**Objective**: Confirm extracted data contains fields needed for ADS mapping.

**Validation Checklist per Part:**
- ✅ Part number, order number extracted
- ✅ Part name, description available
- ✅ Manufacturer information present
- ✅ Product category/group identified
- ✅ Technical attributes (dimensions, weight, properties) accessible
- ✅ Image files correctly associated
- ✅ Function templates available (if present in EDZ)
- ✅ Macro files extracted (if present)
- ✅ Connection point data readable

**Deliverable**: Data completeness report showing percentage of parts with each data type across test packages.

**Success Criteria:**
- ✅ 95%+ parts have basic identity (number, name, manufacturer)
- ✅ 80%+ parts have technical attributes
- ✅ 70%+ parts have images
- ✅ Clear understanding of data gaps to handle in mapping layer

---

## Stage 1: Basic EDZ-to-ADS Conversion

**Goal**: Convert core part data (identity, attributes, images) from EDZ to valid ADS packages without 2D graphics.

### 1.1 Rust Service Wrapper

**Objective**: Create production-ready Rust service that exposes EDZ extraction via API.

**Tasks:**
1. Design service API:
   - Input: EDZ file path or bytes
   - Output: Intermediate JSON model
2. Implement resource limits:
   - Max compressed size: 500 MB
   - Max expanded size: 2 GB
   - Max file count: 10,000 files
   - Execution timeout: 5 minutes
   - Memory limit: 2 GB per worker
3. Add security validations:
   - Archive bomb detection (compression ratio > 100:1)
   - Path traversal prevention
   - Malformed archive rejection
4. Implement diagnostic collection:
   - Per-part extraction status
   - Per-file processing warnings
   - Overall conversion summary
5. Write unit tests for edge cases:
   - Empty archives
   - Corrupted files
   - Missing manifests
   - Unusual directory structures

**Deliverable**: Rust service binary or library with clean JSON output API

**Success Criteria:**
- ✅ Service extracts all Stage 0 test packages
- ✅ Resource limits enforced (service terminates gracefully on violations)
- ✅ Diagnostics capture all warnings and errors
- ✅ Zero crashes on malformed input

### 1.2 Intermediate Model Definition

**Objective**: Define vendor-neutral JSON schema representing extracted component data.

**Schema Structure:**
```typescript
interface IntermediatePackage {
  metadata: {
    sourceFormat: "eplan-edz";
    sourceFile: string;
    extractedAt: string;
    diagnostics: Diagnostic[];
  };
  
  brands: Brand[];
  categories: Category[];
  parts: Part[];
  assets: Asset[];
}

interface Brand {
  id: string;
  name: string;
  logoAssetId?: string;
}

interface Category {
  id: string;
  name: string;
  parentId?: string;
  path: string[];
}

interface Part {
  id: string;
  partNumber: string;
  orderNumber?: string;
  name: string;
  description?: string;
  brandId: string;
  categoryId?: string;
  
  attributes: Attribute[];
  features: Feature[];
  relationships: Relationship[];
  
  imageAssetIds: string[];
  symbolAssetIds: string[];
  macroAssetIds: string[];
  
  diagnostics: Diagnostic[];
}

interface Attribute {
  key: string;
  value: string;
  unit?: string;
  category?: "physical" | "electrical" | "mechanical" | "other";
}

interface Feature {
  type: "terminal" | "function-template" | "connection-point" | "other";
  name: string;
  properties: Record<string, string>;
}

interface Asset {
  id: string;
  type: "image" | "symbol" | "macro-2d" | "macro-3d" | "document";
  filename: string;
  mimeType?: string;
  data: Uint8Array | "ref:path/to/file";
  metadata: Record<string, any>;
}

interface Diagnostic {
  severity: "info" | "warning" | "error";
  code: string;
  message: string;
  context?: Record<string, any>;
}
```

**Tasks:**
1. Formalize intermediate schema in TypeScript definitions
2. Document mapping from openecraft-edz output to intermediate model
3. Write JSON schema validation rules
4. Create sample intermediate JSON files for testing

**Deliverable**: `intermediate-model.types.ts` and JSON Schema definition

**Success Criteria:**
- ✅ Schema accommodates all Stage 0 extracted data
- ✅ Clear semantics for each field
- ✅ Extensible for future source formats
- ✅ Validates correctly with JSON Schema validator

### 1.3 TypeScript ADS Mapper (Core Data)

**Objective**: Transform intermediate model to ADS format, mapping part identity, attributes, brands, categories, and images.

**Tasks:**
1. Implement mapper functions:
   - `Brand[] → AdsBrand[]` + reference key generation
   - `Category[] → categoryTree` + path normalization
   - `Part.identity → AdsMaterial.identity`
   - `Part.attributes → AdsMaterial.otherAttributes.attributes`
   - `Part.imageAssets → resources.pictures` + reference linkage
2. Build reference validator:
   - Verify all `brandRefKey` references exist in brands
   - Verify all `categoryPath` entries exist in categoryTree
   - Verify all `pictureRefKey` references exist in pictures
3. Implement diagnostic aggregation:
   - Collect warnings from intermediate model
   - Add mapping-layer warnings (e.g., missing references)
   - Generate per-part status summary
4. Write unit tests:
   - Mock intermediate model → verify ADS structure
   - Test reference resolution
   - Test missing data handling

**Deliverable**: TypeScript mapper module with comprehensive tests

**Success Criteria:**
- ✅ All intermediate parts map to valid AdsMaterial entries
- ✅ Brand and category references resolve correctly
- ✅ Image associations preserved
- ✅ Diagnostics flag any dropped data

### 1.4 ADS Packager

**Objective**: Serialize mapped ADS structure to gzip-compressed .ads file.

**Tasks:**
1. Implement JSON serialization:
   - UTF-8 encoding
   - Format: `{ "format": "ea-part-ads", "version": "1.0", ... }`
2. Apply gzip compression
3. Add integrity validation:
   - JSON schema validation before compression
   - File size sanity checks
4. Write file I/O utilities:
   - Save to disk
   - Stream to HTTP response

**Deliverable**: ADS packaging module

**Success Criteria:**
- ✅ Generated .ads files decompress to valid JSON
- ✅ Format and version markers present
- ✅ Files match AdsPackage schema exactly

### 1.5 Integration and End-to-End Test

**Objective**: Wire Rust service → Intermediate model → ADS mapper → Packager into single pipeline.

**Tasks:**
1. Create conversion orchestrator:
   - Accepts EDZ file upload
   - Calls Rust service
   - Parses intermediate JSON
   - Calls ADS mapper
   - Calls packager
   - Returns .ads file + diagnostics
2. Test full pipeline with Stage 0 packages:
   - For each test package, generate .ads file
   - Validate .ads file imports into platform
   - Compare part count, brands, categories
3. Manual inspection:
   - Verify part details in platform match EDZ data
   - Check images display correctly
   - Review diagnostic logs for accuracy

**Deliverable**: Working end-to-end converter (without 2D graphics)

**Success Criteria:**
- ✅ All Stage 0 test packages convert without errors
- ✅ Generated .ads files import into platform successfully
- ✅ No manual editing required
- ✅ 95%+ of parts have complete basic data
- ✅ Diagnostics accurately report any missing data

### 1.6 Web UI Integration

**Objective**: Add conversion page to existing web platform.

**Tasks:**
1. Upload page:
   - File picker supporting .edz files
   - Drag-and-drop zone
   - Upload progress indicator
2. Processing view:
   - Real-time conversion status
   - Progress percentage
   - Current operation display
3. Results view:
   - Summary statistics (parts, images, warnings)
   - Part list preview with status icons
   - Diagnostic log viewer
   - Import and download buttons
4. Error handling:
   - User-friendly messages for common failures
   - Support contact link for unrecoverable errors

**Deliverable**: Deployed conversion page in production

**Success Criteria:**
- ✅ Customers can upload EDZ and receive .ads without technical knowledge
- ✅ Processing completes in < 2 minutes for typical packages
- ✅ Clear diagnostics for any issues
- ✅ Smooth import or download experience

---

## Stage 2: 2D Macro and Symbol Conversion

**Goal**: Extend converter to transform EPLAN 2D macros and symbols into ADS graphic resources, including connection points and variants.

### 2.1 Macro Parsing Research

**Objective**: Understand EPLAN .ema macro format and openecraft-edz's macro decoding capabilities.

**Tasks:**
1. Document .ema structure:
   - Geometry primitives (lines, arcs, polygons, text)
   - Connection points (position, direction, type)
   - Layers and groups
   - Variants and conditional rendering
2. Test openecraft-edz macro extraction:
   - Which macro types decode successfully?
   - Which elements are accessible (geometry, pins, text)?
   - Which macros fail or return incomplete data?
3. Compare to OpenWiring's approach (reference only, no code copying):
   - How does it convert XML macros?
   - What limitations did it encounter?

**Deliverable**: Macro format documentation and extraction capability report

**Success Criteria:**
- ✅ Clear understanding of EPLAN macro primitives
- ✅ Identified which macro types are parseable
- ✅ Documented gaps (e.g., binary macros, 3D macros)

### 2.2 ADS Graphics Schema Study

**Objective**: Understand ADS symbol/macro resource structure and rendering requirements.

**Tasks:**
1. Review ADS schema:
   - `resources.symbols` structure
   - `resources.macros` structure
   - `resources.layouts` structure
2. Identify ADS shape primitives and attributes
3. Determine pin/connection-point representation
4. Understand variant mechanisms
5. Test ADS graphic rendering:
   - Create sample symbols manually
   - Import and verify rendering in platform

**Deliverable**: ADS graphics mapping specification

**Success Criteria:**
- ✅ Documented mapping from EPLAN primitives to ADS shapes
- ✅ Connection point mapping defined
- ✅ Variant handling approach established
- ✅ Sample ADS symbols render correctly

### 2.3 Geometry Conversion Engine

**Objective**: Build translator from EPLAN macro geometry to ADS shapes.

**Tasks:**
1. Implement primitive converters:
   - EPLAN line → ADS line
   - EPLAN arc/circle → ADS arc/circle
   - EPLAN polygon → ADS polygon/polyline
   - EPLAN text → ADS text with positioning
2. Handle coordinate system transformations:
   - Origin mapping
   - Scale conversion
   - Rotation handling
3. Support layers and grouping:
   - Map EPLAN layers to ADS equivalents
   - Preserve visual hierarchy
4. Write unit tests for each primitive type

**Deliverable**: Geometry conversion module with tests

**Success Criteria:**
- ✅ All supported EPLAN primitives convert to ADS
- ✅ Visual fidelity maintained (geometry matches)
- ✅ Coordinate systems align correctly

### 2.4 Connection Point Mapping

**Objective**: Extract EPLAN connection points and map to ADS pins.

**Tasks:**
1. Parse connection point data from macros:
   - Position (x, y)
   - Direction (angle or north/south/east/west)
   - Type (electrical, pneumatic, etc.)
   - Label/name
2. Convert to ADS pin format:
   - Position mapping
   - Direction normalization
   - Type categorization
3. Associate pins with correct part variants
4. Validate pin positions render correctly with symbols

**Deliverable**: Connection point conversion module

**Success Criteria:**
- ✅ All connection points from macros extracted
- ✅ Positions and directions correct in ADS
- ✅ Pins render at correct locations on symbols

### 2.5 Variant and Dynamic Content

**Objective**: Handle EPLAN macro variants and dynamic text/attribute labels.

**Tasks:**
1. Identify variant mechanisms in EPLAN macros:
   - Conditional geometry
   - Switchable representations
2. Map to ADS variant system:
   - Define variant identifiers
   - Associate geometry sets with variants
3. Handle dynamic text:
   - Attribute value bindings (e.g., part number, voltage)
   - Text substitution rules
4. Test multi-variant parts:
   - Verify each variant renders correctly
   - Confirm dynamic text updates appropriately

**Deliverable**: Variant conversion implementation

**Success Criteria:**
- ✅ Parts with multiple representations map to ADS variants
- ✅ Dynamic text binds to correct attributes
- ✅ Variants selectable and render distinctly in platform

### 2.6 Unsupported Reference Handling

**Objective**: Identify and report unsupported macro elements explicitly.

**Tasks:**
1. Document unsupported elements:
   - Binary-only macros
   - 3D macros (deferred to Stage 3)
   - Complex nested macros
   - Proprietary extensions
2. Add diagnostics for unsupported elements:
   - Warning level: "symbol not fully imported"
   - Detail: which elements omitted
3. Consider fallback strategies:
   - Rasterized image of symbol (if available)
   - Placeholder graphic

**Deliverable**: Diagnostic reporting for unsupported macros

**Success Criteria:**
- ✅ All unsupported macros flagged clearly
- ✅ Diagnostics explain what is missing
- ✅ No silent failures or partial conversions without warnings

### 2.7 End-to-End Graphics Testing

**Objective**: Validate 2D symbol/macro conversion with real packages.

**Tasks:**
1. Select test packages rich in 2D macros:
   - Terminal blocks (many connection points)
   - Relays (variants for different coil voltages)
   - Switches (multiple positions)
2. Run full conversion pipeline
3. Inspect ADS symbols in platform:
   - Visual appearance matches EPLAN preview
   - Connection points positioned correctly
   - Variants work as expected
4. Measure conversion success rate:
   - Percentage of macros converted successfully
   - Percentage with minor issues (warnings)
   - Percentage failed (errors)

**Deliverable**: Graphics conversion validation report

**Success Criteria:**
- ✅ 80%+ macros convert with no warnings
- ✅ 90%+ macros convert with acceptable quality (minor warnings OK)
- ✅ All failures explained in diagnostics
- ✅ Symbols render correctly in platform

---

## Stage 3: Advanced Engineering Data

**Goal**: After Stages 1 and 2 are stable, add support for 3D models and complex engineering metadata.

### 3.1 ADS Schema Extension for 3D Models

**Objective**: Design and propose ADS schema changes to support 3D model resources.

**Tasks:**
1. Survey existing 3D model formats in EDZ packages:
   - STEP (.stp, .step)
   - IGES (.igs, .iges)
   - Proprietary EPLAN 3D formats
2. Design ADS 3D resource schema:
   ```typescript
   interface Ads3DModel {
     id: string;
     format: "step" | "iges" | "other";
     filename: string;
     data: Uint8Array | "ref:url";
     boundingBox?: { width: number; height: number; depth: number };
     thumbnailRefKey?: string;
   }
   ```
3. Propose integration with AdsMaterial:
   - Add `model3dRefKey?: string` to AdsMaterial
   - Add `models3d: Ads3DModel[]` to resources
4. Present proposal to platform team for review

**Deliverable**: ADS 3D schema proposal document

**Success Criteria:**
- ✅ Schema accommodates common 3D formats
- ✅ Backward compatible with existing ADS files
- ✅ Platform team approval or feedback received

### 3.2 3D Model Extraction and Conversion

**Objective**: Extract 3D models from EDZ and include in ADS packages.

**Tasks:**
1. Update intermediate model to include 3D assets
2. Extend Rust service to extract 3D files:
   - Identify 3D model files in EDZ
   - Associate with correct parts
   - Extract geometry data
3. Update ADS mapper to populate 3D resources:
   - Convert intermediate 3D assets to ADS format
   - Generate reference keys
   - Link to materials
4. Test with 3D-rich packages:
   - Verify models extract correctly
   - Confirm format preservation (STEP, IGES)
   - Validate file associations

**Deliverable**: 3D model conversion implementation

**Success Criteria:**
- ✅ 3D models extracted from EDZ
- ✅ Models correctly associated with parts in ADS
- ✅ Files readable by platform 3D viewer (if available)

### 3.3 Complex Macro Semantics

**Objective**: Handle advanced macro features like nesting, parameterization, and conditional logic.

**Tasks:**
1. Research complex macro structures:
   - Nested macros (macros referencing other macros)
   - Parameterized macros (user-configurable dimensions, pin counts)
   - Conditional rendering (geometry depends on attribute values)
2. Design intermediate representation:
   - Macro template definitions
   - Instance parameters
   - Dependency graphs
3. Implement conversion logic:
   - Flatten nested macros or preserve hierarchy
   - Handle parameter substitution
   - Evaluate conditional rules
4. Test with complex parts:
   - Multi-pole terminal blocks (variable width)
   - Modular contactors (variable auxiliary contacts)

**Deliverable**: Advanced macro conversion module

**Success Criteria:**
- ✅ Nested macros convert without infinite loops
- ✅ Parameterized macros render with correct dimensions
- ✅ Conditional logic evaluates correctly or flags unsupported cases

### 3.4 Enhanced Accessory and Component Group Reconstruction

**Objective**: Improve modeling of part relationships, accessories, and kits.

**Tasks:**
1. Study EPLAN accessory data structures:
   - Accessory lists
   - Required/optional designations
   - Quantity specifications
2. Map to ADS relationship model:
   - Define relationship types (requires, compatible-with, included-in)
   - Create accessory material references
3. Test with kit packages:
   - Starter kits with multiple components
   - Base products with optional accessories
   - Replacement part sets

**Deliverable**: Accessory conversion enhancement

**Success Criteria:**
- ✅ Accessory relationships preserved in ADS
- ✅ Quantities and types captured
- ✅ Platform displays related parts correctly

### 3.5 Metadata Preservation and Extensions

**Objective**: Capture additional EPLAN metadata not yet mapped.

**Tasks:**
1. Audit unmapped EPLAN fields:
   - Certifications (UL, CE, etc.)
   - Environmental ratings (IP, temperature range)
   - Application notes
   - Cross-references
2. Extend ADS attributes to accommodate:
   - Structured attribute sets
   - Multi-language descriptions
   - External links and documents
3. Update mapper to include extended metadata

**Deliverable**: Extended metadata mapping

**Success Criteria:**
- ✅ All relevant EPLAN metadata captured
- ✅ ADS attributes support rich data types
- ✅ No significant data loss reported in diagnostics

---

## Key Engineering Decisions

### Decision: Intermediate Model Independence

**Rationale**: Keep intermediate model vendor-neutral to enable future format support (AutoCAD Electrical, E3.series, etc.) without touching ADS mapping logic.

**Impact**:
- Clean separation of concerns
- Easier to test each layer independently
- More upfront design but long-term flexibility

### Decision: Rust for Parsing, TypeScript for Mapping

**Rationale**:
- Rust: Performance, memory safety, OpenECraft compatibility
- TypeScript: Platform integration, rapid development, team familiarity

**Impact**:
- Requires cross-language integration (JSON boundary)
- Slight serialization overhead (negligible vs. I/O time)
- Best of both worlds: safe parsing + agile business logic

### Decision: Server-Side Execution

**Rationale**: Zero customer installation burden, consistent environment, security control, resource enforcement.

**Impact**:
- Server processing cost
- Network upload time for large EDZ files
- Deferred browser-local option to post-V1

**Future Alternative**: Compile Rust to WebAssembly for browser-local conversion.

### Decision: Diagnostic-Driven Conversion

**Rationale**: Explicit reporting of unsupported/partial data builds trust and enables incremental improvement.

**Impact**:
- More upfront diagnostic infrastructure
- Clear user expectations
- Easier to validate and iterate

### Decision: 3D Deferred to Stage 3

**Rationale**: Focus on 2D graphics first (immediate customer value), extend schema deliberately for 3D.

**Impact**:
- Faster V1 delivery
- Clear messaging: 3D coming soon
- Requires ADS schema evolution

---

## Risk Areas and Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **OpenECraft parser fails on key packages** | Medium | High | Stage 0 validation catches early; fallback: fork or custom parser |
| **EPLAN macro format too complex** | Medium | Medium | Staged approach; report unsupported elements clearly |
| **ADS schema limitations** | Low | Medium | Intermediate model decouples; propose extensions as needed |
| **Performance issues with large packages** | Low | Medium | Resource limits, timeouts, profiling; optimize hot paths |
| **Security vulnerabilities (archive bombs, path traversal)** | Medium | High | Rust safety features, explicit validation, resource limits |
| **Customer confusion from diagnostics** | Medium | Low | User-friendly messaging, examples, support documentation |

---

## Validation Approach

### Unit Testing
- Rust parser: Edge cases, malformed inputs, resource limits
- Intermediate model: Schema validation, field completeness
- ADS mapper: Reference resolution, attribute mapping
- Geometry converter: Primitive transformations, coordinate systems

### Integration Testing
- End-to-end pipeline with curated test packages
- Verify .ads files import without errors
- Compare rendered symbols to EPLAN originals

### Manual Validation
- Visual inspection of converted parts in platform
- Review diagnostic logs for accuracy
- Customer UAT with real-world packages

### Performance Testing
- Benchmark conversion time vs. package size
- Memory profiling under load
- Concurrent conversion stress test

---

## Acceptance Criteria Summary

### Stage 0: Parser Validation
- ✅ 90%+ test packages extract successfully
- ✅ Clear extraction capability matrix
- ✅ Decision made on parser approach

### Stage 1: Basic Conversion
- ✅ All test packages convert to valid .ads files
- ✅ Generated files import without manual editing
- ✅ 95%+ parts have complete basic data
- ✅ Web UI deployed and functional

### Stage 2: 2D Graphics
- ✅ 80%+ macros convert with no warnings
- ✅ 90%+ macros convert with acceptable quality
- ✅ Symbols render correctly with connection points
- ✅ Variants work as expected

### Stage 3: Advanced Data
- ✅ 3D models extract and associate correctly
- ✅ ADS schema extended (approved)
- ✅ Complex macros handled or flagged appropriately
- ✅ Accessory relationships preserved

---

## Timeline Dependencies

**Stage 0** must complete before Stage 1 (parser validation gates architecture commitment).

**Stage 1** must be stable before Stage 2 (foundation for graphics work).

**Stage 2** should be mature before Stage 3 (2D graphics more critical than 3D for V1 customer value).

**Within each stage**: Rust service and intermediate model must precede ADS mapper; ADS mapper must precede packager; full pipeline integration comes last.

---

## Post-Implementation: Continuous Improvement

### Monitoring
- Track conversion success rate per manufacturer
- Monitor processing time and resource usage
- Log diagnostic frequency by type

### Feedback Loop
- Collect customer-reported issues with specific EDZ packages
- Prioritize support for high-impact manufacturers
- Iterate on diagnostic messaging clarity

### Maintenance
- Update parser as new EPLAN versions release
- Extend ADS schema as platform evolves
- Optimize performance hot paths identified in production

---

**Document Version**: 1.0  
**Last Updated**: 2026-12-07  
**Status**: Active

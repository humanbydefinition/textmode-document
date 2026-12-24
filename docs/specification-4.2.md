# Textmode document format 4.2

## Status and scope

This specification defines `textmode.document@4.2.0`. Starting with this
release, stable npm package and document format versions are kept in lockstep.
Both versions are `4.2.0` for this release. The package version identifies the
software release, while `formatVersion` identifies the on-disk format. The
[JSON Schema](../schemas/4.2/schema.json) uses Draft 2020-12 and is available as
`@textmode/document/schema/4.2`. Its `$id` is an identifier and does not
guarantee a hosted download.

A document stores ordered complete frame snapshots with editable cells in ordered layers and optional source-font or source-tileset references. It does not embed font files, tileset images, or other assets, a viewport, editor project state, history, palettes, selections, or post-processing.

`4.2.0` preserves the 4.1 tileset references and adds the optional `layer.name` display name. It extends `4.0.0` with optional `layer.tileset` references and canonical `tileset-v1-sha256` identities. All other `4.0.0` frame, timing, layer, grid, cell, transform, metadata, and SFNT font identity rules remain unchanged unless specified below.

## Encoding and root

Files are UTF-8 JSON objects. The root requires `format: "textmode.document"`,
`formatVersion: "4.2.0"`, and nonempty `frames`. Optional `metadata` follows the
4.0 rules. Root `layers`, `target`, `layer`, `grid`, and `canvas` remain obsolete
and invalid, including when null.

Unknown ordinary fields are allowed and omitted from canonical output at every
level. Readers accept only explicitly supported versions.

## Layer names

A layer may include an optional `name` for display. It is a nonempty, well-formed Unicode string of at most 4,096 UTF-16 code units by default. Preserve case, whitespace, and Unicode composition. Do not trim, normalize, sanitize, or truncate the value in the wire codec. Explicit `null`, an empty string, a nonstring, unpaired surrogates, or a value above the configured `maxMetadataStringLength` is invalid. The JSON Schema `maxLength` counts Unicode code points; the decoder applies the UTF-16 code-unit budget.

A name does not identify a layer. IDs remain unique within each frame and may repeat across frames for the same logical layer. Names may repeat, change, or be absent. Each frame is complete: an absent name does not inherit from an earlier snapshot.

## Layer glyph sources: `font` and `tileset`

A layer can include at most one glyph source reference:

- `font`: normalized standalone SFNT reference (`{ id: "sfnt-v1-sha256:<64hex>", name? }`).
- `tileset`: canonical bitmap tileset reference (`{ id: "tileset-v1-sha256:<64hex>", name?, colorMode? }`).

Specifying both `font` and `tileset` on the same layer is invalid (`INVALID_DOCUMENT`).
Explicit `null` is invalid for `font`, `tileset`, and any of their members.
Both `font.name` and `tileset.name`, when present, must be nonempty, bounded
(`maxMetadataStringLength`), well-formed Unicode strings without unpaired surrogates.
Matching uses the complete `id` alone; never match on `name` or a truncated digest.

### Tileset color mode and empty-cell semantics

`tileset.colorMode` is optional on the wire and canonicalizes to `"remap"` when omitted:

- `"remap"`: tiles act as monochrome glyph masks remapped to each cell's `foreground` and `background` colors (equivalent to `useTileColors(false)` in `textmode.js`).
- `"native"`: tiles render their authored RGBA pixel colors (equivalent to `useTileColors(true)` in `textmode.js`).

Across all layers—including `colorMode: "native"` layers—a cell is visually empty
if and only if both `foreground.a === 0` and `background.a === 0`. Producers
exporting occupied native-color tile cells must emit `foreground.a > 0` (typically
`#ffffffff`) so drawn tiles mapped to `" "` remain distinguishable from cleared cells.

## Tileset identity (`tileset-v1-sha256`)

The canonical tileset identity identifies the `(character -> tilePixels)` mapping
at native authored tile dimensions. Image container format (PNG, WebP, BMP, Canvas),
PNG metadata/compression, margins, spacing, `.char` line endings, tile sheet wrapping,
and output `fontSize` do not affect it.

The canonical SHA-256 byte stream uses this exact sequence:

1. ASCII `textmode.tileset.v1`, followed by one zero byte (`0x00`).
2. `tileWidth` as an unsigned 32-bit big-endian integer (`1..1024`).
3. `tileHeight` as an unsigned 32-bit big-endian integer (`1..1024`).
4. `tileCount` as an unsigned 32-bit big-endian integer (`1..65534`).
5. Entries sorted strictly ascending by raw unsigned UTF-8 byte sequence of each unique `character`:
    - UTF-8 byte length of `character` as an unsigned 32-bit big-endian integer.
    - Raw UTF-8 bytes of `character`.
    - `tileWidth * tileHeight * 4` unpremultiplied RGBA8 bytes (row-major, top-to-bottom, left-to-right), normalizing every transparent pixel (`a === 0`) to `(0, 0, 0, 0)`.

Hash the stream with SHA-256 and encode as lowercase hexadecimal after `tileset-v1-sha256:`.

The `@textmode/document/tileset` helper enforces `tileWidth <= 1024`,
`tileHeight <= 1024`, `tileCount <= 65534`, `64 MiB` uncompressed pixel budget,
and at most `64` Unicode scalar values per character.

## Auto-assigned characters (no `.char` file)

When a tileset has no explicit `.char` file, `autoAssignTilesetCharacters(count)`
assigns deterministic printable Unicode code points in tile index order:

- Indices `0..94` map to `U+0020..U+007E` (printable ASCII).
- Indices `95..55230` skip `U+007F..U+009F` and map to `U+00A0..U+D7FF`.
- Indices `55231..65533` skip UTF-16 surrogates (`U+D800..U+DFFF`) and map from `U+E000`.

## Historical migration

The decoder reads `4.1.0`, `4.0.0`, `3.1.0`, `3.0.0`, `2.0.0`, and legacy `1.x` documents
and returns canonical `4.2.0` documents:

- `4.0.0` documents keep all frames, durations, strict per-frame ID uniqueness, and `font` references. They ignore unknown `tileset` and `name` properties.
- `4.1.0` documents preserve tilesets and ignore unknown layer names.
- `4.0.0`, `4.1.0`, `3.1.0`, `3.0.0`, `2.0.0`, and `1.x` documents return canonical `4.2.0` output and emit a version migration warning. Older single-frame formats migrate as defined in [specification 4.0](specification-4.0.md#historical-migration).

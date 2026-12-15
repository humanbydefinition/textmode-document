---
layout: doc
editLink: false
title: tileset
description: Portable tileset identification and .char mapping helpers, separate from document decoding.
category: Modules
api: true
kind: Module
lastModified: 2026-12-15
---

[@textmode/document](../index.md) / tileset

# tileset

Portable tileset identification and `.char` mapping helpers, separate from document decoding.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [ParseTilesetCharMapOptions](interfaces/ParseTilesetCharMapOptions.md) | Layout parameters required to validate a `.char` map string. |
| [TilesetIdentityInput](interfaces/TilesetIdentityInput.md) | Input describing extracted native tileset pixels and character mappings. |

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [TilesetIdentityResult](type-aliases/TilesetIdentityResult.md) | Tileset identity on success, or a validation error on failure. |

## Variables

| Variable | Description |
| ------ | ------ |
| [MAX\_TILESET\_CHARACTER\_SCALARS](variables/MAX_TILESET_CHARACTER_SCALARS.md) | Maximum Unicode scalar values per tile character key. |
| [MAX\_TILESET\_PIXEL\_BYTES](variables/MAX_TILESET_PIXEL_BYTES.md) | Maximum uncompressed RGBA pixel byte budget accepted by `identifyTileset` (64 MiB). |
| [MAX\_TILESET\_TILE\_COUNT](variables/MAX_TILESET_TILE_COUNT.md) | Maximum number of addressable tiles accepted by `identifyTileset` and `autoAssignTilesetCharacters`. |
| [MAX\_TILESET\_TILE\_DIMENSION](variables/MAX_TILESET_TILE_DIMENSION.md) | Maximum tile width or height in pixels accepted by `identifyTileset`. |

## Functions

| Function | Description |
| ------ | ------ |
| [autoAssignTilesetCharacters](functions/autoAssignTilesetCharacters.md) | Generate the deterministic auto-assigned character list for a tileset without a `.char` map. |
| [identifyTileset](functions/identifyTileset.md) | Identify a canonical bitmap tileset from its native extracted tile RGBA pixels and character map. |
| [parseTilesetCharMap](functions/parseTilesetCharMap.md) | Parse and validate a `.char` file string against tileset column and tile count geometry. |

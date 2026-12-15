---
layout: doc
editLink: false
title: identifyTileset
description: Identify a canonical bitmap tileset from its native extracted tile RGBA pixels and character map.
category: Functions
api: true
kind: Function
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [tileset](../index.md) / identifyTileset

# Function: identifyTileset()

```ts
function identifyTileset(input): TilesetIdentityResult;
```

Identify a canonical bitmap tileset from its native extracted tile RGBA pixels and character map.

The identity hashes the domain separator `textmode.tileset.v1\0`, native tile dimensions,
tile count, and `(character, normalizedRGBA)` entries sorted strictly by unsigned UTF-8 bytes.
Transparent pixels (`a === 0`) are normalized to `(0, 0, 0, 0)`. Equivalent sheets stored in
different image formats, margins, spacing, or tile orders produce the same ID.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `input` | [`TilesetIdentityInput`](../interfaces/TilesetIdentityInput.md) | Native tile dimensions, unique character list, packed RGBA pixels, and optional metadata. |

## Returns

[`TilesetIdentityResult`](../type-aliases/TilesetIdentityResult.md)

The canonical tileset reference, or a typed validation error.

## Example

```ts
import { identifyTileset } from '@textmode/document/tileset';
const result = identifyTileset({
  tileWidth: 1,
  tileHeight: 1,
  characters: ['A'],
  tilePixels: new Uint8Array([255, 255, 255, 255]),
});
if (result.ok) console.log(result.tileset.id);
```

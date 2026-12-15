---
layout: doc
editLink: false
title: parseTilesetCharMap
description: Parse and validate a .char file string against tileset column and tile count geometry.
category: Functions
api: true
kind: Function
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [tileset](../index.md) / parseTilesetCharMap

# Function: parseTilesetCharMap()

```ts
function parseTilesetCharMap(text, options): string[];
```

Parse and validate a `.char` file string against tileset column and tile count geometry.

Strips an optional leading UTF-8 BOM, splits on CRLF/LF/CR, drops at most one trailing empty line,
and preserves spaces literally. Uses Unicode 17.0 extended grapheme clusters in all runtimes.
Checks row counts and character uniqueness.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `text` | `string` | UTF-8 `.char` file text. |
| `options` | [`ParseTilesetCharMapOptions`](../interfaces/ParseTilesetCharMapOptions.md) | Expected columns per row and total tile count. |

## Returns

`string`[]

Unique character strings in row-major tile order.

## Throws

If the map geometry, Unicode validity, or character uniqueness fails.

## Example

```ts
import { parseTilesetCharMap } from '@textmode/document/tileset';
const chars = parseTilesetCharMap('AB\nCD\n', { columns: 2, count: 4 });
```

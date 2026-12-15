---
layout: doc
editLink: false
title: autoAssignTilesetCharacters
description: Generate the deterministic auto-assigned character list for a tileset without a .char map.
category: Functions
api: true
kind: Function
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [tileset](../index.md) / autoAssignTilesetCharacters

# Function: autoAssignTilesetCharacters()

```ts
function autoAssignTilesetCharacters(count): string[];
```

Generate the deterministic auto-assigned character list for a tileset without a `.char` map.

Maps indices `0..94` to printable ASCII `U+0020..U+007E`, skips DEL and C1 controls (`0x7F..0x9F`),
maps `95..55230` to `U+00A0..U+D7FF`, skips UTF-16 surrogates (`0xD800..0xDFFF`), and continues
from `U+E000`.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `count` | `number` | Number of tiles (`1..65534`). |

## Returns

`string`[]

Array of unique single-scalar Unicode character strings in tile index order.

## Throws

If `count` is not a safe integer in `1..65534`.

## Example

```ts
import { autoAssignTilesetCharacters } from '@textmode/document/tileset';
const chars = autoAssignTilesetCharacters(3); // [' ', '!', '"']
```

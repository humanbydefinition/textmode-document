---
layout: doc
editLink: false
title: TilesetIdentityInput
description: Input describing extracted native tileset pixels and character mappings.
category: Interfaces
api: true
kind: Interface
lastModified: 2026-12-15
isInterface: true
---

[@textmode/document](../../index.md) / [tileset](../index.md) / TilesetIdentityInput

# Interface: TilesetIdentityInput

Input describing extracted native tileset pixels and character mappings.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-characters"></a> `characters` | readonly `string`[] | Unique, nonempty, well-formed Unicode character strings for tiles `0..count-1`. |
| <a id="property-colormode"></a> `colorMode?` | `"remap"` \| `"native"` | Optional color rendering mode (`remap` by default). |
| <a id="property-name"></a> `name?` | `string` | Optional display name (1..4096 UTF-16 code units, well-formed Unicode). |
| <a id="property-tileheight"></a> `tileHeight` | `number` | Native tile height in pixels (1..1024). |
| <a id="property-tilepixels"></a> `tilePixels` | `Uint8Array` | Tightly packed unpremultiplied RGBA8 pixels for all tiles in index order `0..count-1`. Expected byte length is `characters.length * tileWidth * tileHeight * 4`. |
| <a id="property-tilewidth"></a> `tileWidth` | `number` | Native tile width in pixels (1..1024). |

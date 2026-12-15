---
layout: doc
editLink: false
title: CanonicalTextmodeDocumentTilesetReference
description: Decoded tileset reference with explicit canonical color mode.
category: Interfaces
api: true
kind: Interface
lastModified: 2026-12-15
isInterface: true
---

[@textmode/document](../../index.md) / [document](../index.md) / CanonicalTextmodeDocumentTilesetReference

# Interface: CanonicalTextmodeDocumentTilesetReference

Decoded tileset reference with explicit canonical color mode.

## Extends

- `Omit`\<[`TextmodeDocumentTilesetReference`](TextmodeDocumentTilesetReference.md), `"colorMode"`\>

## Properties

| Property | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-colormode"></a> `colorMode` | `"remap"` \| `"native"` | Resolved tileset color mode (`remap` when omitted in wire input). | - |
| <a id="property-id"></a> `id` | `` `tileset-v1-sha256:${string}` `` | Complete canonical tileset identity, including a lowercase SHA-256 digest. | [`TextmodeDocumentTilesetReference`](TextmodeDocumentTilesetReference.md).[`id`](TextmodeDocumentTilesetReference.md#property-id) |
| <a id="property-name"></a> `name?` | `string` | Optional display name; do not use it for identity matching. | [`TextmodeDocumentTilesetReference`](TextmodeDocumentTilesetReference.md).[`name`](TextmodeDocumentTilesetReference.md#property-name) |

---
layout: doc
editLink: false
title: TextmodeDocumentTilesetReference
description: Portable identity of a canonical bitmap tileset. Matching uses only id.
category: Interfaces
api: true
kind: Interface
lastModified: 2026-12-15
isInterface: true
---

[@textmode/document](../../index.md) / [document](../index.md) / TextmodeDocumentTilesetReference

# Interface: TextmodeDocumentTilesetReference

Portable identity of a canonical bitmap tileset. Matching uses only id.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-colormode"></a> `colorMode?` | `"remap"` \| `"native"` | Optional tileset color mode; defaults to `remap` when omitted. |
| <a id="property-id"></a> `id` | `` `tileset-v1-sha256:${string}` `` | Complete canonical tileset identity, including a lowercase SHA-256 digest. |
| <a id="property-name"></a> `name?` | `string` | Optional display name; do not use it for identity matching. |

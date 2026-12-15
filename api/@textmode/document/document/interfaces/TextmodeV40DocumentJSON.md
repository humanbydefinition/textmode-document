---
layout: doc
editLink: false
title: TextmodeV40DocumentJSON
description: Historical textmode.document 4.0.0 payload accepted for migration to 4.1.0.
category: Interfaces
api: true
kind: Interface
lastModified: 2026-12-15
isInterface: true
---

[@textmode/document](../../index.md) / [document](../index.md) / TextmodeV40DocumentJSON

# Interface: TextmodeV40DocumentJSON

Historical textmode.document 4.0.0 payload accepted for migration to 4.1.0.

## Properties

| Property | Type | Description |
| ------ | ------ | ------ |
| <a id="property-format"></a> `format` | `"textmode.document"` | Document format discriminator. |
| <a id="property-formatversion"></a> `formatVersion` | `"4.0.0"` | Historical 4.0.0 format version. |
| <a id="property-frames"></a> `frames` | [`TextmodeV40DocumentFrame`](TextmodeV40DocumentFrame.md)[] | Nonempty sequence of complete snapshots in playback order. |
| <a id="property-metadata"></a> `metadata?` | [`TextmodeDocumentMetadata`](TextmodeDocumentMetadata.md) | Optional producer metadata. |

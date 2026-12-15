---
layout: doc
editLink: false
title: TextmodeV40DocumentLayer
description: Historical v4.0.0 layer snapshot with an optional SFNT font reference.
category: Type Aliases
api: true
kind: TypeAlias
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [document](../index.md) / TextmodeV40DocumentLayer

# Type Alias: TextmodeV40DocumentLayer

```ts
type TextmodeV40DocumentLayer = Omit<TextmodeDocumentLayer, "tileset"> & object;
```

Historical v4.0.0 layer snapshot with an optional SFNT font reference.

## Type Declaration

| Name | Type | Description |
| ------ | ------ | ------ |
| `tileset?` | `never` | Tileset references require format 4.1.0 or later. |

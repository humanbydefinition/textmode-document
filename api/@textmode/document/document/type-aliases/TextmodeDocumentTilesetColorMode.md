---
layout: doc
editLink: false
title: TextmodeDocumentTilesetColorMode
description: Color rendering mode for a bitmap tileset layer.
category: Type Aliases
api: true
kind: TypeAlias
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [document](../index.md) / TextmodeDocumentTilesetColorMode

# Type Alias: TextmodeDocumentTilesetColorMode

```ts
type TextmodeDocumentTilesetColorMode = typeof TEXTMODE_TILESET_COLOR_MODES[number];
```

Color rendering mode for a bitmap tileset layer.

- `remap`: monochrome mask remapped to each cell's foreground and background colors.
- `native`: tiles render their authored RGBA pixel colors (`useTileColors(true)` in textmode.js).

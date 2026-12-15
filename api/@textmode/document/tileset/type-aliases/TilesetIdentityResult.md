---
layout: doc
editLink: false
title: TilesetIdentityResult
description: Tileset identity on success, or a validation error on failure.
category: Type Aliases
api: true
kind: TypeAlias
lastModified: 2026-12-15
---

[@textmode/document](../../index.md) / [tileset](../index.md) / TilesetIdentityResult

# Type Alias: TilesetIdentityResult

```ts
type TilesetIdentityResult =
  | {
  ok: true;
  tileset: CanonicalTextmodeDocumentTilesetReference;
}
  | {
  error: {
     code: "INVALID_TILESET" | "LIMIT_EXCEEDED";
     message: string;
  };
  ok: false;
};
```

Tileset identity on success, or a validation error on failure.

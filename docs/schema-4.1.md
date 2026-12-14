# Visual guide to document format 4.1

See the [specification](specification-4.1.md), [JSON Schema](../schemas/4.1/schema.json),
and [specification 4.0](specification-4.0.md).

## Document structure

```mermaid
flowchart TD
    Document["textmode.document @ 4.1.0"] --> Frames["frames: nonempty, playback order"]
    Document -. optional .-> Metadata["metadata: timestamp and generator"]
    Frames --> Frame["Complete frame snapshot"]
    Frame --> Duration["durationMs: positive finite milliseconds"]
    Frame --> Layers["layers: bottom first; empty means blank"]
    Layers --> Layer["id: unique within this frame"]
    Layer --> Presentation["visible, opacity, blendMode, offsets, rotation"]
    Layer --> Grid["Independent grid and cell pixel metrics"]
    Layer --> Cells["object-rows-v1: complete dense cells"]
    Layer -. optional XOR .-> Font["SFNT font identity (sfnt-v1-sha256)"]
    Layer -. optional XOR .-> Tileset["Bitmap tileset identity (tileset-v1-sha256 + colorMode)"]
```

Each layer can reference at most one glyph source: either an SFNT `font` or a
bitmap `tileset`. When `tileset` is present, `colorMode` defaults to `"remap"`
and can be set to `"native"` for full-color RGBA tilesets.

## Historical migration to 4.1

```mermaid
flowchart TD
    V123["v1, v2, v3.0, v3.1"] --> Wrap["Single 100 ms frame + ID repair"]
    V40["v4.0"] --> Keep["Preserve frames, durations, strict IDs"]
    V41["v4.1"] --> Native["Decode font or tileset references"]
    Wrap --> Canonical["Canonical 4.1.0 document"]
    Keep --> Canonical
    Native --> Canonical
```

`4.0.0` documents migrate to `4.1.0` with `DOCUMENT_VERSION_MIGRATED` without
modifying frame counts, durations, or layer IDs.

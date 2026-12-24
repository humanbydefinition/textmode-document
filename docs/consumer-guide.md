# Consumer guide

Use this guide to decode, validate, and write `textmode.document` 4.2 files. It includes examples of still images, animations, named layers, and layers that reference external assets.

## Choose a decoder

Use `parseTextmodeDocumentJSON(text, options)` when you know the file is a
textmode document. If your app accepts several JSON formats, use `parseJSON(text)`
first. Check the parsed object's `format`, then pass textmode documents to
`decodeTextmodeDocument(value, options)`. A filename or MIME type alone cannot
identify the format.

```js
import { parseJSON, decodeTextmodeDocument } from '@textmode/document';

const parsed = parseJSON(jsonText);
if (!parsed.ok) {
	console.error(parsed.error);
} else if (
	parsed.value !== null &&
	typeof parsed.value === 'object' &&
	!Array.isArray(parsed.value) &&
	['textmode.document', 'textmode.layer'].includes(parsed.value.format)
) {
	const result = decodeTextmodeDocument(parsed.value, {
		limits: { maxCells: 16384, maxLayers: 64 },
	});
	console.log(result);
} else {
	// Route other supported formats to the app's other decoders.
}
```

`parseJSON` uses JavaScript's `JSON.parse`. If an object repeats a key, the last
value wins. Producers should use unique keys. Valid JSON is not necessarily a
valid textmode document.

## Handle results and budgets

On success, the decoder returns `{ ok: true, document, warnings }`. The normalized document always has `formatVersion: "4.2.0"` and stores every layer inside `document.frames`.

On failure, the decoder returns `{ ok: false, error }`. The error includes a `code`, a `message`, and sometimes a JSON path, such as `$.frames[0].layers[0].tileset.id`.

| Code                   | Meaning                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| `INVALID_JSON`         | The input is not valid JSON syntax.                               |
| `INVALID_DOCUMENT`     | A value or cross-field invariant is invalid.                      |
| `UNSUPPORTED_FORMAT`   | The discriminator is unsupported, or legacy decoding is disabled. |
| `UNSUPPORTED_VERSION`  | The format version is not explicitly supported.                   |
| `UNSUPPORTED_TARGET`   | The document shape is unsupported.                                |
| `UNSUPPORTED_ENCODING` | The cell encoding is unsupported.                                 |
| `LIMIT_EXCEEDED`       | A resource budget or safe numeric range is exceeded.              |

### Read older documents

Format 4.0 files keep their frames, durations, layer IDs, and font references. The decoder returns `DOCUMENT_VERSION_MIGRATED` and drops unknown properties, including `tileset` and `name`. Format 4.1 files preserve tilesets and ignore unknown layer names. Duplicate layer IDs within a frame are invalid in 4.0, 4.1, and 4.2.

Supported 2.0, 3.0, and 3.1 files become one 100 ms frame and return `DOCUMENT_VERSION_MIGRATED`. Supported `textmode.layer` 1.x files also become one 100 ms frame and return `LEGACY_DOCUMENT_MIGRATED`. Set `acceptLegacy: false` to reject `textmode.layer` files.

When a document from before 4.0 has duplicate layer IDs, the decoder assigns unused decimal IDs and returns `LAYER_ID_REASSIGNED` warnings with the original paths. See [migration to 4.2](specification-4.2.md#historical-migration) for the full rules.

### Set resource limits

Set limits to positive safe integers. Invalid settings cause the decoder to throw `TypeError`. See the [default decoder limits](specification-4.0.md#validation-budgets-and-compatibility). The `maxMetadataStringLength` limit also applies to tileset and layer names in 4.2.

Check file size before reading. Decoder limits apply after JSON parsing. The decoder runs synchronously, so use a worker if large files would block your app. Check for cancellation between reading, decoding, and importing.

## Use JSON Schema

Use the 4.2 schema to validate documents you write in 4.2. To validate an older input before decoding, use the schema that matches its format version if one is available. You can import the 4.2 schema in Node.js 24 with a JSON import attribute.

```js
import schema from '@textmode/document/schema/4.2' with { type: 'json' };
```

Bundlers may use different JSON import syntax. Tools that read files can resolve
the same package subpath. All references within the schema are local.

Compile the schema with Ajv and `ajv-formats` to check structure and timestamp formats.

```js
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import schema from '@textmode/document/schema/4.2' with { type: 'json' };

const ajv = new Ajv2020({ validateFormats: true });
addFormats(ajv, { mode: 'full' });
const validate = ajv.compile(schema);
```

Enable date-time format assertions to check timestamps. The schema checks
structure and local constraints. The decoder also checks relationships such as
row sizes and coordinates, plus Unicode and resource limits. A schema-valid file
can still fail decoding. Changing a decoder limit does not change the published
schema; for example, the schema's glyph `maxLength` remains 64.

## Read and write frames

Read `document.frames` in playback order. Each frame is a complete snapshot, and a still image uses one frame.

```js
import { parseTextmodeDocumentJSON } from '@textmode/document';

const result = parseTextmodeDocumentJSON(jsonText);
if (result.ok) {
	for (const frame of result.document.frames) {
		console.log(frame.durationMs, frame.layers.length);
	}
	const json = JSON.stringify(result.document, null, 2);
}
```

Draw only the layers in the current frame. IDs must be unique within a frame and can recur across frames. Names are display values only. Keep them independent of selection, identity, and grouping. To write a 4.2 file, serialize the normalized document or build a document with `formatVersion: "4.2.0"`.

Set a name on each snapshot that needs one. Do not copy a previous frame's name when the current snapshot has no name. The decoder preserves case, whitespace, and Unicode composition, and rejects empty, malformed, or over-limit names.

```ts
import type { TextmodeDocumentLayer } from '@textmode/document';

const layer: TextmodeDocumentLayer = {
	id: 'layer-uuid',
	name: 'Credits',
	visible: true,
	opacity: 1,
	blendMode: 'normal',
	offsetX: 0,
	offsetY: 0,
	rotationZ: 0,
	grid: { cols: 1, rows: 1, cellWidth: 8, cellHeight: 8 },
	cells: {
		encoding: 'object-rows-v1',
		rows: [
			[
				{
					x: 0,
					y: 0,
					character: ' ',
					foreground: '#00000000',
					background: '#00000000',
					transform: { invert: false, flipX: false, flipY: false, rotation: 0 },
				},
			],
		],
	},
};
```

Before import, check whether your app supports the timing, layer order, blend modes, and referenced fonts or tilesets. If your app cannot reproduce meaningful data, report the issue and ask for an explicit conversion. See the [shared consumer compatibility rules](specification-4.0.md#consumer-compatibility).

### Identify a font

Use the font entry point with decoded SFNT bytes. If your loader reads Web Open Font Format (WOFF), decode the font before calling `identifySfntFont`.

```ts
import { identifySfntFont } from '@textmode/document/font';

const result = identifySfntFont(decodedSfntBytes);
if (result.ok) layer.font = result.font;
```

Match assets by their complete `font.id` and use `font.name` for display. See the [font identity rules](specification-4.0.md#font-identity).

### Add a tileset reference

In 4.2, a layer can reference one font or one bitmap tileset. To reference a tileset, pass its native tile dimensions, character map, and packed RGBA pixel data to `identifyTileset`. Keep the tileset asset available to your app. The document stores the reference only.

This example identifies a one-pixel red tile mapped to `A`. On success, assign `result.tileset` to `layer.tileset` on a layer without a `font` field. Set a cell's `character` to `"A"` to draw the tile.

```ts
import { identifyTileset } from '@textmode/document/tileset';

const result = identifyTileset({
	tileWidth: 1,
	tileHeight: 1,
	characters: ['A'],
	tilePixels: new Uint8Array([255, 0, 0, 255]),
	colorMode: 'native',
});

if (result.ok) console.log(result.tileset);
```

With `native`, the tile keeps its red pixel even if the cell's foreground is blue. With `remap`, the default mode, the tile acts as a mask for the cell's foreground and background colors, so the opaque pixel draws in blue. When writing occupied `native` cells, use a foreground color with nonzero alpha. If both cell colors have zero alpha, the cell counts as empty.

Resolve the asset with the complete `tileset.id`. Use `tileset.name` for display. See the [tileset color and identity rules](specification-4.2.md#layer-glyph-sources-font-and-tileset).

## Complete document examples

Each example is a complete 4.2 document that you can validate and decode.

### Complete still document

One frame uses the same shape as an animation. Each layer is complete.

```json
{
	"format": "textmode.document",
	"formatVersion": "4.2.0",
	"frames": [
		{
			"durationMs": 100,
			"layers": [
				{
					"id": "base",
					"visible": true,
					"opacity": 1,
					"blendMode": "normal",
					"offsetX": 0,
					"offsetY": 0,
					"rotationZ": 0,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 8,
						"cellHeight": 16
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "A",
									"foreground": "#ff000080",
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					}
				}
			]
		}
	]
}
```

### Variable timing, changing layers, and blank intervals

This sequence changes from two layers to one, then a blank frame, then two layers in a different order. The same ID connects logical layers across frames. Fonts and grids remain local to each layer snapshot.

```json
{
	"format": "textmode.document",
	"formatVersion": "4.2.0",
	"frames": [
		{
			"durationMs": 16.666666666666668,
			"layers": [
				{
					"id": "base",
					"visible": true,
					"opacity": 1,
					"blendMode": "normal",
					"offsetX": 0,
					"offsetY": 0,
					"rotationZ": 0,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 8,
						"cellHeight": 16
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "A",
									"foreground": "#ff000080",
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					}
				},
				{
					"id": "accent",
					"visible": true,
					"opacity": 0.5,
					"blendMode": "screen",
					"offsetX": 4,
					"offsetY": 0,
					"rotationZ": -450,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 4,
						"cellHeight": 16
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "é",
									"foreground": {
										"r": 0,
										"g": 255,
										"b": 0,
										"a": 255
									},
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					},
					"font": {
						"id": "sfnt-v1-sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
						"name": "Fixture a"
					}
				}
			]
		},
		{
			"durationMs": 42.5,
			"layers": [
				{
					"id": "accent",
					"visible": true,
					"opacity": 0.5,
					"blendMode": "screen",
					"offsetX": 4,
					"offsetY": 0,
					"rotationZ": -450,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 4,
						"cellHeight": 16
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "é",
									"foreground": {
										"r": 0,
										"g": 255,
										"b": 0,
										"a": 255
									},
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					},
					"font": {
						"id": "sfnt-v1-sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
						"name": "Fixture a"
					}
				}
			]
		},
		{
			"durationMs": 5,
			"layers": []
		},
		{
			"durationMs": 120,
			"layers": [
				{
					"id": "accent",
					"visible": true,
					"opacity": 0.5,
					"blendMode": "screen",
					"offsetX": 4,
					"offsetY": 0,
					"rotationZ": -450,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 4,
						"cellHeight": 16
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "é",
									"foreground": {
										"r": 0,
										"g": 255,
										"b": 0,
										"a": 255
									},
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					},
					"font": {
						"id": "sfnt-v1-sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
						"name": "Fixture a"
					}
				},
				{
					"id": "base",
					"visible": true,
					"opacity": 1,
					"blendMode": "normal",
					"offsetX": 0,
					"offsetY": 0,
					"rotationZ": 0,
					"grid": {
						"cols": 1,
						"rows": 1,
						"cellWidth": 8,
						"cellHeight": 8
					},
					"cells": {
						"encoding": "object-rows-v1",
						"rows": [
							[
								{
									"x": 0,
									"y": 0,
									"character": "👩‍💻",
									"foreground": "#ff000080",
									"background": "#00000000",
									"transform": {
										"invert": false,
										"flipX": false,
										"flipY": false,
										"rotation": -90
									}
								}
							]
						]
					},
					"font": {
						"id": "sfnt-v1-sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
						"name": "Fixture b"
					}
				}
			]
		}
	]
}
```

### Wholly blank document

This valid document has no intrinsic pixel dimensions. The receiving application must supply them.

```json
{
	"format": "textmode.document",
	"formatVersion": "4.2.0",
	"frames": [
		{
			"durationMs": 100,
			"layers": []
		}
	]
}
```

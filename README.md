# @textmode/document

<div align="center">

<img alt="@textmode/document, portable textmode documents" src=".github/assets/readme-og.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![JSON Schema Draft 2020-12](https://img.shields.io/badge/JSON_Schema-Draft_2020--12-85EA2D?logo=json&logoColor=white)](https://json-schema.org/draft/2020-12) | [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![Ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub Sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=%23EA4AAA)](https://github.com/sponsors/humanbydefinition) |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

</div>

`@textmode/document` defines a portable JSON format for textmode artwork. Use the decoder in browsers or Node.js, and use the JSON Schema and TypeScript types to write documents.

The current format, `textmode.document@4.1.0`, stores complete frame snapshots. Each layer can reference a font or a bitmap tileset. The decoder also reads supported older document versions and legacy layer files. The npm package and the document format have independent versions.

## Install

Install the published package from npm:

```sh
npm install @textmode/document
```

The package uses ECMAScript modules (ESM). The decoder has no runtime dependencies. The separate `@textmode/document/tileset` entry point uses `@noble/hashes` to identify tilesets and `unicode-segmenter` to parse `.char` maps with the same grapheme rules across runtimes.

## Decode a document

```js
import { parseTextmodeDocumentJSON } from '@textmode/document';

const result = parseTextmodeDocumentJSON(jsonText, {
	limits: { maxCells: 65536, maxLayers: 64 },
});

if (!result.ok) {
	console.error(result.error.code, result.error.path, result.error.message);
} else {
	console.log(result.document.frames.length, result.warnings);
}
```

Successful decoding returns a normalized 4.1 document. Format 4.0 files keep their frames and durations. Supported formats before 4.0 become one 100 ms frame. After decoding, check whether your app can reproduce the document, including its fonts or tilesets.

## Documentation

- [Decode and write documents](docs/consumer-guide.md) with the consumer guide and complete examples.
- [Read the 4.1 format specification](docs/specification-4.1.md) for wire-format rules and migration behavior.
- [Explore the 4.1 visual guide](docs/schema-4.1.md) for diagrams of the document structure and migration.
- [View the 4.1 JSON Schema](schemas/4.1/schema.json) or import it from `@textmode/document/schema/4.1`.

The schema's `$id` identifies the schema. Use the file or package export to get the schema itself. Use the consumer guide for examples and the repository fixtures for tests.

## Contributing

Thank you for considering a contribution to this project.

Read the [Contributing Guide](./CONTRIBUTING.md) to get started.

## License

`@textmode/document` is dedicated to the public domain under [CC0 1.0 Universal](./LICENSE).

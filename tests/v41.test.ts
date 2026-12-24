import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	decodeTextmodeDocument,
	parseTextmodeDocumentJSON,
	TEXTMODE_DOCUMENT_FORMAT_VERSION,
	type TextmodeV41DocumentJSON,
} from '../src/index.js';
import { compileSchema } from './support/schema.js';

const validateV41 = compileSchema('4.1');
const tilesetId = `tileset-v1-sha256:${'c'.repeat(64)}` as const;
const fontId = `sfnt-v1-sha256:${'a'.repeat(64)}` as const;

function baseV41(): TextmodeV41DocumentJSON {
	const raw = JSON.parse(
		readFileSync(new URL('fixtures/v4/still.json', import.meta.url), 'utf8')
	) as TextmodeV41DocumentJSON;
	return { ...raw, formatVersion: '4.1.0' };
}

describe('v4.1 tileset references', () => {
	it('decodes remap (default and explicit) and native tileset references and strips unknown fields', () => {
		const doc = baseV41();
		Object.assign(doc.frames[0].layers[0], {
			tileset: { id: tilesetId, name: 'UrsaFont', future: 123 },
		});
		expect(validateV41(doc), JSON.stringify(validateV41.errors)).toBe(true);
		const decoded = decodeTextmodeDocument(doc);
		expect(decoded.ok).toBe(true);
		if (!decoded.ok) return;
		expect(decoded.warnings).toEqual([
			{
				code: 'DOCUMENT_VERSION_MIGRATED',
				message: 'Migrated textmode.document 4.1.0 to textmode.document 4.2.0.',
			},
		]);
		expect(decoded.document.formatVersion).toBe(TEXTMODE_DOCUMENT_FORMAT_VERSION);
		expect(decoded.document.frames[0].layers[0].tileset).toEqual({
			id: tilesetId,
			name: 'UrsaFont',
			colorMode: 'remap',
		});

		const nativeDoc = baseV41();
		nativeDoc.frames[0].layers[0].tileset = { id: tilesetId, colorMode: 'native' };
		expect(validateV41(nativeDoc), JSON.stringify(validateV41.errors)).toBe(true);
		const nativeDecoded = parseTextmodeDocumentJSON(JSON.stringify(nativeDoc));
		expect(nativeDecoded.ok).toBe(true);
		if (nativeDecoded.ok) {
			expect(nativeDecoded.document.frames[0].layers[0].tileset).toEqual({
				id: tilesetId,
				colorMode: 'native',
			});
		}
	});

	it('rejects a layer containing both font and tileset', () => {
		const doc = baseV41();
		doc.frames[0].layers[0].font = { id: fontId };
		doc.frames[0].layers[0].tileset = { id: tilesetId };
		expect(validateV41(doc)).toBe(false);
		expect(decodeTextmodeDocument(doc)).toMatchObject({
			ok: false,
			error: { code: 'INVALID_DOCUMENT', path: '$.frames[0].layers[0].tileset' },
		});
	});

	it.each([
		null,
		{},
		{ id: 'short' },
		{ id: fontId },
		{ id: tilesetId.toUpperCase() },
		{ id: tilesetId, name: null },
		{ id: tilesetId, name: '' },
		{ id: tilesetId, name: 'x'.repeat(4097) },
		{ id: tilesetId, colorMode: null },
		{ id: tilesetId, colorMode: 'tint' },
	])('rejects invalid tileset reference %j', (tileset) => {
		const doc = baseV41();
		Object.assign(doc.frames[0].layers[0], { tileset });
		expect(validateV41(doc)).toBe(false);
		expect(decodeTextmodeDocument(doc).ok).toBe(false);
	});

	it('rejects unpaired surrogates in font.name and tileset.name', () => {
		const badFont = baseV41();
		badFont.frames[0].layers[0].font = { id: fontId, name: 'Bad\ud800Font' };
		expect(decodeTextmodeDocument(badFont)).toMatchObject({
			ok: false,
			error: { code: 'INVALID_DOCUMENT', path: '$.frames[0].layers[0].font.name' },
		});

		const badTileset = baseV41();
		badTileset.frames[0].layers[0].tileset = { id: tilesetId, name: 'Bad\udc00Tileset' };
		expect(decodeTextmodeDocument(badTileset)).toMatchObject({
			ok: false,
			error: { code: 'INVALID_DOCUMENT', path: '$.frames[0].layers[0].tileset.name' },
		});
	});

	it('migrates v4.0.0 documents without copying unknown tileset extension properties', () => {
		const v40 = JSON.parse(readFileSync(new URL('fixtures/v4/still.json', import.meta.url), 'utf8')) as Record<
			string,
			unknown
		>;
		const frames = v40.frames as { layers: Record<string, unknown>[] }[];
		frames[0].layers[0].tileset = { id: tilesetId };
		const decoded = decodeTextmodeDocument(v40);
		expect(decoded.ok).toBe(true);
		if (!decoded.ok) return;
		expect(decoded.warnings).toEqual([
			{
				code: 'DOCUMENT_VERSION_MIGRATED',
				message: 'Migrated textmode.document 4.0.0 to textmode.document 4.2.0.',
			},
		]);
		expect(decoded.document.formatVersion).toBe(TEXTMODE_DOCUMENT_FORMAT_VERSION);
		expect(decoded.document.frames[0].layers[0]).not.toHaveProperty('tileset');
	});
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	decodeTextmodeDocument,
	isValidTextmodeDisplayName,
	TEXTMODE_DOCUMENT_FORMAT_VERSION,
	type TextmodeDocumentJSON,
} from '../src/index.js';
import { compileSchema } from './support/schema.js';

const validateV41 = compileSchema('4.1');
const validateV42 = compileSchema('4.2');

function baseV42(): TextmodeDocumentJSON {
	const raw = JSON.parse(
		readFileSync(new URL('fixtures/v4/still.json', import.meta.url), 'utf8')
	) as TextmodeDocumentJSON;
	return { ...raw, formatVersion: TEXTMODE_DOCUMENT_FORMAT_VERSION };
}

describe('v4.2 layer names', () => {
	it('preserves names per snapshot without changing IDs or inheriting absent names', () => {
		const document = baseV42();
		document.frames[0].layers[0].name = '  e\u0301  ';
		document.frames.push({
			durationMs: 42.5,
			layers: [{ ...structuredClone(document.frames[0].layers[0]), name: 'Credits' }],
		});
		document.frames.push({
			durationMs: 100,
			layers: [{ ...structuredClone(document.frames[0].layers[0]), name: undefined }],
		});

		expect(validateV42(document), JSON.stringify(validateV42.errors)).toBe(true);
		const result = decodeTextmodeDocument(document);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.document.frames.map((frame) => frame.layers[0]?.id)).toEqual(['base', 'base', 'base']);
		expect(result.document.frames.map((frame) => frame.layers[0]?.name)).toEqual([
			'  e\u0301  ',
			'Credits',
			undefined,
		]);
	});

	it.each([null, '', 4, 'x'.repeat(4097), '\ud800', '\udc00'])(
		'rejects invalid layer name %j with a field path',
		(name) => {
			const document = baseV42();
			Object.assign(document.frames[0].layers[0], { name });
			const result = decodeTextmodeDocument(document);
			expect(result).toMatchObject({
				ok: false,
				error: {
					code: typeof name === 'string' && name.length > 4096 ? 'LIMIT_EXCEEDED' : 'INVALID_DOCUMENT',
					path: '$.frames[0].layers[0].name',
				},
			});
		}
	);

	it('checks names in UTF-16 code units while the JSON Schema counts code points', () => {
		const document = baseV42();
		document.frames[0].layers[0].name = '😀'.repeat(2048);
		expect(validateV42(document), JSON.stringify(validateV42.errors)).toBe(true);
		expect(decodeTextmodeDocument(document).ok).toBe(true);

		document.frames[0].layers[0].name = '😀'.repeat(2049);
		expect(validateV42(document), JSON.stringify(validateV42.errors)).toBe(true);
		expect(decodeTextmodeDocument(document)).toMatchObject({
			ok: false,
			error: { code: 'LIMIT_EXCEEDED', path: '$.frames[0].layers[0].name' },
		});

		document.frames[0].layers[0].name = 'x'.repeat(4096);
		expect(decodeTextmodeDocument(document).ok).toBe(true);
	});

	it('ignores unknown names in 4.0 and 4.1 historical inputs', () => {
		const v41 = baseV42();
		v41.formatVersion = '4.1.0' as TextmodeDocumentJSON['formatVersion'];
		Object.assign(v41.frames[0].layers[0], { name: null });
		expect(validateV41(v41)).toBe(true);
		const migratedV41 = decodeTextmodeDocument(v41);
		expect(migratedV41).toMatchObject({
			ok: true,
			warnings: [{ code: 'DOCUMENT_VERSION_MIGRATED' }],
			document: { formatVersion: '4.2.0', frames: [{ layers: [{ id: 'base' }] }] },
		});
		if (migratedV41.ok) expect(migratedV41.document.frames[0].layers[0]).not.toHaveProperty('name');

		const v40 = baseV42();
		v40.formatVersion = '4.0.0' as TextmodeDocumentJSON['formatVersion'];
		Object.assign(v40.frames[0].layers[0], { name: 'Legacy extension', tileset: { id: 'future' } });
		const migratedV40 = decodeTextmodeDocument(v40);
		expect(migratedV40.ok).toBe(true);
		if (migratedV40.ok) {
			expect(migratedV40.document.frames[0].layers[0]).not.toHaveProperty('name');
			expect(migratedV40.document.frames[0].layers[0]).not.toHaveProperty('tileset');
		}
	});

	it('exports the shared producer validator', () => {
		expect(isValidTextmodeDisplayName('  😀  ')).toBe(true);
		expect(isValidTextmodeDisplayName('')).toBe(false);
		expect(isValidTextmodeDisplayName('x'.repeat(4097))).toBe(false);
		expect(isValidTextmodeDisplayName('\ud800')).toBe(false);
		expect(isValidTextmodeDisplayName(null)).toBe(false);
	});
});

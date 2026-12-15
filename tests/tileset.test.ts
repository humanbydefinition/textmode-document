import { createHash, webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
	autoAssignTilesetCharacters,
	identifyTileset,
	MAX_TILESET_TILE_COUNT,
	MAX_TILESET_TILE_DIMENSION,
	parseTilesetCharMap,
} from '../src/tileset.js';

describe('tileset identity', () => {
	it('computes the exact canonical tileset-v1-sha256 stream with transparent normalization and UTF-8 sorting', async () => {
		// U+1F600 (UTF-8: F0 9F 98 80) sorts AFTER U+E000 (UTF-8: EE 80 80),
		// opposite of UTF-16 code-unit order where 0xD83D < 0xE000.
		const tileA = new Uint8Array([255, 0, 128, 0, 10, 20, 30, 255]); // 2x1: dirty transparent + opaque
		const tileB = new Uint8Array([1, 2, 3, 128, 0, 0, 0, 0]); // 2x1: semi-transparent + clean transparent
		const pixelsAB = new Uint8Array([...tileA, ...tileB]);
		const pixelsBA = new Uint8Array([...tileB, ...tileA]);

		const first = identifyTileset({
			tileWidth: 2,
			tileHeight: 1,
			characters: ['😀', '\uE000'],
			tilePixels: pixelsAB,
			name: 'Emoji & PUA',
		});
		const reordered = identifyTileset({
			tileWidth: 2,
			tileHeight: 1,
			characters: ['\uE000', '😀'],
			tilePixels: pixelsBA,
			name: 'Emoji & PUA',
		});
		expect(first).toEqual(reordered);
		expect(first.ok).toBe(true);
		if (!first.ok) return;

		// Independent canonical stream check: \uE000 comes first, then 😀.
		const puaUtf8 = Buffer.from('\uE000', 'utf8');
		const emojiUtf8 = Buffer.from('😀', 'utf8');
		const u32 = (n: number) => {
			const b = Buffer.alloc(4);
			b.writeUInt32BE(n, 0);
			return b;
		};
		const stream = Buffer.concat([
			Buffer.from('textmode.tileset.v1\0'),
			u32(2),
			u32(1),
			u32(2),
			u32(puaUtf8.length),
			puaUtf8,
			Buffer.from([1, 2, 3, 128, 0, 0, 0, 0]),
			u32(emojiUtf8.length),
			emojiUtf8,
			Buffer.from([0, 0, 0, 0, 10, 20, 30, 255]), // dirty transparent zeroed
		]);
		const expectedHex = createHash('sha256').update(stream).digest('hex');
		const subtleHex = Buffer.from(await webcrypto.subtle.digest('SHA-256', stream)).toString('hex');
		expect(expectedHex).toBe(subtleHex);
		expect(first.tileset).toEqual({
			id: `tileset-v1-sha256:${expectedHex}`,
			name: 'Emoji & PUA',
			colorMode: 'remap',
		});
	});

	it('produces identical IDs regardless of colorMode or dirty RGB under alpha=0', () => {
		const clean = identifyTileset({
			tileWidth: 1,
			tileHeight: 1,
			characters: ['A'],
			tilePixels: new Uint8Array([0, 0, 0, 0]),
			colorMode: 'remap',
		});
		const dirty = identifyTileset({
			tileWidth: 1,
			tileHeight: 1,
			characters: ['A'],
			tilePixels: new Uint8Array([123, 45, 67, 0]),
			colorMode: 'native',
		});
		expect(clean.ok && dirty.ok).toBe(true);
		if (clean.ok && dirty.ok) {
			expect(clean.tileset.id).toBe(dirty.tileset.id);
			expect(clean.tileset.colorMode).toBe('remap');
			expect(dirty.tileset.colorMode).toBe('native');
		}
	});

	it('changes ID when tile pixels or character mapping change', () => {
		const base = identifyTileset({
			tileWidth: 1,
			tileHeight: 1,
			characters: ['A'],
			tilePixels: new Uint8Array([255, 255, 255, 255]),
		});
		const diffChar = identifyTileset({
			tileWidth: 1,
			tileHeight: 1,
			characters: ['B'],
			tilePixels: new Uint8Array([255, 255, 255, 255]),
		});
		const diffPixel = identifyTileset({
			tileWidth: 1,
			tileHeight: 1,
			characters: ['A'],
			tilePixels: new Uint8Array([254, 255, 255, 255]),
		});
		expect(base.ok && diffChar.ok && diffPixel.ok).toBe(true);
		if (base.ok && diffChar.ok && diffPixel.ok) {
			expect(base.tileset.id).not.toBe(diffChar.tileset.id);
			expect(base.tileset.id).not.toBe(diffPixel.tileset.id);
		}
	});

	it('rejects invalid dimensions, pixel lengths, duplicates, surrogates, and limits', () => {
		expect(
			identifyTileset({ tileWidth: 0, tileHeight: 8, characters: ['A'], tilePixels: new Uint8Array() })
		).toMatchObject({ ok: false, error: { code: 'INVALID_TILESET' } });
		expect(
			identifyTileset({
				tileWidth: MAX_TILESET_TILE_DIMENSION + 1,
				tileHeight: 1,
				characters: ['A'],
				tilePixels: new Uint8Array((MAX_TILESET_TILE_DIMENSION + 1) * 4),
			})
		).toMatchObject({ ok: false, error: { code: 'LIMIT_EXCEEDED' } });
		expect(
			identifyTileset({
				tileWidth: 1,
				tileHeight: 1,
				characters: ['A', 'A'],
				tilePixels: new Uint8Array(8),
			})
		).toMatchObject({ ok: false, error: { code: 'INVALID_TILESET' } });
		expect(
			identifyTileset({
				tileWidth: 1,
				tileHeight: 1,
				characters: ['\ud800'],
				tilePixels: new Uint8Array(4),
			})
		).toMatchObject({ ok: false, error: { code: 'INVALID_TILESET' } });
		expect(
			identifyTileset({
				tileWidth: 1,
				tileHeight: 1,
				characters: ['A'],
				tilePixels: new Uint8Array(3),
			})
		).toMatchObject({ ok: false, error: { code: 'INVALID_TILESET' } });
		expect(
			identifyTileset({
				tileWidth: 1,
				tileHeight: 1,
				characters: ['A'],
				tilePixels: new Uint8Array(4),
				name: '\ud800',
			})
		).toMatchObject({ ok: false, error: { code: 'INVALID_TILESET' } });
	});
});

describe('autoAssignTilesetCharacters', () => {
	it('maps printable ASCII 32..126 then skips DEL/C1 controls (0x7F..0x9F) and surrogates (0xD800..0xDFFF)', () => {
		const chars256 = autoAssignTilesetCharacters(256);
		expect(chars256).toHaveLength(256);
		expect(chars256[0]).toBe(' ');
		expect(chars256[94]).toBe('~');
		expect(chars256[95]).toBe('\u00a0');
		expect(chars256[255]).toBe(String.fromCodePoint(0x0140));
		for (const ch of chars256) {
			const cp = ch.codePointAt(0)!;
			expect(cp >= 0x20 && !(cp >= 0x7f && cp <= 0x9f)).toBe(true);
		}
		const max = autoAssignTilesetCharacters(MAX_TILESET_TILE_COUNT);
		expect(max[55230]).toBe('\uD7FF');
		expect(max[55231]).toBe('\uE000');
		expect(() => autoAssignTilesetCharacters(0)).toThrow(RangeError);
		expect(() => autoAssignTilesetCharacters(MAX_TILESET_TILE_COUNT + 1)).toThrow(RangeError);
	});
});

describe('parseTilesetCharMap', () => {
	it('strips optional BOM, supports CRLF/LF/CR, preserves spaces, and handles partial final rows', () => {
		expect(parseTilesetCharMap('\uFEFF A\r\nB\n', { columns: 2, count: 3 })).toEqual([' ', 'A', 'B']);
		expect(parseTilesetCharMap('👨‍👩‍👧‍👦★', { columns: 2, count: 2 })).toEqual(['👨‍👩‍👧‍👦', '★']);
	});

	it('rejects mismatched rows, mismatched widths, and duplicate characters', () => {
		expect(() => parseTilesetCharMap('AB\nCD\n\n', { columns: 2, count: 4 })).toThrow(/row/i);
		expect(() => parseTilesetCharMap('ABC\nD', { columns: 2, count: 4 })).toThrow(/cell/i);
		expect(() => parseTilesetCharMap('AA', { columns: 2, count: 2 })).toThrow(/duplicate/i);
	});
});

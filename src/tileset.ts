/**
 * Portable tileset identification and `.char` mapping helpers, separate from document decoding.
 *
 * @packageDocumentation
 */
import { sha256 } from '@noble/hashes/sha2.js';
import type { CanonicalTextmodeDocumentTilesetReference } from './types/canonical.js';
import type { TextmodeDocumentTilesetColorMode } from './types/wire.js';

/** Maximum tile width or height in pixels accepted by `identifyTileset`. */
export const MAX_TILESET_TILE_DIMENSION = 1_024;
/** Maximum number of addressable tiles accepted by `identifyTileset` and `autoAssignTilesetCharacters`. */
export const MAX_TILESET_TILE_COUNT = 65_534;
/** Maximum uncompressed RGBA pixel byte budget accepted by `identifyTileset` (64 MiB). */
export const MAX_TILESET_PIXEL_BYTES = 64 * 1024 * 1024;
/** Maximum Unicode scalar values per tile character key. */
export const MAX_TILESET_CHARACTER_SCALARS = 64;

/** Input describing extracted native tileset pixels and character mappings. */
export interface TilesetIdentityInput {
	/** Native tile width in pixels (1..1024). */
	tileWidth: number;
	/** Native tile height in pixels (1..1024). */
	tileHeight: number;
	/** Unique, nonempty, well-formed Unicode character strings for tiles `0..count-1`. */
	characters: readonly string[];
	/**
	 * Tightly packed unpremultiplied RGBA8 pixels for all tiles in index order `0..count-1`.
	 * Expected byte length is `characters.length * tileWidth * tileHeight * 4`.
	 */
	tilePixels: Uint8Array;
	/** Optional display name (1..4096 UTF-16 code units, well-formed Unicode). */
	name?: string;
	/** Optional color rendering mode (`remap` by default). */
	colorMode?: TextmodeDocumentTilesetColorMode;
}

/** Tileset identity on success, or a validation error on failure. */
export type TilesetIdentityResult =
	| { ok: true; tileset: CanonicalTextmodeDocumentTilesetReference }
	| { ok: false; error: { code: 'INVALID_TILESET' | 'LIMIT_EXCEEDED'; message: string } };

/** Layout parameters required to validate a `.char` map string. */
export interface ParseTilesetCharMapOptions {
	/** Number of tile columns per sheet row. */
	columns: number;
	/** Total number of mapped tiles in the sheet. */
	count: number;
}

interface GraphemeSegmenter {
	segment(input: string): Iterable<{ segment: string }>;
}

interface IntlWithSegmenter {
	Segmenter?: new (locales?: string | string[], options?: { granularity: 'grapheme' }) => GraphemeSegmenter;
}

/**
 * Identify a canonical bitmap tileset from its native extracted tile RGBA pixels and character map.
 *
 * The identity hashes the domain separator `textmode.tileset.v1\0`, native tile dimensions,
 * tile count, and `(character, normalizedRGBA)` entries sorted strictly by unsigned UTF-8 bytes.
 * Transparent pixels (`a === 0`) are normalized to `(0, 0, 0, 0)`. Equivalent sheets stored in
 * different image formats, margins, spacing, or tile orders produce the same ID.
 *
 * @param input - Native tile dimensions, unique character list, packed RGBA pixels, and optional metadata.
 * @returns The canonical tileset reference, or a typed validation error.
 *
 * @example
 * ```ts
 * import { identifyTileset } from '@textmode/document/tileset';
 * const result = identifyTileset({
 *   tileWidth: 1,
 *   tileHeight: 1,
 *   characters: ['A'],
 *   tilePixels: new Uint8Array([255, 255, 255, 255]),
 * });
 * if (result.ok) console.log(result.tileset.id);
 * ```
 */
export function identifyTileset(input: TilesetIdentityInput): TilesetIdentityResult {
	const failure = (code: 'INVALID_TILESET' | 'LIMIT_EXCEEDED', message: string): TilesetIdentityResult => ({
		ok: false,
		error: { code, message },
	});

	if (typeof input !== 'object' || input === null) {
		return failure('INVALID_TILESET', 'Tileset input must be an object.');
	}
	const { tileWidth, tileHeight, characters, tilePixels, name, colorMode = 'remap' } = input;
	if (!Number.isSafeInteger(tileWidth) || tileWidth <= 0 || !Number.isSafeInteger(tileHeight) || tileHeight <= 0) {
		return failure('INVALID_TILESET', 'Tile dimensions must be positive safe integers.');
	}
	if (tileWidth > MAX_TILESET_TILE_DIMENSION || tileHeight > MAX_TILESET_TILE_DIMENSION) {
		return failure('LIMIT_EXCEEDED', `Tile dimensions must be at most ${MAX_TILESET_TILE_DIMENSION} px.`);
	}
	if (!Array.isArray(characters) || characters.length === 0) {
		return failure('INVALID_TILESET', 'Tileset must contain at least one character entry.');
	}
	if (characters.length > MAX_TILESET_TILE_COUNT) {
		return failure('LIMIT_EXCEEDED', `Tileset tile count must be at most ${MAX_TILESET_TILE_COUNT}.`);
	}
	if (!(tilePixels instanceof Uint8Array)) {
		return failure('INVALID_TILESET', 'tilePixels must be a Uint8Array.');
	}
	if (colorMode !== 'remap' && colorMode !== 'native') {
		return failure('INVALID_TILESET', 'Tileset colorMode must be "remap" or "native".');
	}
	if (name !== undefined) {
		if (typeof name !== 'string' || name.length === 0) {
			return failure('INVALID_TILESET', 'Tileset display name must be a non-empty string.');
		}
		if (name.length > 4_096) {
			return failure('LIMIT_EXCEEDED', 'Tileset display name exceeds 4096 UTF-16 code units.');
		}
		if (!wellFormed(name)) {
			return failure('INVALID_TILESET', 'Tileset display name must not contain unpaired surrogates.');
		}
	}

	const tileBytes = tileWidth * tileHeight * 4;
	const expectedBytes = characters.length * tileBytes;
	if (expectedBytes > MAX_TILESET_PIXEL_BYTES) {
		return failure('LIMIT_EXCEEDED', 'Tileset pixel data exceeds 64 MiB.');
	}
	if (tilePixels.byteLength !== expectedBytes) {
		return failure(
			'INVALID_TILESET',
			`Expected ${expectedBytes} RGBA bytes for ${characters.length} tile(s), received ${tilePixels.byteLength}.`
		);
	}

	const seen = new Set<string>();
	const entries: { utf8: Uint8Array; index: number }[] = [];
	for (let index = 0; index < characters.length; index++) {
		const character = characters[index];
		if (typeof character !== 'string' || character.length === 0) {
			return failure('INVALID_TILESET', `Tileset character at index ${index} must be a non-empty string.`);
		}
		if (!wellFormed(character)) {
			return failure('INVALID_TILESET', `Tileset character at index ${index} contains an unpaired surrogate.`);
		}
		if (Array.from(character).length > MAX_TILESET_CHARACTER_SCALARS) {
			return failure(
				'LIMIT_EXCEEDED',
				`Tileset character at index ${index} exceeds ${MAX_TILESET_CHARACTER_SCALARS} scalar values.`
			);
		}
		if (seen.has(character)) {
			return failure('INVALID_TILESET', `Duplicate character in tileset map at index ${index}.`);
		}
		seen.add(character);
		entries.push({ utf8: encodeUtf8(character), index });
	}

	entries.sort((left, right) => compareBytes(left.utf8, right.utf8));

	const hash = sha256.create();
	hash.update(Uint8Array.from('textmode.tileset.v1\0', (c) => c.charCodeAt(0)));
	const header = new Uint8Array(12);
	const headerView = new DataView(header.buffer);
	headerView.setUint32(0, tileWidth);
	headerView.setUint32(4, tileHeight);
	headerView.setUint32(8, entries.length);
	hash.update(header);

	const lenBuf = new Uint8Array(4);
	const lenView = new DataView(lenBuf.buffer);
	const tileBuf = new Uint8Array(tileBytes);

	for (const entry of entries) {
		lenView.setUint32(0, entry.utf8.byteLength);
		hash.update(lenBuf);
		hash.update(entry.utf8);

		const start = entry.index * tileBytes;
		for (let offset = 0; offset < tileBytes; offset += 4) {
			const a = tilePixels[start + offset + 3];
			if (a === 0) {
				tileBuf[offset] = 0;
				tileBuf[offset + 1] = 0;
				tileBuf[offset + 2] = 0;
				tileBuf[offset + 3] = 0;
			} else {
				tileBuf[offset] = tilePixels[start + offset];
				tileBuf[offset + 1] = tilePixels[start + offset + 1];
				tileBuf[offset + 2] = tilePixels[start + offset + 2];
				tileBuf[offset + 3] = a;
			}
		}
		hash.update(tileBuf);
	}

	const digest = Array.from(hash.digest(), (n) => n.toString(16).padStart(2, '0')).join('');
	return {
		ok: true,
		tileset: {
			id: `tileset-v1-sha256:${digest}`,
			...(name === undefined ? {} : { name }),
			colorMode,
		},
	};
}

/**
 * Generate the deterministic auto-assigned character list for a tileset without a `.char` map.
 *
 * Maps indices `0..94` to printable ASCII `U+0020..U+007E`, skips DEL and C1 controls (`0x7F..0x9F`),
 * maps `95..55230` to `U+00A0..U+D7FF`, skips UTF-16 surrogates (`0xD800..0xDFFF`), and continues
 * from `U+E000`.
 *
 * @param count - Number of tiles (`1..65534`).
 * @returns Array of unique single-scalar Unicode character strings in tile index order.
 * @throws {RangeError} If `count` is not a safe integer in `1..65534`.
 *
 * @example
 * ```ts
 * import { autoAssignTilesetCharacters } from '@textmode/document/tileset';
 * const chars = autoAssignTilesetCharacters(3); // [' ', '!', '"']
 * ```
 */
export function autoAssignTilesetCharacters(count: number): string[] {
	if (!Number.isSafeInteger(count) || count <= 0 || count > MAX_TILESET_TILE_COUNT) {
		throw new RangeError(`Tileset tile count must be an integer from 1 through ${MAX_TILESET_TILE_COUNT}.`);
	}
	const result: string[] = [];
	for (let index = 0; index < count; index++) {
		let codePoint = 32 + index;
		if (codePoint >= 0x7f) codePoint += 33; // skip 0x7F..0x9F
		if (codePoint >= 0xd800) codePoint += 0x800; // skip 0xD800..0xDFFF
		result.push(String.fromCodePoint(codePoint));
	}
	return result;
}

/**
 * Parse and validate a `.char` file string against tileset column and tile count geometry.
 *
 * Strips an optional leading UTF-8 BOM, splits on CRLF/LF/CR, drops at most one trailing empty line,
 * preserves spaces literally, segments lines into grapheme clusters, and checks row counts and uniqueness.
 *
 * @param text - UTF-8 `.char` file text.
 * @param options - Expected columns per row and total tile count.
 * @returns Unique character strings in row-major tile order.
 * @throws {Error} If the map geometry, Unicode validity, or character uniqueness fails.
 *
 * @example
 * ```ts
 * import { parseTilesetCharMap } from '@textmode/document/tileset';
 * const chars = parseTilesetCharMap('AB\nCD\n', { columns: 2, count: 4 });
 * ```
 */
export function parseTilesetCharMap(text: string, options: ParseTilesetCharMapOptions): string[] {
	if (typeof text !== 'string') throw new TypeError('Tileset map must be a string.');
	const { columns, count } = options;
	if (!Number.isSafeInteger(columns) || columns <= 0) {
		throw new RangeError('Tileset columns must be a positive safe integer.');
	}
	if (!Number.isSafeInteger(count) || count <= 0 || count > MAX_TILESET_TILE_COUNT) {
		throw new RangeError(`Tileset count must be an integer from 1 through ${MAX_TILESET_TILE_COUNT}.`);
	}

	const normalized = text.startsWith('\uFEFF') ? text.slice(1) : text;
	const rows = normalized.split(/\r\n|\n|\r/);
	if (rows.length > 0 && rows[rows.length - 1] === '') rows.pop();

	const expectedRows = Math.ceil(count / columns);
	if (rows.length !== expectedRows) {
		throw new Error(`Tileset map must contain exactly ${expectedRows} row(s) for ${count} mapped tile(s).`);
	}

	const SegmenterCtor = typeof Intl !== 'undefined' ? (Intl as unknown as IntlWithSegmenter).Segmenter : undefined;
	const segmenter =
		typeof SegmenterCtor === 'function' ? new SegmenterCtor(undefined, { granularity: 'grapheme' }) : null;

	const characters: string[] = [];
	const seen = new Map<string, number>();
	let remaining = count;

	for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
		const rowText = rows[rowIndex];
		const rowChars = segmenter
			? Array.from(segmenter.segment(rowText), (part) => part.segment)
			: Array.from(rowText);
		const expectedCells = Math.min(columns, remaining);
		if (rowChars.length !== expectedCells) {
			throw new Error(`Tileset map row ${rowIndex + 1} must contain exactly ${expectedCells} character cell(s).`);
		}
		for (const char of rowChars) {
			if (!wellFormed(char)) {
				throw new Error(`Tileset map row ${rowIndex + 1} contains an unpaired surrogate.`);
			}
			if (Array.from(char).length > MAX_TILESET_CHARACTER_SCALARS) {
				throw new Error(
					`Tileset map character exceeds ${MAX_TILESET_CHARACTER_SCALARS} Unicode scalar values.`
				);
			}
			const existing = seen.get(char);
			if (existing !== undefined) {
				throw new Error(
					`Tileset map contains duplicate character "${char}" at tile ${existing + 1} and tile ${characters.length + 1}.`
				);
			}
			seen.set(char, characters.length);
			characters.push(char);
		}
		remaining -= expectedCells;
	}

	return characters;
}

function encodeUtf8(text: string): Uint8Array {
	const bytes: number[] = [];
	for (let i = 0; i < text.length; i++) {
		const cp = text.codePointAt(i)!;
		if (cp > 0xffff) i++;
		if (cp <= 0x7f) {
			bytes.push(cp);
		} else if (cp <= 0x7ff) {
			bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
		} else if (cp <= 0xffff) {
			bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
		} else {
			bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
		}
	}
	return Uint8Array.from(bytes);
}

function compareBytes(left: Uint8Array, right: Uint8Array): number {
	const limit = Math.min(left.byteLength, right.byteLength);
	for (let i = 0; i < limit; i++) {
		const diff = left[i] - right[i];
		if (diff !== 0) return diff;
	}
	return left.byteLength - right.byteLength;
}

function wellFormed(text: string): boolean {
	for (let i = 0; i < text.length; i++) {
		const n = text.charCodeAt(i);
		if (n >= 0xd800 && n <= 0xdbff) {
			const low = text.charCodeAt(++i);
			if (!(low >= 0xdc00 && low <= 0xdfff)) return false;
		} else if (n >= 0xdc00 && n <= 0xdfff) return false;
	}
	return true;
}

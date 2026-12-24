import type { TextmodeDocumentFormat, TextmodeDocumentLayer, TextmodeDocumentMetadata } from './wire.js';

/**
 * Historical v4.0.0 layer snapshot with an optional SFNT font reference.
 *
 * @category Historical formats
 */
export type TextmodeV40DocumentLayer = Omit<TextmodeDocumentLayer, 'tileset' | 'name'> & {
	/** Tileset references require format 4.1.0 or later. */
	tileset?: never;
	/** Layer names require format 4.2.0 or later. */
	name?: never;
};

/**
 * Historical v4.1.0 layer snapshot with an optional SFNT font or tileset reference.
 *
 * @category Historical formats
 */
export type TextmodeV41DocumentLayer = Omit<TextmodeDocumentLayer, 'name'> & {
	/** Layer names require format 4.2.0 or later. */
	name?: never;
};

/**
 * Historical v4.1.0 frame snapshot.
 *
 * @category Historical formats
 */
export interface TextmodeV41DocumentFrame {
	/** Positive finite milliseconds, including fractional milliseconds. */
	durationMs: number;
	/** Complete v4.1.0 layer snapshots, bottom first. */
	layers: TextmodeV41DocumentLayer[];
}

/**
 * Historical textmode.document 4.1.0 payload accepted for migration to 4.2.0.
 *
 * @category Historical formats
 */
export interface TextmodeV41DocumentJSON {
	/** Document format discriminator. */
	format: TextmodeDocumentFormat;
	/** Historical 4.1.0 format version. */
	formatVersion: '4.1.0';
	/** Optional producer metadata. */
	metadata?: TextmodeDocumentMetadata;
	/** Nonempty sequence of complete snapshots in playback order. */
	frames: TextmodeV41DocumentFrame[];
}

/**
 * Historical v4.0.0 frame snapshot.
 *
 * @category Historical formats
 */
export interface TextmodeV40DocumentFrame {
	/** Positive finite milliseconds, including fractional milliseconds. */
	durationMs: number;
	/** Complete v4.0.0 layer snapshots, bottom first. */
	layers: TextmodeV40DocumentLayer[];
}

/**
 * Historical textmode.document 4.0.0 payload accepted for migration to 4.2.0.
 *
 * @category Historical formats
 */
export interface TextmodeV40DocumentJSON {
	/** Document format discriminator. */
	format: TextmodeDocumentFormat;
	/** Historical 4.0.0 format version. */
	formatVersion: '4.0.0';
	/** Optional producer metadata. */
	metadata?: TextmodeDocumentMetadata;
	/** Nonempty sequence of complete snapshots in playback order. */
	frames: TextmodeV40DocumentFrame[];
}

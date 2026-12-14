import type { TextmodeDocumentFormat, TextmodeDocumentLayer, TextmodeDocumentMetadata } from './wire.js';

/**
 * Historical v4.0.0 layer snapshot (SFNT fonts only, no tileset field).
 *
 * @category Historical formats
 */
export type TextmodeV40DocumentLayer = Omit<TextmodeDocumentLayer, 'tileset'>;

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
 * Historical textmode.document 4.0.0 payload accepted for migration to 4.1.0.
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

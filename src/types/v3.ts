import type { TextmodeDocumentFormat, TextmodeDocumentMetadata } from './wire.js';
import type { TextmodeV40DocumentLayer } from './v4.js';

/**
 * Historical v3.0 layer without glyph source references.
 *
 * @category Historical formats
 */
export type TextmodeV3DocumentLayer = Omit<TextmodeV40DocumentLayer, 'font'>;

/**
 * Historical v3.0 wire document; decoding returns canonical v4 frames.
 *
 * @category Historical formats
 */
export interface TextmodeV3DocumentJSON {
	/** Format discriminator. */
	format: TextmodeDocumentFormat;
	/** Historical wire format version. */
	formatVersion: '3.0.0';
	/** Optional producer metadata. */
	metadata?: TextmodeDocumentMetadata;
	/** Layer snapshots in bottom-first order. */
	layers: TextmodeV3DocumentLayer[];
}

/**
 * Historical v3.1 wire document with optional font references.
 *
 * @category Historical formats
 */
export interface TextmodeV31DocumentJSON extends Omit<TextmodeV3DocumentJSON, 'formatVersion' | 'layers'> {
	/** Historical wire format version. */
	formatVersion: '3.1.0';
	/** Layer snapshots in bottom-first order. */
	layers: TextmodeV40DocumentLayer[];
}

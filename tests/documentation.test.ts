import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeTextmodeDocument, parseTextmodeDocumentJSON, TEXTMODE_DOCUMENT_FORMAT_VERSION } from '../src/index.js';
import { compileSchema } from './support/schema.js';

const guide = readFileSync(new URL('../docs/consumer-guide.md', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
	version: string;
};
const [major, minor] = packageJson.version.split('.');
const currentSpec = readFileSync(new URL(`../docs/specification-${major}.${minor}.md`, import.meta.url), 'utf8');
const currentSchema = JSON.parse(
	readFileSync(new URL(`../schemas/${major}.${minor}/schema.json`, import.meta.url), 'utf8')
) as { properties: { formatVersion: { const: string; description: string } } };
const validate = compileSchema('4.2');
const examples = [...guide.matchAll(/```json\n([\s\S]*?)\n```/g)].map((match) => match[1]);

describe('release version alignment', () => {
	it('keeps the package, decoder, current schema, and specification in sync', () => {
		expect(TEXTMODE_DOCUMENT_FORMAT_VERSION).toBe(packageJson.version);
		expect(currentSchema.properties.formatVersion.const).toBe(packageJson.version);
		expect(currentSchema.properties.formatVersion.description).toContain('matches the npm package version');
		expect(currentSpec).toContain(`Both versions are \`${packageJson.version}\` for this release.`);
	});
});

describe('complete consumer-guide documents', () => {
	it('contains complete still, variable-layer animation, and blank examples', () => {
		expect(examples).toHaveLength(3);
		expect(
			examples.map((json) =>
				(JSON.parse(json) as { frames: { layers: unknown[] }[] }).frames.map((frame) => frame.layers.length)
			)
		).toEqual([[1], [2, 1, 0, 2], [0]]);
	});
	it.each(examples)('validates and decodes the documented file', (json) => {
		const value: unknown = JSON.parse(json);
		expect(validate(value), JSON.stringify(validate.errors)).toBe(true);
		expect(decodeTextmodeDocument(value).ok).toBe(true);
		expect(parseTextmodeDocumentJSON(json).ok).toBe(true);
	});
});

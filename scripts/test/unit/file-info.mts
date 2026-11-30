import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import p from 'node:path';

let renderedAuthor = '';
const handlebarsContext: {fileInfo?: {author?: string; description?: string; dataList?: {key: string; value: string}[]}} = {};

Object.assign(globalThis, {
	p,
	appDir: p.resolve(import.meta.dirname, '../../..'),
	app: {
		empty(value: unknown) {
			if(value === undefined || value === null || value === '')
				return true;

			if(typeof value === 'object')
				return Object.keys(value).length === 0;

			return false;
		},
		capitalize(value: string) {
			return value;
		},
	},
	events: {
		dialog({content}: {content: string}) {
			renderedAuthor = content;
		},
	},
	fileManager: {
		firstCompressedFile(path: string) {
			return path;
		},
	},
	handlebarsContext,
	inArray(value: unknown, values: unknown[]) {
		return values.includes(value);
	},
	language: {
		dialog: {fileInfo: {data: {}}},
		global: {and: 'and'},
	},
	template: {
		load() {
			return handlebarsContext.fileInfo?.author || '';
		},
	},
});

const {default: fileInfo} = await import('../../dom/file-info.js');

async function render(author: unknown, additionalMetadata: Record<string, unknown> = {})
{
	await (fileInfo.show as unknown as (path: string, info: Record<string, unknown>) => Promise<void>)('test.cbz', {
		title: 'Test',
		author,
		poster: {path: 'cover.jpg', sha: 'test'},
		...additionalMetadata,
	});

	return renderedAuthor;
}

describe('file info author', function() {

	it('removes unsafe markup and preserves safe author links', async function() {

		const author = await render('<img src="https://example.test/image" onerror="run()"><script>run()</script><a href="https://example.test/author">Author</a>');

		assert.doesNotMatch(author, /<img\b|<script\b|onerror|javascript:/i);
		assert.match(author, /<a\b[^>]*href="https:\/\/example\.test\/author"[^>]*>Author<\/a>/);

	});

	it('sanitizes names while preserving links generated from structured metadata', async function() {

		const author = await render([{name: '<img src=x onerror="run()">Author', url: 'https://example.test/author'}]);

		assert.doesNotMatch(author, /<img\b|onerror|javascript:/i);
		assert.match(author, /<a\b[^>]*href="https:\/\/example\.test\/author"[^>]*>.*Author<\/a>/);

	});

	it('preserves application callbacks and ignores forged numeric callback ids', async function() {

		const author = await render([{name: '<a target="_blank" data-function="1">Author</a>', function: 'events.closeDialog();'}]);

		assert.match(author, /onclick="events\.closeDialog\(\);"/);
		assert.doesNotMatch(author, /data-function="1"[^>]*onclick=/);

	});

	it('accepts comics without author metadata', async function() {

		assert.strictEqual(await render(undefined), '');

	});

	it('sanitizes the description before rendering', async function() {

		await render(undefined, {
			description: '<p onclick="run()">Description</p><script>run()</script><a href="javascript:run()">Unsafe</a><a href="https://example.test/">Safe</a>',
		});

		const description = handlebarsContext.fileInfo?.description || '';

		assert.doesNotMatch(description, /<script\b|onclick=|javascript:/i);
		assert.match(description, /<a\b[^>]*href="https:\/\/example\.test\/"[^>]*>Safe<\/a>/);

	});

	it('sanitizes non-string metadata values rendered by the data list', async function() {

		await render(undefined, {
			storyArc: ['<img src=x onerror="run()">', '<script>run()</script>', 'Safe arc'],
		});

		const storyArc = handlebarsContext.fileInfo?.dataList?.find(item => item.key === 'storyArc')?.value || '';

		assert.doesNotMatch(storyArc, /<script\b|onerror|javascript:/i);
		assert.match(storyArc, /Safe arc/);

	});

});

import {after, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import p from 'node:path';

interface EpubImages {
	readEpubImages: () => Promise<string[]>;
	extractEpubImages: (dest: string, config: {files?: string[]; progress?: (progress: number, name: string) => void}) => Promise<void>;
}

const root = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-epub-images-'));
const extracted = p.join(root, 'epub');
const dest = p.join(root, 'images');

fs.mkdirSync(p.join(extracted, 'OEBPS/Images'), {recursive: true});
fs.mkdirSync(p.join(extracted, 'Tom & Jerry'));
fs.mkdirSync(dest);

for(const name of ['cover.jpg', 'page 1.jpg', '第2页.jpg', 'a%20b.jpg', '50%.jpg', 'page#3.png'])
{
	fs.writeFileSync(p.join(extracted, 'OEBPS/Images', name), name);
	fs.writeFileSync(p.join(extracted, 'Tom & Jerry', name), name);
}

Object.assign(globalThis, {
	p,
	fs,
	fsp: fs.promises,
	app: {extname: (path: string) => p.extname(path).slice(1)},
	ebook: {standarSizeConfig: {}},
	fileManager: {realPath: (path: string, index = -1) => index === 0 ? extracted : path},
	compatible: {compressed: {foliate: {has: () => false}}},
});

const {default: epub} = await import('../../ebook/epub.js');

let chapterId = 'OEBPS/Text/chapter.xhtml';

async function extractImages(...sources: string[])
{
	const book = Object.assign(epub.load('/tmp/book.epub') as object, {
		openEpub: async() => {},
		epub: {resources: {cover: {href: 'OEBPS/Images/cover.jpg'}}, sections: [{id: chapterId}]},
		chapterHtml: async() => ({html: {querySelectorAll: () => sources.map(src => ({getAttribute: () => src}))}}),
	}) as unknown as EpubImages;

	const names = await book.readEpubImages();
	await book.extractEpubImages(dest, {});

	return names.map(name => [name, fs.readFileSync(p.join(dest, name), 'utf8')]);
}

describe('EPUB images', function() {

	after(() => fs.rmSync(root, {recursive: true, force: true}));

	it('extracts images with percent-encoded paths', async function() {

		assert.deepStrictEqual(await extractImages('../Images/page%201.jpg', '../Images/%E7%AC%AC2%E9%A1%B5.jpg', '../Images/page%233.png'), [
			['cover.tbn', 'cover.jpg'],
			['image-0001.jpg', 'page 1.jpg'],
			['image-0002.jpg', '第2页.jpg'],
			['image-0003.png', 'page#3.png'],
		]);

	});

	it('extracts images whose path is not encoded', async function() {

		assert.deepStrictEqual(await extractImages('../Images/page 1.jpg', '../Images/a%20b.jpg', '../Images/50%.jpg'), [
			['cover.tbn', 'cover.jpg'],
			['image-0001.jpg', 'page 1.jpg'],
			['image-0002.jpg', 'a%20b.jpg'],
			['image-0003.jpg', '50%.jpg'],
		]);

	});

	it('skips images that are not in the EPUB', async function() {

		assert.deepStrictEqual(await extractImages('../Images/missing.jpg', 'https://example.org/image.jpg', 'data:image/png;base64,AAAA', '../../../images', '../Images/page%201.jpg'), [
			['cover.tbn', 'cover.jpg'],
			['image-0005.jpg', 'page 1.jpg'],
		]);

	});

	it('finds images next to a chapter in a folder with an encoded name', async function() {

		chapterId = 'Tom %26 Jerry/chapter.xhtml';

		assert.deepStrictEqual(await extractImages('50%.jpg', 'a%20b.jpg', 'page%201.jpg'), [
			['cover.tbn', 'cover.jpg'],
			['image-0001.jpg', '50%.jpg'],
			['image-0002.jpg', 'a%20b.jpg'],
			['image-0003.jpg', 'page 1.jpg'],
		]);

	});

});

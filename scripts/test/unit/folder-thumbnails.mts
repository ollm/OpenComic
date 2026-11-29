import {describe, it, beforeEach} from 'node:test';
import assert from 'node:assert';

let store: Record<string, unknown> = {};

const config: Record<string, unknown> = {};

Object.assign(globalThis, {
	config,
	sha1: (value: string) => value,
	app: {time: () => 0},
	handlebarsContext: {page: {}},
	cache: {simpleExists: () => true},
	storage: {
		get: (key: string) => store[key],
		set: (key: string, value: unknown) => {store[key] = value},
		setThrottle: (key: string, value: unknown) => {store[key] = value},
	},
});

const {default: folderThumbnails} = await import('../../cache/folder-thumbnails.js');

const poster = {path: '/library/Series/Series v01.cbz/001.jpg', sha: 'poster'};

describe('cache.folderThumbnails', function() {

	beforeEach(function() {

		store = {cacheFolderThumbnails: {}};

		Object.assign(config, {
			sort: 'name-numeric',
			sortInvert: false,
			foldersFirst: true,
			compressedFirst: true,
			sortReading: 'name-numeric',
			sortInvertReading: false,
			foldersFirstReading: true,
			compressedFirstReading: true,
		});

	});

	it('returns the cached poster while the sort does not change', function() {

		folderThumbnails.set('/library/Series', poster);

		assert.deepStrictEqual(folderThumbnails.get('/library/Series'), {poster, images: []});

	});

	it('drops the cached poster when the reading sort changes', function() {

		folderThumbnails.set('/library/Series', poster);
		config.compressedFirstReading = false;

		assert.strictEqual(folderThumbnails.get('/library/Series'), false);

	});

	it('keeps the cached poster when only the browsing sort changes', function() {

		folderThumbnails.set('/library/Series', poster);
		config.sortInvert = true;

		assert.deepStrictEqual(folderThumbnails.get('/library/Series'), {poster, images: []});

	});

});

import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import p from 'node:path';
import {XMLParser} from 'fast-xml-parser';

interface MetronInfo {
	series: string;
	author: {name: string}[];
	releaseDate: string;
	year: number;
	month: number;
	day: number;
}

interface FileManagerModule {
	fileCompressed: (path: string, realPath: string) => {readMetronInfo: (metadata: unknown) => MetronInfo};
}

const require = createRequire(import.meta.url);

Object.assign(globalThis, {
	p,
	appDir: p.resolve(import.meta.dirname, '../../..'),
	asarToAsarUnpacked: (path: string) => path,
	compatible: {compressed: {pdf: () => false, epub: () => false}},
	sha1: (value: string) => value,
	tempFolder: tmpdir(),
	template: {contentRightIndex: () => 0},
	window: {devicePixelRatio: 1, addEventListener: () => {}},
});

const fileManager = require('../../file-manager.js') as FileManagerModule;

function readMetronInfo(dates: string)
{
	const metadata = new XMLParser({ignoreAttributes: false}).parse(`<?xml version="1.0" encoding="UTF-8"?>
		<MetronInfo>
			<Series lang="en"><Name>The X-Men</Name><Volume>1</Volume></Series>
			<Number>1</Number>
			${dates}
			<Credits>
				<Credit><Creator>Stan Lee</Creator><Roles><Role>Writer</Role></Roles></Credit>
				<Credit><Creator>Jack Kirby</Creator><Roles><Role>Penciller</Role></Roles></Credit>
			</Credits>
		</MetronInfo>
	`);

	const path = '/library/The X-Men 001.cbz';

	return fileManager.fileCompressed(path, path).readMetronInfo(metadata);
}

describe('MetronInfo.xml release date', function() {

	it('uses the store date', function() {

		const {releaseDate, year, month, day} = readMetronInfo('<CoverDate>1963-09-01</CoverDate><StoreDate>1963-07-02</StoreDate>');

		assert.deepStrictEqual({releaseDate, year, month, day}, {releaseDate: '1963-07-02', year: 1963, month: 7, day: 2});

	});

	it('falls back to the cover date when there is no store date', function() {

		const {releaseDate, year, month, day} = readMetronInfo('<CoverDate>1963-09-01</CoverDate>');

		assert.deepStrictEqual({releaseDate, year, month, day}, {releaseDate: '1963-09-01', year: 1963, month: 9, day: 1});

	});

	it('reads the rest of the metadata when there are no dates', function() {

		const {series, author, releaseDate, year, month, day} = readMetronInfo('');

		assert.deepStrictEqual({series, author}, {series: 'The X-Men', author: [{name: 'Stan Lee'}]});
		assert.deepStrictEqual({releaseDate, year, month, day}, {releaseDate: '', year: 0, month: 0, day: 0});

	});

});

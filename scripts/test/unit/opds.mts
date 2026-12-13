import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import crypto from 'node:crypto';
import p from 'node:path';

interface AcquisitionLink {
	href: string;
	path: string;
	mainPath: string;
	url: string;
}

interface ParsedFeed {
	publications: Array<{
		acquisitionLinks: {
			download?: {
				links: AcquisitionLink[];
			};
		};
	}>;
}

interface OpdsModule {
	parse: (string: string, url: string, path: string, mainPath: string) => Promise<ParsedFeed>;
}

const require = createRequire(import.meta.url);

function loadOpds(): OpdsModule
{
	Object.assign(globalThis, {
		p: p.posix,
		window: {
			btoa: (value: string) => Buffer.from(value, 'binary').toString('base64'),
			atob: (value: string) => Buffer.from(value, 'base64').toString('binary'),
		},
		foliateJs: {
			opds: {},
		},
		serverClient: {
			getHost: (url: string) => new URL(url).host,
			getBaseUrl: (url: string) => new URL(url).origin,
			posixPath: (value: string) => value,
			fixStart: (value: string) => value.replace(/^(opdsf?s?:\/)(?!\/)/, '$1/'),
		},
		opds: {
			addPathName: () => {},
			addPublication: () => {},
			pathName: (value: string) => value,
		},
		compatible: {
			mime: {
				compressed: (mime: string) => mime === 'application/vnd.comicbook+zip',
			},
			extension: {
				get: () => 'cbz',
			},
		},
		language: {
			buttons: {
				download: 'Download',
			},
		},
		config: {
			language: 'en',
		},
		sha1: (value: string) => crypto.createHash('sha1').update(value).digest('hex'),
	});

	const resolvedPath = require.resolve('../../opds/opds.js');
	delete require.cache[resolvedPath];

	return require(resolvedPath) as OpdsModule;
}

function makeFeed(href: string): string
{
	return JSON.stringify({
		metadata: {title: 'Catalog'},
		links: [],
		publications: [
			{
				metadata: {title: 'Issue 1'},
				images: [{href: 'https://comics.example.com/covers/1.jpg', width: 400}],
				links: [
					{
						rel: 'http://opds-spec.org/acquisition',
						type: 'application/vnd.comicbook+zip',
						href,
					},
				],
			},
		],
	});
}

describe('opds acquisition protocol', function() {

	it('does not duplicate the s suffix when path already uses opdsfs://', async function() {

		const opdsMod = loadOpds();
		const feed = await opdsMod.parse(
			makeFeed('https://comics.example.com/books/issue-1.cbz'),
			'https://comics.example.com/opds',
			'opdsfs://comics.example.com/opds',
			'opdsfs://comics.example.com/opds',
		);

		const link = feed.publications[0].acquisitionLinks.download!.links[0];
		assert.ok(link.path.startsWith('opdsfs://'), `unexpected link.path: ${link.path}`);
		assert.strictEqual(link.mainPath, 'opdsfs://comics.example.com/opds');

	});

	it('uses opdsfs:// for relative acquisition links on an HTTPS feed', async function() {

		const opdsMod = loadOpds();
		const feed = await opdsMod.parse(
			makeFeed('/books/issue-2.cbz'),
			'https://comics.example.com/opds',
			'opds://comics.example.com/opds',
			'opds://comics.example.com/opds',
		);

		const link = feed.publications[0].acquisitionLinks.download!.links[0];
		assert.ok(link.path.startsWith('opdsfs://'), `unexpected link.path: ${link.path}`);
		assert.strictEqual(link.mainPath, 'opdsfs://comics.example.com/opds');

	});

	it('downgrades opdsfs:// to opdsf:// for HTTP acquisition links', async function() {

		const opdsMod = loadOpds();
		const feed = await opdsMod.parse(
			makeFeed('http://mirror.example.com/books/issue-3.cbz'),
			'https://comics.example.com/opds',
			'opdsfs://comics.example.com/opds',
			'opdsfs://comics.example.com/opds',
		);

		const link = feed.publications[0].acquisitionLinks.download!.links[0];
		assert.ok(link.path.startsWith('opdsf://'), `unexpected link.path: ${link.path}`);
		assert.strictEqual(link.mainPath, 'opdsf://comics.example.com/opds');

	});

});

describe('opds acquisition price', function() {

	it('picks the lowest price when prices are text, as OPDS 1 feeds parse them', async function() {

		const buy = (href: string, value: string) => ({
			rel: 'http://opds-spec.org/acquisition/buy',
			type: 'application/vnd.comicbook+zip',
			href,
			properties: {price: {currency: 'USD', value}},
		});

		const opdsMod = loadOpds();
		const feed = await opdsMod.parse(
			JSON.stringify({
				metadata: {title: 'Catalog'},
				links: [],
				publications: [
					{
						metadata: {title: 'Issue 1'},
						images: [{href: 'https://comics.example.com/covers/1.jpg', width: 400}],
						links: [
							buy('https://comics.example.com/buy/deluxe', '10.00'),
							buy('https://comics.example.com/buy/standard', '9.99'),
						],
					},
				],
			}),
			'https://comics.example.com/opds',
			'opds://comics.example.com/opds',
			'opds://comics.example.com/opds',
		);

		const publication = feed.publications[0] as unknown as {
			price: {value: string};
			acquisitionLinks: {buy: {price: {value: string}}};
		};

		assert.strictEqual(publication.price.value, '9.99');
		assert.strictEqual(publication.acquisitionLinks.buy.price.value, '9.99');

	});

});

describe('opds facets', function() {

	it('marks the active facet when its rels include self after the facet rel', async function() {

		const opdsMod = loadOpds();
		const feed = await opdsMod.parse(
			JSON.stringify({
				metadata: {title: 'Catalog'},
				links: [],
				facets: [
					{
						metadata: {title: 'Sort'},
						links: [
							// What foliate-js produces for an OPDS 1 link with opds:activeFacet="true"
							{rel: ['http://opds-spec.org/facet', 'self'], href: '/opds?sort=new', type: 'application/atom+xml;profile=opds-catalog', title: 'Newest'},
							{rel: ['http://opds-spec.org/facet'], href: '/opds?sort=title', type: 'application/atom+xml;profile=opds-catalog', title: 'Title'},
							{rel: 'self', href: '/opds?sort=author', type: 'application/opds+json', title: 'Author'},
						],
					},
				],
			}),
			'https://comics.example.com/opds',
			'opds://comics.example.com/opds',
			'opds://comics.example.com/opds',
		);

		const facets = (feed as unknown as {facets: Array<{links: Array<{title: string; active: boolean}>}>}).facets;

		assert.deepStrictEqual(facets[0].links.map(link => [link.title, link.active]), [
			['Newest', true],
			['Title', false],
			['Author', true],
		]);

	});

});

describe('opds feed links', function() {

	async function parseLinks(links: Array<Record<string, unknown>>)
	{
		const opdsMod = loadOpds();
		return await opdsMod.parse(
			JSON.stringify({metadata: {title: 'Catalog'}, links}),
			'https://comics.example.com/opds',
			'opds://comics.example.com/opds',
			'opds://comics.example.com/opds',
		) as unknown as {
			pagination: false | Record<'first' | 'prev' | 'next' | 'last', false | {href: string}>;
			search: false | {href: string};
		};
	}

	it('finds pagination links whose rels list the page rel after another rel', async function() {

		const feed = await parseLinks([
			{rel: ['http://opds-spec.org/sort/new', 'next'], href: '/opds?page=3', type: 'application/opds+json'},
			{rel: ['alternate', 'previous'], href: '/opds?page=1', type: 'application/atom+xml;profile=opds-catalog'},
			{rel: 'first', href: '/opds?page=0', type: 'application/opds+json'},
			{rel: ['last'], href: '/opds?page=9', type: 'application/opds+json'},
		]);

		assert.ok(feed.pagination);
		assert.deepStrictEqual(
			Object.fromEntries(Object.entries(feed.pagination).map(([key, link]) => [key, link ? link.href : false])),
			{first: '/opds?page=0', prev: '/opds?page=1', next: '/opds?page=3', last: '/opds?page=9'},
		);

	});

	it('finds the search link when its rels list search after another rel', async function() {

		const feed = await parseLinks([
			{rel: ['http://opds-spec.org/shelf', 'search'], href: '/opds/search?q={searchTerms}', type: 'application/opds+json', templated: true},
		]);

		assert.ok(feed.search);
		assert.strictEqual(feed.search.href, '/opds/search?q={searchTerms}');

	});

	it('leaves a feed without page or search links unpaginated', async function() {

		const feed = await parseLinks([
			{rel: ['self'], href: '/opds', type: 'application/opds+json'},
		]);

		assert.strictEqual(feed.pagination, false);
		assert.strictEqual(feed.search, false);

	});

});


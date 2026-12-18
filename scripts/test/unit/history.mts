import {afterEach, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

interface HistoryPage {
	path?: string;
	mainPath?: string;
	isComic?: boolean;
	indexLabel?: string;
	root?: boolean;
	recentlyOpened?: boolean;
}

interface HistoryModule {
	add: (page?: HistoryPage, clean?: boolean) => void;
	clean: () => void;
	cleanForwards: () => void;
	goBack: () => void;
	goForwards: () => void;
	status: () => {history: HistoryPage[]; forwardHistory: HistoryPage[]; current: HistoryPage | false};
}

const require = createRequire(import.meta.url);
const historyMod = require('../../dom/history.js') as HistoryModule;

const globalKeys = ['template', 'dom', 'fileManager', 'handlebarsContext', 'recentlyOpened', 'onReading', 'reading'] as const;
const savedGlobals = new Map<string, {exists: boolean; value: unknown}>();

function setGlobals(overrides: Record<string, unknown>): void
{
	const g = globalThis as Record<string, unknown>;

	for(const key of globalKeys)
	{
		if(!savedGlobals.has(key))
			savedGlobals.set(key, {exists: Object.prototype.hasOwnProperty.call(g, key), value: g[key]});
	}

	Object.assign(g, overrides);
}

afterEach(function() {
	const g = globalThis as Record<string, unknown>;

	for(const [key, saved] of savedGlobals.entries())
	{
		if(saved.exists)
			g[key] = saved.value;
		else
			delete g[key];
	}

	savedGlobals.clear();
	historyMod.clean();
	historyMod.cleanForwards();
});

describe('dom/history goBack and goForwards', function() {

	it('skips missing paths in goBack and preserves the departed page in forwardHistory', function() {

		const existing = new Set(['/library/vol1', '/library/current.cbz']);
		const opened: string[] = [];
		const labels: Array<string | undefined> = [];

		setGlobals({
			template: {setHeaderDelay() {}},
			handlebarsContext: {page: {key: 'reading'}},
			fileManager: {simpleExists: (path: string) => existing.has(path)},
			dom: {
				setIndexLabel: (label: string | undefined) => labels.push(label),
				loadIndexPage: (_anim: boolean, path: string) => opened.push(`index:${path}`),
				openComic: (_anim: boolean, path: string) => opened.push(`comic:${path}`),
			},
			recentlyOpened: {load() {}},
			onReading: false,
			reading: {progress: {save() {}}},
		});

		historyMod.add({path: '/library/vol1', mainPath: '/library', isComic: false, indexLabel: 'Vol 1'}, true);
		historyMod.add({path: '/library/deleted', mainPath: '/library', isComic: false, indexLabel: 'Deleted'});
		historyMod.add({path: '/library/current.cbz', mainPath: '/library', isComic: true, indexLabel: 'Current'});

		historyMod.goBack();

		assert.deepEqual(opened, ['index:/library/vol1']);
		assert.deepEqual(labels, ['Vol 1']);

		const state = historyMod.status();
		assert.equal(state.history.length, 1);
		assert.equal(state.history[0]?.path, '/library/vol1');
		assert.equal(state.forwardHistory.length, 1);
		assert.equal(state.forwardHistory[0]?.path, '/library/current.cbz');

	});

	it('skips missing paths in goForwards until an existing page is found', function() {

		const existing = new Set(['/library/vol1', '/library/vol2', '/library/current.cbz']);
		const opened: string[] = [];

		setGlobals({
			template: {setHeaderDelay() {}},
			handlebarsContext: {page: {key: 'index'}},
			fileManager: {simpleExists: (path: string) => existing.has(path)},
			dom: {
				setIndexLabel() {},
				loadIndexPage: (_anim: boolean, path: string) => opened.push(`index:${path}`),
				openComic: (_anim: boolean, path: string) => opened.push(`comic:${path}`),
			},
			recentlyOpened: {load() {}},
			onReading: false,
			reading: {progress: {save() {}}},
		});

		historyMod.add({path: '/library/vol1', mainPath: '/library', isComic: false}, true);
		historyMod.add({path: '/library/vol2', mainPath: '/library', isComic: false});
		historyMod.add({path: '/library/current.cbz', mainPath: '/library', isComic: true});

		historyMod.goBack();
		historyMod.goBack();
		opened.length = 0;

		existing.delete('/library/vol2');

		historyMod.goForwards();

		assert.deepEqual(opened, ['comic:/library/current.cbz']);
		assert.equal(historyMod.status().forwardHistory.length, 0);

	});

});

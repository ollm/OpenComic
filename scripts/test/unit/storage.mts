import {describe, it, mock} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import p from 'node:path';

interface StorageModule {
	getLocaleUserLanguage: (userLanguage?: string | false) => string;
}

const require = createRequire(import.meta.url);

const appDir = p.resolve(import.meta.dirname, '../../..');

Object.assign(globalThis, {
	p,
	fs,
	appDir,
	_package: {version: '0.0.0'},
	asarToAsarUnpacked: (path: string) => path,
	electron: {ipcRenderer: {invoke() {}, on() {}}},
	electronRemote: {app: {getPath: () => ''}, safeStorage: {}},
	installedFromStore: {check: () => false},
	relative: {path: (path: string) => path},
	extract(code: RegExp, string: string, value: number = 1) {
		const match = string.match(code);
		return (match !== null && match[value] !== undefined) ? match[value] : '';
	},
	readFileApp: (file: string) => fs.readFileSync(p.join(appDir, file), 'utf8'),
});

// storage.js starts a periodic sync interval when loaded
mock.timers.enable({apis: ['setInterval']});
const storage = require('../../storage.js') as StorageModule;
mock.timers.reset();

describe('storage.getLocaleUserLanguage', function() {

	it('uses Traditional Chinese for Traditional Chinese locales', function() {

		assert.equal(storage.getLocaleUserLanguage('zh-TW'), 'zh-hant');
		assert.equal(storage.getLocaleUserLanguage('zh-HK'), 'zh-hant');
		assert.equal(storage.getLocaleUserLanguage('zh-Hant-TW'), 'zh-hant');

	});

	it('uses Simplified Chinese for Simplified Chinese locales', function() {

		assert.equal(storage.getLocaleUserLanguage('zh'), 'zh-hans');
		assert.equal(storage.getLocaleUserLanguage('zh-CN'), 'zh-hans');
		assert.equal(storage.getLocaleUserLanguage('zh-Hans-CN'), 'zh-hans');

	});

	it('still matches exact and base languages', function() {

		assert.equal(storage.getLocaleUserLanguage('pt-BR'), 'pt-br');
		assert.equal(storage.getLocaleUserLanguage('pt-PT'), 'pt-br');
		assert.equal(storage.getLocaleUserLanguage('es-ES'), 'es');
		assert.equal(storage.getLocaleUserLanguage('xx-YY'), 'en');

	});

});

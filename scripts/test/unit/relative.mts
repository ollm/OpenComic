import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import p from 'node:path';
import process from 'node:process';

interface RelativeModule {
	resolve: (relatives: string) => string;
	path: (path: string) => string;
	get: (key: string) => unknown;
}

const require = createRequire(import.meta.url);

function loadRelative(options: {
	storagePath: string;
	pathImpl: typeof p;
	exists: Set<string>;
	portable?: boolean;
}): RelativeModule {

	Object.assign(globalThis, {
		folderPortable: {check: () => options.portable ?? true},
		storagePath: options.storagePath,
		p: options.pathImpl,
		fs: {existsSync: (target: string) => options.exists.has(target)},
		storage: {
			lastUpdate: () => 0,
			get: () => [],
		},
	});

	const resolvedPath = require.resolve('../../relative.js');
	delete require.cache[resolvedPath];

	return require(resolvedPath) as RelativeModule;

}

describe('relative', function() {

	it('initializes base when resolve() is called before path()', function() {

		const storageDir = p.posix.resolve('/portable/opencomic/storage');
		const expected = p.posix.resolve(storageDir, '../comics/issue1.cbz');

		const relative = loadRelative({
			storagePath: storageDir,
			pathImpl: p.posix,
			exists: new Set([expected]),
		});

		assert.strictEqual(relative.resolve('../comics/issue1.cbz|||||/old/comics/issue1.cbz'), expected);

	});

	it('falls back to the same drive letter as OpenComic on Windows', function() {

		const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform');
		Object.defineProperty(process, 'platform', {
			value: 'win32',
			configurable: true,
		});

		try
		{
			const storageDir = 'E:\\OpenComic\\storage';
			const movedComic = 'E:\\Library\\comic.cbz';

			const relative = loadRelative({
				storagePath: storageDir,
				pathImpl: p.win32,
				exists: new Set([movedComic]),
			});

			relative.path('E:\\OpenComic\\other.cbz');

			assert.strictEqual(relative.resolve('..\\..\\OldFolder\\comic.cbz|||||D:\\Library\\comic.cbz'), movedComic);
		}
		finally
		{
			if(originalPlatform)
				Object.defineProperty(process, 'platform', originalPlatform);
		}

	});

});

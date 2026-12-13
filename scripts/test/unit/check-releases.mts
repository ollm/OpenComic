import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);

const {versionIsHigher} = require('../../check-releases.js') as {versionIsHigher: (lowest: string, highest: string) => boolean};

describe('check releases version comparison', function() {

	it('compares release versions', function() {

		assert.equal(versionIsHigher('2.0.1', 'v2.0.2'), true);
		assert.equal(versionIsHigher('2.0.1', 'v2.1.0'), true);
		assert.equal(versionIsHigher('2.0.1', 'v10.0.0'), true);
		assert.equal(versionIsHigher('2.0.1', 'v2.0.1'), false);
		assert.equal(versionIsHigher('2.0.1', 'v2.0.0'), false);
		assert.equal(versionIsHigher('2.0', 'v2.0.0'), false);

	});

	it('offers the final release to a pre-release install', function() {

		assert.equal(versionIsHigher('2.1.0-beta.2', 'v2.1.0'), true);
		assert.equal(versionIsHigher('2.1.0-alpha', 'v2.1.0'), true);

	});

	it('does not offer a pre-release of the installed version', function() {

		assert.equal(versionIsHigher('2.1.0', 'v2.1.0-beta.1'), false);
		assert.equal(versionIsHigher('2.1.0', 'v2.1.0-rc.10'), false);

	});

	it('orders pre-releases of the same version', function() {

		assert.equal(versionIsHigher('2.1.0-beta.2', 'v2.1.0-beta.10'), true);
		assert.equal(versionIsHigher('2.1.0-beta.10', 'v2.1.0-beta.2'), false);
		assert.equal(versionIsHigher('2.1.0-alpha.1', 'v2.1.0-beta.1'), true);
		assert.equal(versionIsHigher('2.1.0-beta', 'v2.1.0-beta.1'), true);
		assert.equal(versionIsHigher('2.1.0-beta.1', 'v2.1.0-beta.1'), false);

	});

	it('offers a pre-release of a higher version', function() {

		assert.equal(versionIsHigher('2.0.1', 'v2.1.0-beta.1'), true);

	});

	it('does not throw when a release has an invalid SemVer version', function() {

		assert.equal(versionIsHigher('2.0.1', 'OpenComic 2.1'), false);

	});

});

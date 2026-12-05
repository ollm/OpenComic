import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import mutex from '../../mutex.js';

describe('mutex', function() {

	it('starts a queued waiter timeout on acquisition rather than queue time', async function(t) {

		t.mock.timers.enable({apis: ['Date', 'setInterval']});

		const releaseA = await mutex.lock('queued-timeout', 2000);

		let bAcquired = false;
		let cAcquired = false;

		const bPromise = mutex.lock('queued-timeout', 2000).then((release) => {
			bAcquired = true;
			return release;
		});

		const cPromise = mutex.lock('queued-timeout', 2000).then((release) => {
			cAcquired = true;
			return release;
		});

		// A holds for 1500ms (within its 2000ms timeout), then releases.
		t.mock.timers.tick(1500);
		assert.strictEqual(bAcquired, false);

		releaseA();
		const releaseB = await bPromise;
		assert.strictEqual(bAcquired, true);

		// Advance 1600ms (3100ms since B queued, interval ticks at t=3000: 1500ms since B acquired).
		// B must still hold the lock and C must not enter concurrently.
		t.mock.timers.tick(1600);
		for(let i = 0; i < 4; i++)
			await Promise.resolve();
		assert.strictEqual(cAcquired, false);

		releaseB();
		const releaseC = await cPromise;
		assert.strictEqual(cAcquired, true);
		releaseC();

	});

	it('uses each waiter timeout rather than reusing the first holder timeout', async function(t) {

		t.mock.timers.enable({apis: ['Date', 'setInterval']});

		const releaseA = await mutex.lock('per-waiter-timeout', 1000);

		let cAcquired = false;
		const bPromise = mutex.lock('per-waiter-timeout', 4000);
		const cPromise = mutex.lock('per-waiter-timeout', 1000).then((release) => {
			cAcquired = true;
			return release;
		});

		releaseA();
		const releaseB = await bPromise;

		// Past A's 1000ms timeout (interval ticks at t=2000), but well within B's 4000ms timeout.
		t.mock.timers.tick(2500);
		for(let i = 0; i < 4; i++)
			await Promise.resolve();
		assert.strictEqual(cAcquired, false);

		releaseB();
		const releaseC = await cPromise;
		assert.strictEqual(cAcquired, true);
		releaseC();

	});

	it('releases a stalled holder once its own timeout expires', async function(t) {

		t.mock.timers.enable({apis: ['Date', 'setInterval']});

		await mutex.lock('stalled-holder', 1500);

		let bAcquired = false;
		const bPromise = mutex.lock('stalled-holder', 1500).then((release) => {
			bAcquired = true;
			return release;
		});

		t.mock.timers.tick(2500);
		const releaseB = await bPromise;
		assert.strictEqual(bAcquired, true);
		releaseB();

	});

});

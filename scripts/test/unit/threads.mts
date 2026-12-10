import {describe, it, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import os from 'node:os';

interface ThreadsModule {
	job: (key: string, options: Record<string, unknown>, callback: (...args: unknown[]) => unknown) => Promise<unknown>;
	stop: (key: string) => void;
	resume: (key: string) => void;
	clean: (key: string) => void;
	end: (key: string, callback: () => void) => void;
	sumStats: () => {queue: number};
	SINGLE: number;
}

const require = createRequire(import.meta.url);
const threads = require('../../threads.js') as ThreadsModule;

describe('threads', function() {

	let prevOs: unknown;

	before(function() {
		prevOs = (globalThis as Record<string, unknown>).os;
		(globalThis as Record<string, unknown>).os = os;
	});

	after(function() {
		if(prevOs === undefined)
			delete (globalThis as Record<string, unknown>).os;
		else
			(globalThis as Record<string, unknown>).os = prevOs;
	});

	it('sums numeric queue lengths in sumStats', function() {

		threads.stop('sum-a');
		threads.stop('sum-b');

		threads.job('sum-a', {}, () => 'a1');
		threads.job('sum-a', {}, () => 'a2');
		threads.job('sum-b', {}, () => 'b1');

		const total = threads.sumStats();
		assert.strictEqual(typeof total.queue, 'number');
		assert.strictEqual(total.queue, 3);

		threads.clean('sum-a');
		threads.clean('sum-b');
		threads.resume('sum-a');
		threads.resume('sum-b');

	});

	it('releases the thread and key if waitTo rejects', async function() {

		await assert.rejects(
			threads.job('wait-err', {
				key: 'same-key',
				useThreads: threads.SINGLE,
				waitTo: () => Promise.reject(new Error('wait failed')),
			}, () => 'never'),
			/wait failed/,
		);

		const result = await threads.job('wait-err', {
			key: 'same-key',
			useThreads: threads.SINGLE,
		}, () => 'recovered');

		assert.strictEqual(result, 'recovered');

	});

	it('clears the deduplication key before invoking end callbacks', async function() {

		let secondPromise: Promise<unknown> | null = null;

		threads.end('requeue-key', function() {
			secondPromise = threads.job('requeue-key', {
				key: 'dup-key',
				useThreads: threads.SINGLE,
			}, () => 'second');
		});

		await threads.job('requeue-key', {
			key: 'dup-key',
			useThreads: threads.SINGLE,
		}, () => 'first');

		assert.ok(secondPromise, 'expected end callback to schedule follow-up job');

		const secondResult = await Promise.race([
			secondPromise,
			new Promise((_, reject) => setTimeout(() => reject(new Error('timed out waiting for re-enqueued key')), 200)),
		]);

		assert.strictEqual(secondResult, 'second');

	});

});

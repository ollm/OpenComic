import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import p from 'node:path';
import driver from '../../storage/driver.mjs';

function waitWithTimeout<T>(promise: Promise<T>, ms = 500): Promise<T>
{
	return new Promise<T>((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(err) => {
				clearTimeout(timer);
				reject(err);
			},
		);
	});
}

describe('storage/driver', function() {

	it('recovers the write queue after a circular value fails JSON serialization', async function(t) {

		const dir = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-'));
		t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

		const errorMock = t.mock.method(console, 'error', () => {});
		driver.setPath(dir);

		const circular: Record<string, unknown> = {};
		circular.self = circular;

		const first = driver.write('circular-key', circular, true);
		const second = driver.write('circular-key', {ok: true}, true);

		await waitWithTimeout(Promise.all([first, second]));

		assert.equal(errorMock.mock.callCount(), 1);
		assert.deepEqual(await driver.read('circular-key'), {ok: true});

	});

	it('recovers the write queue when data serializes to undefined', async function(t) {

		const dir = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-'));
		t.after(() => fs.rmSync(dir, {recursive: true, force: true}));

		const errorMock = t.mock.method(console, 'error', () => {});
		driver.setPath(dir);

		await waitWithTimeout(driver.write('undef-key', undefined, true));
		await waitWithTimeout(driver.write('undef-key', {saved: 1}, true));

		assert.equal(errorMock.mock.callCount(), 1);
		assert.deepEqual(await driver.read('undef-key'), {saved: 1});

	});

	it('writes identical data to a new directory after setPath changes', async function(t) {

		const dirA = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-a-'));
		const dirB = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-b-'));
		t.after(() => {
			fs.rmSync(dirA, {recursive: true, force: true});
			fs.rmSync(dirB, {recursive: true, force: true});
		});

		const payload = {theme: 'dark', page: 4};

		driver.setPath(dirA);
		await driver.write('path-reset-key', payload, false);
		assert.deepEqual(await driver.read('path-reset-key'), payload);

		driver.setPath(dirB);
		await driver.write('path-reset-key', payload, false);
		assert.deepEqual(await driver.read('path-reset-key'), payload);

	});

	it('does not let an in-flight write to the old path poison the new path cache', async function(t) {

		const dirA = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-a-'));
		const dirB = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-driver-b-'));
		t.after(() => {
			fs.rmSync(dirA, {recursive: true, force: true});
			fs.rmSync(dirB, {recursive: true, force: true});
		});

		const payload = {theme: 'light', page: 9};

		driver.setPath(dirA);
		const pending = driver.write('inflight-path-key', payload, false);
		driver.setPath(dirB);
		await pending;

		await driver.write('inflight-path-key', payload, false);
		assert.deepEqual(await driver.read('inflight-path-key'), payload);

	});

});

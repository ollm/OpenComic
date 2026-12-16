import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

interface AppModule {
	normalizeNumber: (value: unknown, decimals: unknown) => string;
	setThrottle: (key: string, callback: () => void, debounce?: number, throttle?: number) => Promise<void>;
}

const require = createRequire(import.meta.url);
const app = require('../../app.js') as AppModule;

describe('app.normalizeNumber', function() {

	it('pads a value to the decimals of the step', function() {

		assert.equal(app.normalizeNumber(2, '0.1'), '2.0');
		assert.equal(app.normalizeNumber(1.4, '0.05'), '1.40');
		assert.equal(app.normalizeNumber('7', '0.05'), '7.00');
		assert.equal(app.normalizeNumber(5, 1), '5');
		assert.equal(app.normalizeNumber('abc', '0.1'), '0.0');

	});

	it('keeps a value that has more decimals than the step', function() {

		assert.equal(app.normalizeNumber(1.4142, '0.05'), '1.4142');
		assert.equal(app.normalizeNumber(0.1 + 0.2, '0.1'), '0.30000000000000004');

	});

});

describe('app.setThrottle', function() {

	it('invokes the latest callback when the throttle timer fires', function(t) {

		t.mock.timers.enable({apis: ['setTimeout', 'Date']});

		const calls: string[] = [];

		app.setThrottle('latest-cb-test', () => calls.push('first'), 100, 150);
		t.mock.timers.tick(60);
		app.setThrottle('latest-cb-test', () => calls.push('second'), 100, 150);
		t.mock.timers.tick(60);
		app.setThrottle('latest-cb-test', () => calls.push('third'), 100, 150);
		t.mock.timers.tick(50);

		assert.deepEqual(calls, ['third']);

	});

});

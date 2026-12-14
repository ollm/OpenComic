import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

interface RecordedEvent {
	action: 'on' | 'off';
	element: unknown;
	name: string;
	handler: unknown;
}

const recorded: RecordedEvent[] = [];

Object.assign(globalThis, {
	app: {
		event: (element: unknown, name: string, handler: unknown) => {
			recorded.push({action: 'on', element, name, handler});
		},
		eventOff: (element: unknown, name: string, handler: unknown) => {
			recorded.push({action: 'off', element, name, handler});
		},
		clientX: (e: {clientX: number}) => e.clientX,
		clientY: (e: {clientY: number}) => e.clientY,
		returnDeg: () => 0,
		degIs: () => true,
	},
});

const {default: SimpleEvent} = await import('../../simple-event.mjs');

describe('SimpleEvent', function() {

	it('normalizes bounce bezier input to [0, 1] and bounds overshoot to [0, 100]', function() {

		const element = {style: {touchAction: '', cursor: ''}} as unknown as HTMLElement;
		const ev = new SimpleEvent(element);
		ev.on({min: 0, max: 200, bounce: true});

		assert.equal(ev.bezier(0), 0);

		const mid = ev.bezier(50);
		assert.ok(mid > 0 && mid < 50, `expected bounded bounce for 50px overshoot, got ${mid}`);

		const full = ev.bezier(1000);
		assert.ok(Math.abs(full - 100) < 1e-6, `expected bounce to cap at 100, got ${full}`);

		assert.equal(ev.bezier(5000), full);
		assert.ok(ev.diff(-50) > -50 && ev.diff(-50) < 0);
		assert.ok(ev.diff(250) > 200 && ev.diff(250) < 250);

	});

	it('detaches configured start, move, and end listeners on destroy and tolerates repeat calls', function() {

		recorded.length = 0;

		const element = {style: {touchAction: '', cursor: ''}} as unknown as HTMLElement;
		const ev = new SimpleEvent(element);
		ev.on({
			listener: {
				start: 'dragstart touchstart',
				move: 'drag touchmove',
				end: 'dragend touchend',
			},
			touchAction: 'pan-y',
		});

		ev.down({pointerId: 1, clientX: 10, clientY: 20} as unknown as PointerEvent);
		recorded.length = 0;

		ev.destroy();

		const offNames = recorded.filter(r => r.action === 'off').map(r => r.name);
		assert.deepEqual(offNames, [
			'dragstart touchstart',
			'drag touchmove',
			'dragend touchend',
		]);
		assert.equal((element as unknown as {style: {touchAction: string}}).style.touchAction, '');
		assert.equal(ev.element, false);

		assert.doesNotThrow(() => ev.destroy());

	});

});

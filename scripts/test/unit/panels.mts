import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

const config = {readingManga: false};

Object.assign(globalThis, {
	asarToAsarUnpacked: (path: string) => path,
	_config: config,
	reading: {
		viewIs: (view: string) => view === 'panels',
		getImage: () => ({width: 800, height: 1200, ebook: true}),
	},
});

const {default: panels} = await import('../../reading/panels.mjs');

function panel(label, x1, y1, x2, y2, width = 100, height = 100) {

	const box: [number, number, number, number] = [x1, y1, x2, y2];

	return {
		label,
		probability: 1,
		score: 1,
		width,
		height,
		originalWidth: width,
		originalHeight: height,
		box,
		mask: new Uint8Array(width * height),
		corners: {
			topLeft: {x: x1, y: y1},
			topRight: {x: x2, y: y1},
			bottomLeft: {x: x1, y: y2},
			bottomRight: {x: x2, y: y2},
		},
	};

}

describe('Panel ordering', function() {

	it('keeps a regular row in left-to-right order', function() {

		const boxes = [
			panel('1', 0, 0, 30, 30),
			panel('2', 35, 0, 65, 30),
			panel('3', 70, 0, 100, 30),
		];
		config.readingManga = false;
		assert.deepEqual(panels.sortBoxes(boxes).map(box => box.label), ['1', '2', '3']);

	});

	it('keeps a manga row in right-to-left order', function() {

		const boxes = [
			panel('1', 70, 0, 100, 30),
			panel('2', 35, 0, 65, 30),
			panel('3', 0, 0, 30, 30),
		];
		config.readingManga = true;
		assert.deepEqual(panels.sortBoxes(boxes).map(box => box.label), ['1', '2', '3']);

	});

	it('finishes each manga row before moving to the next', function() {

		const boxes = [
			panel('1', 50, 0, 100, 50),
			panel('2', 0, 0, 50, 50),
			panel('3', 50, 50, 100, 100),
			panel('4', 0, 50, 50, 100),
		];
		config.readingManga = true;
		assert.deepEqual(panels.sortBoxes(boxes).map(box => box.label), ['1', '2', '3', '4']);

	});

	it('follows nearby panels through an irregular manga layout', function() {

		const boxes = [
			panel('4', 10, 0, 20, 20, 100, 40),
			panel('3', 60, 0, 70, 40, 100, 40),
			panel('1', 90, 0, 100, 20, 100, 40),
			panel('5', 10, 30, 20, 40, 100, 40),
			panel('2', 90, 30, 100, 40, 100, 40),
		];
		config.readingManga = true;
		assert.deepEqual(panels.sortBoxes(boxes).map(box => box.label), ['1', '2', '3', '4', '5']);

	});

	it('an irregular manga layout', function() {

		const boxes = [
			panel('2', 0, 10, 20, 30),
			panel('3', 0, 35, 20, 70),
			panel('1', 25, 15, 50, 70),
			panel('4', 0, 80, 50, 100),
		];
		config.readingManga = true;
		assert.deepEqual(panels.sortBoxes(boxes).map(box => box.label), ['1', '2', '3', '4']);

	});

});

describe('EPUB region panel boxes', function() {

	it('keeps pixel regions in pixel coordinates instead of multiplying by image dimensions', async function() {

		await panels.getPanels('', 1, [
			{x: 100, y: 200, width: 300, height: 400, unit: 'pixel'},
		]);

		const box = panels.panelsCache[1]?.boxes[0];
		assert.ok(box);
		assert.deepEqual(box.box, [100, 200, 400, 600]);
		assert.equal(box.path, 'M 100 200 L 400 200 L 400 600 L 100 600 Z');

	});

	it('scales percent regions by image dimensions', async function() {

		await panels.getPanels('', 2, [
			{x: 10, y: 25, width: 50, height: 50, unit: 'percent'},
		]);

		const box = panels.panelsCache[2]?.boxes[0];
		assert.ok(box);
		assert.deepEqual(box.box, [80, 300, 480, 900]);
		assert.equal(box.path, 'M 80 300 L 480 300 L 480 900 L 80 900 Z');

	});

});

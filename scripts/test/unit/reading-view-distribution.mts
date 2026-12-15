import {describe, it} from 'node:test';
import assert from 'node:assert/strict';

const config = {readingManga: true, readingMangaReverseNavigation: false};

Object.assign(globalThis, {
	_config: config,
	reading: {
		items: [],
		manga: () => config.readingMangaReverseNavigation,
	},
});

const {default: Distribution} = await import('../../reading/view/distribution.mjs');

function createItem(index: number) {

	return {
		index,
		position: index,
		blank: false,
		folder: false,
		width: 1,
		height: 1,
		estimated: false,
		aspectRatio: 1,
		calculated: true,
		group: {},
		distribution: {},
	};

}

describe('Manga page distribution', function() {

	it('keeps spreads manga-oriented without reversing page navigation', function() {

		const distribution = new Distribution();
		const result = distribution.applyMangaReading([
			[createItem(1), createItem(2)],
			[createItem(3), createItem(4)],
		]);

		assert.deepEqual(result.map(group => group.map(item => item.index)), [[2, 1], [4, 3]]);

	});

	it('reverses spread order when manga navigation is enabled', function() {

		config.readingMangaReverseNavigation = true;

		const distribution = new Distribution();
		const result = distribution.applyMangaReading([
			[createItem(1), createItem(2)],
			[createItem(3), createItem(4)],
		]);

		assert.deepEqual(result.map(group => group.map(item => item.index)), [[4, 3], [2, 1]]);

	});

});

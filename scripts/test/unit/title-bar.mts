import {describe, it} from 'node:test';
import assert from 'node:assert';

Object.assign(globalThis, {
	handlebarsContext: {},
	document: {querySelector: () => null},
});

const {default: titleBar} = await import('../../title-bar.js');

describe('titleBar.clickSubMenu', function() {

	it('clicks the item whose indices the template rendered when an item before it is hidden', function() {

		const clicked: string[] = [];
		const item = (label: string, extra = {}) => ({label, click: () => clicked.push(label), ...extra});

		titleBar.setMenu([
			{
				label: 'View',
				submenu: [
					item('Reset zoom'),
					item('Zoom in'),
					item('Zoom in (hidden)', {visible: false}),
					item('Zoom out'),
					{type: 'separator'},
					item('Toggle full screen'),
				],
			},
		]);

		// The template renders an item's indices, assigned before hidden items are left out
		titleBar.clickSubMenu(0, 3);
		titleBar.clickSubMenu(0, 5);

		assert.deepStrictEqual(clicked, ['Zoom out', 'Toggle full screen']);

	});

	it('clicks an item of a nested submenu', function() {

		const clicked: string[] = [];

		titleBar.setMenu([
			{
				label: 'File',
				submenu: [
					{label: 'Hidden', visible: false},
					{label: 'Open recent', submenu: [{label: 'Comic', click: () => clicked.push('Comic')}]},
				],
			},
		]);

		titleBar.clickSubMenu(0, 1, 0);

		assert.deepStrictEqual(clicked, ['Comic']);

	});

});

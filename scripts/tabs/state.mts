import {History} from '@types';
import type {TabData} from '../tabs.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const reading: any;
declare const settings: any;

function get(history: History): any
{
	const current = history.current;

	let data = {};

	if(current.isComic)
	{
		data = reading.getTabState();
	}
	else
	{
		switch (current.page)
		{
			case 'settings':

				data = settings.getTabState();

				break;
		}
	}

	return data;
}

function set(tabData: TabData): void
{
	const {history, data} = tabData;
	const current = history.current;

	if(current.isComic)
	{
		reading.setTabState(data);
	}
	else
	{
		/*
		switch (current.page)
		{
			case 'settings':

				settings.setTabState(data);

				break;
		}
		*/
	}
}

function setFirst(tabData: TabData): void
{
	const {history, data, incognito = false} = tabData;
	const current = history.current;

	reading.setTabStateFirst(current.isComic ? data : false, incognito);

	if(current.isComic)
	{
		return;
	}
	else
	{
		switch (current.page)
		{
			case 'settings':

				settings.setTabStateFirst(data);

				break;
		}
	}
}

export default {
	get,
	set,
	setFirst,
};

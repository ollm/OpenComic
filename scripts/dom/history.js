var history = [],
	forwardHistory = [],
	current = false,
	root = {};

function add(page = {}, _clean = false)
{
	if(_clean)
		clean();

	if(page.root)
		root = page;

	history.push(page);
	current = page;
}

function update(page = {})
{
	history.pop();
	add(page);
}

function updateLastComic(path = false)
{
	const index = history.length - 1;
	const last = history[index];

	if(last && last.isComic && p.normalize(p.dirname(last.path)) === p.normalize(p.dirname(path)))
	{
		history[index].file = p.basename(path);
		history[index].path = path;
	}
}

function clean()
{
	history = [];
	current = false;
}

function cleanForwards()
{
	forwardHistory = [];
}

function cleanCurrent()
{
	history.pop();
}

async function goTo(goTo = false, animation = true)
{
	// if(!goTo) return;

	if(goTo.root)
	{
		if(goTo.page)
		{
			switch(goTo.page)
			{
				case 'language':
				case 'languages':
					dom.loadLanguagePage(animation);
					break;

				case 'theme':
				case 'themes':
					dom.loadThemePage(animation);
					break;

				case 'settings':
					dom.loadSettingsPage(animation);
					break;
			}

			return;
		}

		if(goTo.indexLabel && !goTo.recentlyOpened)
			dom.setIndexLabel(goTo.indexLabel);

		if(goTo.recentlyOpened)
			await recentlyOpened.load(animation);
		else
			await dom.loadIndexPage(animation, false);

		return;
	}
	else if(goTo)
	{
		dom.setIndexLabel(goTo.indexLabel);

		if(fileManager.simpleExists(goTo.path))
		{
			if(goTo.isComic)
				await dom.openComic(animation, goTo.path, goTo.mainPath, false, false);
			else
				await dom.loadIndexPage(animation, goTo.path, false, false, goTo.mainPath, false);
		}

		return;
	}

	await dom.loadIndexPage(animation, false);
}

function goBack()
{
	template.setHeaderDelay();

	const prev = history.pop();

	while(history.length > 0)
	{
		const target = history[history.length - 1];
		current = target || false;

		if(!target)
		{
			history.pop();
			continue;
		}

		if(target.root)
		{
			if(target.indexLabel && !target.recentlyOpened)
				dom.setIndexLabel(target.indexLabel);

			forwardHistory.push(prev);

			if(target.recentlyOpened)
				recentlyOpened.load(true);
			else
				dom.loadIndexPage(true, false);

			return;
		}

		if(fileManager.simpleExists(target.path))
		{
			dom.setIndexLabel(target.indexLabel);
			forwardHistory.push(prev);

			if(target.isComic)
				dom.openComic(true, target.path, target.mainPath, false, true);
			else
				dom.loadIndexPage(true, target.path, false, false, target.mainPath, true);

			return;
		}

		history.pop();
	}

	current = false;

	if(handlebarsContext?.page?.key !== 'index')
		dom.loadIndexPage(true);
}

var fromGoForwards = false;

function goForwards()
{
	template.setHeaderDelay();

	while(forwardHistory.length > 0)
	{
		const target = forwardHistory.pop();
		if(!fileManager.simpleExists(target.path)) continue;

		if(onReading)
			reading.progress.save();

		fromGoForwards = true;

		if(target.indexLabel)
			dom.setIndexLabel(target.indexLabel);

		if(target.isComic)
			dom.openComic(true, target.path, target.mainPath, false, false);
		else
			dom.loadIndexPage(true, target.path, false, false, target.mainPath, false, false, false, false, true);

		fromGoForwards = false;
		return;
	}
}

function serialize()
{
	return {
		history,
		forwardHistory,
		current,
		root,
	};
}

function load(data)
{
	history = data.history || [];
	forwardHistory = data.forwardHistory || [];
	current = data.current || false;
	root = data.root || {};
}

function status()
{
	return {
		history: history,
		forwardHistory: forwardHistory,
		current: current,
	};
}

module.exports = {
	add,
	update,
	updateLastComic,
	clean,
	cleanForwards,
	cleanCurrent,
	goTo,
	goBack,
	goForwards,
	status,
	serialize,
	load,
	current: function() {return current},
	root: function() {return root},
	fromGoForwards: function(){return fromGoForwards},
	get path() {return current.path},
	get mainPath() {return current.mainPath},
	get isComic() {return current.isComic},
};
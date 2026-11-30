function removeDiacritics(str)
{
	return str.normalize('NFKD').replace(/\p{Diacritic}/g, '');
}

function searchText(regexps, text)
{
	for(let i = 0, len = regexps.length; i < len; i++)
	{
		let regexp = regexps[i];

		if(!regexp.test(text))
			return false
	}

	return true;
}

var searchAbort = {}, searchAbortIndex = 0;

function abortAll()
{
	for(let key in searchAbort)
	{
		delete searchAbort[key];
	}
}

function isAborted(index)
{
	if(searchAbort[index])
		return false;
	else
		return true;
}

async function search(text)
{
	const isSettings = dom.currentPageIs('settings');

	if(!text)
	{
		if(isSettings)
		{
			settings.search.clean(false);
		}
		else if(filterCurrentPage)
		{			
			dom.queryAll('.content-view-module > div, .content-view-list > div, .boxes').css({display: ''});

			dom.scroll.useTempIndex(false);
			dom.scroll.check();
		}

		showRecentlySearched();

		return;
	}

	if(fileManager.isOpds(dom.history.path))
	{
		setResults([]);

		return;
	}

	if(isSettings)
	{
		if(filterCurrentPage)
			settings.search.filter(text);
		else
			settings.search.search(text);

		return;
	}

	abortAll();

	const index = searchAbortIndex++;
	searchAbort[index] = 1;

	let search = removeDiacritics(text).split(' ');
	let regexps = [];

	for(let i = 0, len = search.length; i < len; i++)
	{
		let regexp = new RegExp(pregQuote(search[i].trim()), 'i');
		regexps.push(regexp);
	}

	let matchesName = [];
	let matchesPath = [];

	let numName = 0;
	let numPath = 0;
	let firstIndex = true;

	toBreak:
	for(let i = 0, len = files.length; i < len; i++)
	{
		let group = files[i];

		if(group.files === false && !filterCurrentPage)
		{
			if(firstIndex)
				showLoading();

			firstIndex = false;

			files[i].files = await _indexFiles(group.file, group.mainPath, true);
		}

		if(isAborted(index)) return;

		for(let i2 = 0, len2 = group.files.length; i2 < len2; i2++)
		{
			let file = group.files[i2];

			if(searchText(regexps, file._name))
			{
				matchesName.push(file);
				numName++;
			}
			else if(numPath < 20 && searchText(regexps, file._path))
			{
				file.matchPath = true;
				matchesPath.push(file);
				numPath++;
			}

			if(numName > 20 && !filterCurrentPage)
				break toBreak;
		}
	}

	let matches = [...matchesName, ...matchesPath];

	if(isAborted(index)) return;

	if(filterCurrentPage)
	{
		let indexs = {};

		for(let i = 0, len = matches.length; i < len; i++)
		{
			indexs[matches[i].index] = matches[i];
		}

		let contentRight = template._contentRight();
		let elements = contentRight.querySelectorAll('div:not(.box-content) > .content-view-module > div, div:not(.box-content) > .content-view-list > div');

		dom.scroll.useTempIndex(true, true);
		let tempIndex = 0;

		for(let i = 0, len = elements.length; i < len; i++)
		{
			const element = elements[i];
			const data = indexs[i];

			if(data)
				element.style.display = '';
			else
				element.style.display = 'none';

			if(data)
			{
				dom.scroll.setStatusIndex(data.index, {
					tempIndex,
				});

				tempIndex++;
			}
		}

		dom.scroll.check();

		dom.queryAll('.boxes').css({display: 'none'});

		setResults([]);
	}
	else
	{
		cache.cleanQueue();
		cache.stopQueue();

		let totalResults = 0;

		let results = [];

		let len = matches.length;

		if(len > 0)
		{
			let images = [];

			for(let i = 0; i < len; i++)
			{
				let file = matches[i];

				if(!file.folder && !file.compressed)
				{
					let sha = sha1(file.path);
					matches[i].sha = sha;

					images.push(matches[i]);
				}

			}

			let thumbnails = cache.returnThumbnailsImages(images, function(data){

				dom.addImageToDom(data.sha, data.path);

			}, fileManager.file(false, {cacheServer: true}));

			for(let i = 0, len = matches.length; i < len; i++)
			{
				let file = matches[i];

				let click = '';
				let image = {};

				if(file.folder || file.compressed)
				{
					click = 'dom.loadIndexPage(true, \''+escapeQuotes(escapeBackSlash(file.path), 'simples')+'\', false, false, \''+escapeQuotes(escapeBackSlash(file.mainPath), 'simples')+'\', false, true)';
				}
				else
				{
					let thumbnail = thumbnails[file.sha];

					image.sha = file.sha;
					image.thumbnail = (thumbnail.cache) ? thumbnail.path : '';

					click = 'dom.openComic(true, \''+escapeQuotes(escapeBackSlash(file.path), 'simples')+'\', \''+escapeQuotes(escapeBackSlash(file.mainPath), 'simples')+'\')';
				}

				let text = file.matchPath ? file.path.replace(new RegExp('^\s*'+pregQuote(file.mainPath)+pregQuote(p.sep)+'?'), '') : file.name;

				results.push({
					icon: file.compressed ? 'folder_zip' : (file.folder ? 'folder' : ''),
					image: image,
					text: text,
					click: 'dom.search.saveRecentlySearched(); dom.search.hide(); '+click,
				});

				totalResults++;

				if(totalResults > 20)
					break;
			}
		}

		if(isAborted(index)) return;

		setResults(results);
		cache.resumeQueue();
	}
}

function searchClick(event)
{
	if(!showed) return;

	if(!event.target.closest('.search-bar, .button-search, #global-input-menu'))
	{
		if(filterCurrentPage)
		{
			let gamepadItem = event.target.closest('.gamepad-item');

			if((!gamepadItem || !gamepadItem.closest('.content-right')))
				dom.queryAll('.content-view-module > div, .content-view-list > div, .boxes').css({display: ''});
			else
				saveRecentlySearched();

			dom.scroll.useTempIndex(false);
			dom.scroll.check();
		}

		hide(true);
	}
}

var fromFillInput = false;

function keyup(event)
{
	const text = this.value;
	const isSettings = dom.currentPageIs('settings');

	if(isSettings && event.keyCode == 13)
	{
		settings.search.next();
	}
	else if(event.keyCode != 37 && event.keyCode != 38 && event.keyCode != 39 && event.keyCode != 40 && event.keyCode != 13)
	{
		search(text);
	}
	else if(text && filterCurrentPage && (event.keyCode == 13 || event.keyCode == 40) && !fromFillInput)
	{
		if(fileManager.isOpds(dom.history.path))
			opds.search.request(text);

		hide(true);
		saveRecentlySearched();

		gamepad.updateBrowsableItems('search', true);
	}

	fromFillInput = false;
}

function showRecentlySearched()
{
	const isSettings = dom.currentPageIs('settings');
	const recentlySearchedKey = isSettings ? 'settings' : 'browse';

	if(isSettings)
	{
		setResults([]);
		return;
	}

	const recentlySearched = storage.get('recentlySearched');
	const list = recentlySearched[recentlySearchedKey] || [];

	const results = [];

	for(const text of list)
	{
		results.push({
			icon: 'history',
			text: text,
			click: 'dom.search.fillInput(\''+escapeQuotes(escapeBackSlash(text), 'simples')+'\')',
		});
	}

	setResults(results);
}

function showLoading()
{
	const searchBarResults = document.querySelector('.search-bar-results');

	searchBarResults.innerHTML = template.load('loading.html');
	searchBarResults.classList.add('active');

	if(+searchBarResults.dataset.height < 200)
	{
		const height = 200;
		searchBarResults.style.height = height+'px';
		searchBarResults.dataset.height = height;
	}
}

function saveRecentlySearched()
{
	let input = document.querySelector('.search-bar > div input');
	let text = input.value;

	if(!text.trim()) return;

	const isSettings = dom.currentPageIs('settings');
	const recentlySearchedKey = isSettings ? 'settings' : 'browse';

	const recentlySearched = storage.get('recentlySearched');
	let list = recentlySearched[recentlySearchedKey] || [];

	list = list.filter((_text) => _text !== text);
	list.unshift(text);
	list = list.slice(0, 30);

	recentlySearched[recentlySearchedKey] = list; 
	storage.set('recentlySearched', recentlySearched);
}

var updateBrowsableItemsST = false;

function setResults(results)
{
	clearTimeout(updateBrowsableItemsST);

	handlebarsContext.searchResults = results;

	let len = results.length;

	let searchBarResults = document.querySelector('.search-bar-results');

	let height = (len * 56);

	if(height > window.innerHeight - 136 - titleBar.height())
		height = window.innerHeight - 136 - titleBar.height();

	searchBarResults.style.height = height+'px';
	searchBarResults.innerHTML = template.load('search.results.html');
	searchBarResults.dataset.height = height;

	if(len > 0)
		searchBarResults.classList.add('active');
	else
		searchBarResults.classList.remove('active');

	if(document.querySelector('.search-bar.active'))
	{
		updateBrowsableItemsST = setTimeout(function(){

			gamepad.updateBrowsableItems('search', true);

		}, 300);
	}
}

var files = [], filesHas = {};

async function _indexFiles(file, mainPath, first = false)
{
	let files = [];

	return new Promise(async function(resolve) {

		if(!filesHas[file.path])
		{
			filesHas[file.path] = true;

			if(!first)
			{
				files.push({
					name: file.name,
					_name: removeDiacritics(file.name),
					path: file.path,
					_path: removeDiacritics(file.path.replace(new RegExp('^\s*'+pregQuote(file.mainPath)), '')),
					mainPath: mainPath,
					folder: file.folder,
					compressed: file.compressed,
				});
			}

			if(file.folder || file.compressed)
			{
				let _files;

				if(file.files)
				{
					_files = fileManager.filtered(file.files);
				}
				else
				{
					let _file = fileManager.file(file.path, {cacheServer: true});

					try
					{
						_files = await _file.read({sha: false, sort: false});
					}
					catch(error)
					{
						console.error(error);

						if(!macosMAS)
							throw new Error(error);
					}

					_file.destroy();
				}

				let promises = [];

				for(let i = 0, len = _files.length; i < len; i++)
				{
					let _file = _files[i];
					promises.push(_indexFiles(_file, mainPath));

					if(promises.length > 4 || i + 1 === len)
					{
						const results = await Promise.all(promises);

						for(let i = 0, len = results.length; i < len; i++)
						{
							files = files.concat(results[i]);
						}

						promises = [];
					}
				}

				resolve(files);
			}
			else
			{
				resolve(files);
			}
		}
		else
		{
			resolve(files);
		}

	});
}

async function indexFiles()
{
	let currentFiles = handlebarsContext.comics;

	files = [{
		file: false,
		mainPath: false,
		files: [],
	}];
	filesHas = {};

	const _files = [];

	for(let i = 0, len = currentFiles.length; i < len; i++)
	{
		let file = currentFiles[i];

		files.push({
			file: file,
			mainPath: file.mainPath,
			files: false,
		});

		_files.push({
			name: file.name,
			_name: removeDiacritics(file.name),
			path: file.path,
			_path: removeDiacritics(file.path.replace(new RegExp('^\s*'+pregQuote(file.mainPath)), '')),
			mainPath: file.mainPath,
			folder: file.folder,
			compressed: file.compressed,
		});
	}

	files[0].files = _files;
}

async function indexFilesDom()
{
	if(fileManager.isOpds(dom.history.path))
		return;

	let currentFiles = handlebarsContext.comics;

	let _files = [];

	for(let i = 0, len = currentFiles.length; i < len; i++)
	{
		let file = currentFiles[i];

		_files.push({
			index: i,
			_name: removeDiacritics(file.name),
			_path: '',
		});
	}

	files = [{
		path: 'dom',
		path: 'dom',
		files: _files,
	}];
}

var showed = false, filterCurrentPage = false;

function showHide(_filterCurrentPage = false)
{
	const inBrowse = dom.currentPageIs('browse');
	const inSettings = dom.currentPageIs('settings');

	if(!inBrowse && !inSettings)
		return;

	if(showed) return hide();

	clearTimeout(updateBrowsableItemsST);
	clearTimeout(hideST);

	let searchBarResults = document.querySelector('.search-bar-results');
	let height = +searchBarResults.dataset.height;

	if(height > window.innerHeight - 136 - titleBar.height())
	{
		height = window.innerHeight - 136 - titleBar.height();
		searchBarResults.style.height = height+'px';
	}

	filterCurrentPage = _filterCurrentPage;

	let search = document.querySelector('.search-bar');
	search.classList.remove('disable');
	search.classList.add('active');

	let input = document.querySelector('.search-bar > div input');
	input.value = '';
	input.focus();

	updateBrowsableItemsST = setTimeout(function(){

		gamepad.updateBrowsableItems('search', true);

	}, 300);

	if(filterCurrentPage || inSettings)
	{
		if(!inSettings) indexFilesDom();
		document.querySelector('.search-bar > span').style.display = 'none';
	}
	else
	{
		if(!inSettings) indexFiles();
		document.querySelector('.search-bar > span').style.display = '';
	}

	if(inSettings)
	{
		settings.search.index();
	}

	app.event(window, 'click', searchClick, {capture: true});

	showed = true;
}

let hideST = false;

async function hide(fromSearchClick = false)
{
	const inBrowse = dom.currentPageIs('browse');
	const inSettings = dom.currentPageIs('settings');

	if(!showed) return;

	abortAll();

	clearTimeout(updateBrowsableItemsST);
	clearTimeout(hideST);

	let search = document.querySelector('.search-bar');
	search.classList.remove('active');
	search.classList.add('disable');

	let input = document.querySelector('.search-bar > div input');
	input.blur();

	app.eventOff(window, 'click', searchClick, {capture: true});

	if(filterCurrentPage && !fromSearchClick && !inSettings)
	{
		dom.queryAll('.content-view-module > div, .content-view-list > div, .boxes').css({display: ''});

		dom.scroll.useTempIndex(false);
		dom.scroll.check();
	}

	hideST = setTimeout(showRecentlySearched, 500);

	showed = false;
	files = [];
	filesHas = {};

	if(inSettings)
	{
		saveRecentlySearched();
		settings.search.clean();
	}
}

function fillInput(text)
{
	fromFillInput = true;

	let input = document.querySelector('.search-bar > div input');
	input.value = text;

	search(text);

	if(fileManager.isOpds(dom.history.path))
	{
		opds.search.request(text);

		hide(true);
		saveRecentlySearched();

		gamepad.updateBrowsableItems('search', true);
	}
}

module.exports = {
	showHide: showHide,
	keyup: keyup,
	hide: hide,
	fillInput: fillInput,
	saveRecentlySearched: saveRecentlySearched,
	removeDiacritics: removeDiacritics,
	searchText: searchText,
	files: function(){return files},
	start: function(){

		hideST = setTimeout(showRecentlySearched, 500);

	},
};
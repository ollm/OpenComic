const macros = require(p.join(appDir, '.dist/settings/macros.mjs')).default,
	search = require(p.join(appDir, '.dist/settings/search.mjs')).default;

function start()
{
	const configInit = storage.get('configInit');

	handlebarsContext.readingImageInterpolationMethodDownscaling = getInterpolationMethodName(config.readingImageInterpolationMethodDownscaling);
	handlebarsContext.readingImageInterpolationMethodUpscaling = getInterpolationMethodName(config.readingImageInterpolationMethodUpscaling);
	handlebarsContext.readingColorProfile = getColorProfileName(configInit.forceColorProfile);
	handlebarsContext.openingBehaviorFolder = getOpeningBehaviorName(config.openingBehaviorFolder);
	handlebarsContext.openingBehaviorFile = getOpeningBehaviorName(config.openingBehaviorFile);
	handlebarsContext.turnPagesWithMouseWheelShortcut = getTurnPagesWithMouseWheelShortcut();
	handlebarsContext.saveImageFolder = relative.resolve(config.saveImageFolder);
	handlebarsContext.downloadOpdsFolder = relative.resolve(config.downloadOpdsFolder);
	handlebarsContext.customCacheAndTmpFolder = relative.resolve(config.customCacheAndTmpFolder);
	handlebarsContext.customModelsFolder = relative.resolve(config.readingCustomModelsFolder);
	handlebarsContext.customModelsDescription = hb.compile(language.settings.ai.customModelsFolderDescription)({linkStart: '<a href="https://opencomic.app/docs/guides/settings/custom-models/" target="_blank">', linkEnd: '</a>'});
	handlebarsContext.settingsTab = activeTab || 'general';
	handlebarsContext.nightly = nightly;
	activeTab = false;
}

function startSecond()
{
	generateShortcutsTable();

	updateMasterFolders();
	updateServers();
	updateIgnoreFilesRegex();

	getStorageSize();

	events.events();
}

async function getStorageSize()
{
	// Cache size
	let cacheSize = await fileManager.dirSize(cache.folder);

	cacheSize = cacheSize / 1000 / 1000;

	if(cacheSize > 1000)
		cacheSize = app.round(cacheSize / 1000, 1)+'GB';
	else
		cacheSize = app.round(cacheSize, 1)+'MB';

	dom.queryAll('.cacheSize').html('&nbsp;('+cacheSize+')');

	// Temp size
	let tmpSize = await fileManager.dirSize(tempFolder);

	tmpSize = tmpSize / 1000 / 1000;

	if(tmpSize > 1000)
		tmpSize = app.round(tmpSize / 1000, 1)+'GB';
	else
		tmpSize = app.round(tmpSize, 1)+'MB';

	dom.queryAll('.temporaryFilesSize').html('&nbsp;('+tmpSize+')');
}

async function clearCache()
{
	storage.set('cache', {});
	// storage.set('readingPages', {});
	storage.set('cacheFolderThumbnails', {});
	await fse.emptyDir(cache.folder);
	cache.flushJsonMemory();

	getStorageSize();
}

function removeTemporaryFiles(onClose = false)
{
	try
	{
		storage.set('tmpUsage', {});
		fse.emptyDirSync(tempFolder);
	}
	catch(error)
	{
		console.error(error);
	}

	if(!onClose)
		getStorageSize();
}

function removeUnreferencedTemporaryFiles(tmpUsage, dir, first = true)
{
	let files = fs.readdirSync(dir, {withFileTypes: true});
	let empty = true;

	for(let i = 0, len = files.length; i < len; i++)
	{
		let file = files[i];
		let path = p.join(dir, file.name);

		if(file.isDirectory())
		{
			let _empty = removeUnreferencedTemporaryFiles(tmpUsage, path, false);

			if(!_empty)
				empty = false;
		}
		else if(file.isFile())
		{
			if(!/opencomic[a-z0-9_-]*\.txt$/iu.test(path))
			{
				if(!tmpUsage[path])
					fs.unlinkSync(path);
				else
					empty = false;
			}
		}
	}

	if(empty && !first)
		fs.rmSync(dir, {recursive: true})

	return empty;
}

function removeTemporaryPath(path)
{
	let size = 0;

	if(fs.existsSync(path))
	{
		if(fs.statSync(path).isDirectory())
		{
			size = fileManager.dirSizeSync(path);
			fs.rmSync(path, {recursive: true});
		}
		else
		{
			size = fs.statSync(path).size;
			fs.unlinkSync(path);
		}
	}

	return size;
}

let purgeTemporaryFilesCount = 0;

function purgeTemporaryFilesEveryTimes(times = 10)
{
	purgeTemporaryFilesCount++;

	if(purgeTemporaryFilesCount >= times)
	{
		purgeTemporaryFilesCount = 0;
		purgeTemporaryFiles(false, true);
	}
}

function purgeTemporaryFiles(tmpMaxSize = false, onlyExedeMaxSize = false)
{
	tmpMaxSize = tmpMaxSize || config.tmpMaxSize;

	const aiModelsPath = p.join(tempFolder, 'ai-models');

	try
	{
		if(tmpMaxSize == 0)
		{
			settings.removeTemporaryFiles(true);
		}
		else
		{
			let time = app.time();
			let tmpUsage = storage.get('tmpUsage') || {};

			tmpMaxSize = tmpMaxSize * 1000 * 1000 * 1000;
			let tmpMaxOld = config.tmpMaxOld * 60 * 60 * 24;

			let dataArray = [];

			// Remove not usage files
			if(!onlyExedeMaxSize)
			{
				for(let path in tmpUsage)
				{
					if(time - tmpUsage[path].lastAccess > tmpMaxOld)
					{
						if(fs.existsSync(path))
							fs.unlinkSync(path);

						delete tmpUsage[path];
					}
					else
					{
						dataArray.push({
							path: path,
							lastAccess: tmpUsage[path].lastAccess,
						});
					}
				}
			}

			// Remove unreferenced files
			if(!onlyExedeMaxSize)
				removeUnreferencedTemporaryFiles(tmpUsage, tempFolder, true);

			// Remove if exede tmp max size
			let tmpSize = fileManager.dirSizeSync(tempFolder);

			if(tmpSize > tmpMaxSize)
			{
				let tmpMaxSizeMargin = tmpMaxSize * 0.8; // Remove 20% if tmp exceeds maximum size to avoid running this every time

				dataArray.sort(function(a, b) {

					if(a.lastAccess === b.lastAccess)
						return 0;

					return a.lastAccess > b.lastAccess ? 1 : -1;

				});

				for(let i = 0, len = dataArray.length; i < len; i++)
				{
					let path = dataArray[i].path;

					if(path.startsWith(aiModelsPath)) // Ignore AI models, only delete if exeds tmpMaxOld
						continue;

					delete tmpUsage[path];

					let size = removeTemporaryPath(path);

					tmpSize -= size;

					if(tmpSize < tmpMaxSizeMargin)
						break;
				}
			}

			storage.set('tmpUsage', tmpUsage);
		}
	}
	catch(error)
	{
		console.error(error);
	}
}

function addMasterFolder()
{
	let dialog = electronRemote.dialog;

	dialog.showOpenDialog({properties: ['openDirectory', 'createDirectory'], filters: [{name: language.settings.masterFolders.folder}], securityScopedBookmarks: macosMAS}).then(async function (files) {

		fileManager.macosSecurityScopedBookmarks(files);

		if(files.filePaths && files.filePaths[0])
		{
			let folder = relative.path(files.filePaths[0]);
			let masterFolders = storage.get('masterFolders');

			if(!inArray(folder, masterFolders))
			{
				masterFolders.push(folder);
				storage.set('masterFolders', masterFolders);

				updateMasterFolders();
				dom.loadIndexContentLeft(true);
			}
		}

	});
}

function removeMasterFolder(key)
{
	let masterFolders = storage.get('masterFolders');

	if(masterFolders[key])
	{
		masterFolders.splice(key, 1);
		dom.labels.deleteFromSortAndView('masterFolder', key);
		storage.set('masterFolders', masterFolders);

		updateMasterFolders();
		dom.loadIndexContentLeft(true);
	}
}

function updateMasterFolders()
{
	let masterFolders = storage.get('masterFolders');
	handlebarsContext.masterFolders = masterFolders.map(path => ({path: relative.resolve(path), hasLabels: dom.labels.has(path)}));

	let contentRight = template._contentRight();

	let empty = contentRight.querySelector('.settings-master-folders-empty');
	let list = contentRight.querySelector('.settings-master-folders-list');

	if(masterFolders.length)
	{
		empty.style.display = 'none';
		list.style.display = '';
	}
	else
	{
		empty.style.display = '';
		list.style.display = 'none';
	}

	list.innerHTML = template.load('settings.content.right.master.folders.list.html');
}

async function getServerInputValues()
{
	let name = document.querySelector('.input-name').value;
	let path = document.querySelector('.input-path').value;
	let user = document.querySelector('.input-user').value;
	let pass = document.querySelector('.input-pass').value;
	let domain = document.querySelector('.input-domain').value;
	let showOnLibrary = !!+document.querySelector('.input-show-on-library').dataset.value;
	let filesInSubfolders = !!+document.querySelector('.input-files-in-subfolders').dataset.value;

	return {
		name: name,
		path: path,
		user: user,
		pass: await storage.safe.encrypt(pass),
		domain: domain,
		showOnLibrary: showOnLibrary,
		filesInSubfolders: filesInSubfolders,
	};
}

function serverValidateData(server)
{
	let name = server.name;
	let path = /^((?:smb|ftp|ftps|scp|sftp|ssh|s3|webdavs?|opdsfs?)\:\/\/?[^\/\\]+\/[^\/\\]+)/.test(server.path);

	dom.query('.input-name').parents('.input').class(!name, 'error');
	dom.query('.input-path').parents('.input').class(!path, 'error');

	return (name && path) ? true : false;
}

async function addServer(save = false)
{
	if(save)
	{		
		let server = await getServerInputValues();
		if(!serverValidateData(server)) return;

		let servers = storage.get('servers');

		let exists = false;

		for(let i = 0, len = servers.length; i < len; i++)
		{
			if(servers[i].name == server.name)
			{
				exists = true;
				break;
			}
		}

		if(!exists)
		{
			events.closeDialog();

			servers.push(server);
			storage.set('servers', servers);

			updateServers();
			dom.loadIndexContentLeft(true);
		}
		else
		{
			events.snackbar({
				key: 'labelExists',
				text: language.settings.servers.serverNameExists,
				duration: 6,
				update: true,
				buttons: [
					{
						text: language.buttons.dismiss,
						function: 'events.closeSnackbar();',
					},
				],
			});
		}
	}
	else
	{
		handlebarsContext.server = false;

		events.dialog({
			header: language.settings.servers.main,
			width: 600,
			height: false,
			content: template.load('dialog.servers.add.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'settings.addServer(true);',
				}
			],
		});

		events.eventSwitch();
		events.eventInput();
	}
}

async function editServer(key, save = false)
{
	if(save)
	{
		let server = await getServerInputValues();
		if(!serverValidateData(server)) return;

		let servers = storage.get('servers');
		let _server = servers[key];

		let exists = false;

		for(let i = 0, len = servers.length; i < len; i++)
		{
			if(servers[i].name == server.name)
			{
				exists = true;
				break;
			}
		}

		if(!exists || _server.name === server.name)
		{
			events.closeDialog();

			servers[key] = server;
			storage.set('servers', servers);

			updateServers();
			dom.loadIndexContentLeft(true);
		}
		else
		{
			events.snackbar({
				key: 'labelExists',
				text: language.settings.servers.serverNameExists,
				duration: 6,
				update: true,
				buttons: [
					{
						text: language.buttons.dismiss,
						function: 'events.closeSnackbar();',
					},
				],
			});
		}
	}
	else
	{
		let servers = storage.get('servers');
		handlebarsContext.server = servers[key];
		handlebarsContext.server.pass = await storage.safe.decrypt(servers[key].pass);

		events.dialog({
			header: language.settings.servers.main,
			width: 600,
			height: false,
			content: template.load('dialog.servers.add.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'settings.editServer('+key+', true);',
				}
			],
		});

		events.eventSwitch();
		events.eventInput();
	}
}

function removeServer(key, confirm = false)
{
	if(confirm)
	{
		let servers = storage.get('servers');

		servers.splice(key, 1);
		storage.set('servers', servers);

		dom.labels.deleteFromSortAndView('server', key);

		updateServers();
		dom.loadIndexContentLeft(true);
	}
	else
	{
		events.dialog({
			header: language.settings.servers.deleteServer,
			width: 400,
			height: false,
			content: language.settings.servers.confirmDelete,
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.delete,
					function: 'events.closeDialog(); settings.removeServer('+key+', true);',
				}
			],
		});
	}
}

function validRegex(pattern)
{
	try
	{
		const ignore = fileManager.ignoreFilesRegex([pattern], true);
		ignore.test('Test if Regex is valid');
	}
	catch(error)
	{
		console.error(error);

		events.snackbar({
			key: 'invalidRegex',
			text: language.settings.navigation.ignoreFilesRegex.invalidRegex,
			duration: 6,
			update: true,
			buttons: [
				{
					text: language.buttons.dismiss,
					function: 'events.closeSnackbar();',
				},
			],
		});

		return false;
	}

	return true;
}

function addIgnoreFilesRegex(save = false)
{
	if(save)
	{		
		const pattern = document.querySelector('.input-pattern').value;

		if(validRegex(pattern))
		{
			events.closeDialog();

			config.ignoreFilesRegex.push(pattern);
			settings.set('ignoreFilesRegex', config.ignoreFilesRegex);

			updateIgnoreFilesRegex();
			fileManager.ignoreFilesRegex(false, true);
		}
	}
	else
	{
		handlebarsContext.ignoreFilesRegex = '';

		events.dialog({
			header: language.settings.navigation.ignoreFilesRegex.dialogTitle,
			width: 600,
			height: false,
			content: template.load('dialog.ignore.files.regex.add.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'settings.addIgnoreFilesRegex(true);',
				}
			],
		});

		events.eventSwitch();
		events.eventInput();
	}
}

function editIgnoreFilesRegex(key, save = false)
{
	if(save)
	{		
		const pattern = document.querySelector('.input-pattern').value;

		if(validRegex(pattern))
		{
			events.closeDialog();

			config.ignoreFilesRegex[key] = pattern;
			settings.set('ignoreFilesRegex', config.ignoreFilesRegex);

			updateIgnoreFilesRegex();
			fileManager.ignoreFilesRegex(false, true);
		}
	}
	else
	{
		handlebarsContext.ignoreFilesRegex = config.ignoreFilesRegex[key];

		events.dialog({
			header: language.settings.navigation.ignoreFilesRegex.dialogTitle,
			width: 600,
			height: false,
			content: template.load('dialog.ignore.files.regex.add.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'settings.editIgnoreFilesRegex('+key+', true);',
				}
			],
		});

		events.eventSwitch();
		events.eventInput();
	}
}

function removeIgnoreFilesRegex(key)
{
	if(config.ignoreFilesRegex[key])
	{
		config.ignoreFilesRegex.splice(key, 1);
		settings.set('ignoreFilesRegex', config.ignoreFilesRegex);

		updateIgnoreFilesRegex();
		fileManager.ignoreFilesRegex(false, true);
	}
}

function updateIgnoreFilesRegex()
{
	const contentRight = template._contentRight();

	const empty = contentRight.querySelector('.settings-ignore-files-empty');
	const list = contentRight.querySelector('.settings-ignore-files-list');

	if(config.ignoreFilesRegex?.length)
	{
		empty.style.display = 'none';
		list.style.display = '';
	}
	else
	{
		empty.style.display = '';
		list.style.display = 'none';
	}

	list.innerHTML = template.load('settings.content.right.ignore.files.list.html');
}

function showOnLibrary(value = 0)
{
	document.querySelector('.input-show-on-library').dataset.value = value;

	const filesInSubfolders = document.querySelector('.files-in-subfolders');

	if(value)
		filesInSubfolders.classList.remove('disable-pointer');
	else
		filesInSubfolders.classList.add('disable-pointer');
}

function filesInSubfolders(value = 0)
{
	document.querySelector('.input-files-in-subfolders').dataset.value = value;
}

function updateServers()
{
	let servers = storage.get('servers');
	handlebarsContext.settingsServers = servers;

	let contentRight = template._contentRight();

	let empty = contentRight.querySelector('.settings-servers-empty');
	let list = contentRight.querySelector('.settings-servers-list');

	if(!isEmpty(servers))
	{
		empty.style.display = 'none';
		list.style.display = '';
	}
	else
	{
		empty.style.display = '';
		list.style.display = 'none';
	}

	list.innerHTML = template.load('settings.content.right.servers.list.html');
}

function getTurnPagesWithMouseWheelShortcut()
{
	const list = shortcuts.shortcuts().reading.shortcuts;

	if((list.MouseUp === 'prev' && list.MouseDown === 'next') || (list.MouseUp === 'next' && list.MouseDown === 'prev'))
		return true;

	return false;
}

function setTurnPagesWithMouseWheelShortcut(active, generate = true)
{
	if(active)
	{
		shortcuts.change('reading', 'prev', '', 'MouseUp');
		shortcuts.change('reading', 'next', '', 'MouseDown');
 	}
	else
	{
		shortcuts.change('reading', 'prev', 'MouseUp', '');
		shortcuts.change('reading', 'next', 'MouseDown', '');
 	}

 	if(generate)
 	{
		generateShortcutsTable(gamepad.currentHighlightItem());
		events.events();
 	}
}

function generateShortcutsTable(highlightItem = false)
{
	let list = shortcuts.shortcuts();

	// Keyboard
	let keys = {};

	for(let key in list.reading.shortcuts)
	{
		let action = list.reading.shortcuts[key];

		if(!keys[action]) keys[action] = [];
		keys[action].push(key);
	}

	// Gamepad
	let buttons = {};

	for(let button in list.reading.gamepad)
	{
		let action = list.reading.gamepad[button];

		if(!buttons[action]) buttons[action] = [];
		buttons[action].push(button);
	}

	// actionsGroups
	let actionsGroups = [];

	for(let key in list.reading.actionsGroups)
	{
		const group = list.reading.actionsGroups[key];
		const actions = [];

		for(let key2 in group.items)
		{
			let action = group.items[key2];
			let data = list.reading.actions[action];

			let _keys = keys[action] || {};
			let _buttons = buttons[action] || {};

			let shortcut = {
				action: action,
				name: data.name,
				key1: _keys[0] || '',
				key2: _keys[1] || '',
				key3: _keys[2] || '',
				key4: _keys[3] || '',
				key5: _keys[4] || '',
				gamepad1: (_buttons[0] || '').toLowerCase(),
				gamepad1_: _buttons[0] || '',
				gamepad2: (_buttons[1] || '').toLowerCase(),
				gamepad2_: _buttons[1] || '',
			};

			actions.push(shortcut);
		}

		actionsGroups.push({
			name: group.name,
			macro: group.macro,
			shortcuts: actions,
		});
	}

	handlebarsContext.shortcutsGroups = actionsGroups;
	// handlebarsContext.shortcutsGroups = false;

	let actions = [];

	for(let key in list.reading.actionsOrder)
	{
		let action = list.reading.actionsOrder[key];
		let data = list.reading.actions[action];

		let _keys = keys[action] || {};
		let _buttons = buttons[action] || {};

		let shortcut = {
			action: action,
			name: data.name,
			key1: _keys[0] || '',
			key2: _keys[1] || '',
			key3: _keys[2] || '',
			key4: _keys[3] || '',
			key5: _keys[4] || '',
			gamepad1: (_buttons[0] || '').toLowerCase(),
			gamepad1_: _buttons[0] || '',
			gamepad2: (_buttons[1] || '').toLowerCase(),
			gamepad2_: _buttons[1] || '',
		};

		actions.push(shortcut);
	}

	handlebarsContext.shortcuts = actions;

	let table = template._contentRight().querySelector('.settings-shortcuts-table');
	table.innerHTML = template.load('settings.content.right.shortcuts.html');

	gamepad.updateBrowsableItems('settings', false, !(highlightItem !== false));
	if(highlightItem !== false) gamepad.highlightItem(highlightItem);

	generateTapZonesTable(list);
}

var recording = false;

function changeShortcut(action, current, This)
{
	if(recording) return;

	recording = true;

	dom.this(template._contentRight()).find('table tbody td').removeClass('active');
	This.classList.add('active');

	shortcuts.record(function(shortcut) {

		shortcuts.change('reading', action, current, shortcut);

		generateShortcutsTable(gamepad.currentHighlightItem());

		events.events();

		setTimeout(function(){recording = false}, 100);

	});
}

function removeShortcut(action, current)
{
	shortcuts.change('reading', action, current, '');

	generateShortcutsTable(gamepad.currentHighlightItem());

	events.events();
}

function changeButton(action, current, This)
{
	if(recording) return;

	recording = true;

	dom.this(template._contentRight()).find('table tbody td').removeClass('active');
	This.classList.add('active');

	shortcuts.record(function(shortcut){

		gamepad.reset('record');

		This.classList.remove('active');

		events.snackbar({
			key: 'useGamepad',
			text: language.settings.shortcuts.useGamepad,
			duration: 6,
			update: true,
			buttons: [
				{
					text: language.buttons.dismiss,
					function: 'events.closeSnackbar();',
				},
			],
		});

		setTimeout(function(){recording = false}, 100);

	});

	gamepad.setButtonEvent('record', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], function(key, button){

		gamepad.reset('record');
		shortcuts.stopRecord();

		shortcuts.changeGamepad('reading', action, current, gamepad.buttonName(key));

		generateShortcutsTable(gamepad.currentHighlightItem());

		setTimeout(function(){recording = false}, 100);

	});
}

function removeButton(action, current)
{
	shortcuts.changeGamepad('reading', action, current, '');

	generateShortcutsTable(gamepad.currentHighlightItem());
}

function restoreShortcuts()
{
	shortcuts.restoreDefaults();

	generateShortcutsTable(gamepad.currentHighlightItem());

	events.events();
}

function generateTapZonesTable(list)
{
	const tapZones = app.copy(list.reading.tapZones);

	for(let vertical in tapZones)
	{
		for(let horizontal in tapZones[vertical])
		{
			for(let button in tapZones[vertical][horizontal])
			{
				const action = tapZones[vertical][horizontal][button];
				tapZones[vertical][horizontal][button] = list.reading.actions[action].name;
			}
		}
	}

	handlebarsContext.tapZones = tapZones;

	let table = template._contentRight().querySelector('.settings-tap-zones-table');
	table.innerHTML = template.load('settings.content.right.tap.zones.html');
}

var currentTapZone = {};

function changeTapZone(y, x, This)
{
	const list = shortcuts.shortcuts();

	const vertical = ['top', 'center', 'bottom'][y];
	const horizontal = ['left', 'center', 'right'][x];

	const tapZone = app.copy(list.reading.tapZones[vertical][horizontal]);

	for(let button in tapZone)
	{
		const action = tapZone[button];

		tapZone[button] = {
			button: button,
			name: list.reading.actions[action].name.replace(/\<br\s*\/?\>/, ' | '),
			action: action,
		};
	}

	currentTapZone = {
		this: This,
		vertical: vertical,
		horizontal: horizontal,
		tapZone: tapZone,
	};

	handlebarsContext.tapZone = tapZone;

	events.dialog({
		header: language.settings.tapZones.main,
		width: 400,
		height: false,
		content: template.load('dialog.tap.zone.html'),
		buttons: [
			{
				text: language.buttons.close,
				function: 'events.closeDialog();',
			}
		],
	});
}

function setTapZone(button, action)
{
	const list = shortcuts.shortcuts();

	console.log(button, action);
	console.log(currentTapZone);

	dom.query('.settings-'+button+' .text').html(list.reading.actions[action].name);

	shortcuts.changeTapZone('reading', currentTapZone.vertical, currentTapZone.horizontal, button, action);
	generateTapZonesTable(list);
}

function getTapZoneActions(button)
{
	const list = shortcuts.shortcuts();

	const items = [{
		key: 'disabled',
		name: language.settings.imageInterpolation.disabled,
		function: `settings.setTapZone('${button}', 'disabled');`,
		select: (currentTapZone.tapZone[button].action == 'disabled' ? true : false),
	}];

	for(const group of list.reading.actionsGroups)
	{
		items.push({
			text: group.name,
		});

		if(!group.items.length && group.macro)
		{
			items.push({
				name: language.settings.macros.empty,
				paddingLeft: true,
				disabled: true,
			});

			continue;
		}

		for(const action of group.items)
		{
			const data = list.reading.actions[action];

			items.push({
				key: action,
				name: data.name.replace(/<br\s*\/?>/, ' | '),
				paddingLeft: true,
				function: `settings.setTapZone('${button}', '${action}');`,
				select: (currentTapZone.tapZone[button].action == action ? true : false),
			});
		}
	}

	events.menuSimple(items);
}

function restoreTapZones()
{
	shortcuts.restoreDefaultsTapZones();

	generateTapZonesTable(shortcuts.shortcuts());

	events.events();
}

function getImageInterpolationMethods(upscaling = false)
{
	let current = upscaling ? config.readingImageInterpolationMethodUpscaling : config.readingImageInterpolationMethodDownscaling;

	let interpolationMethods = [
		{
			text: language.settings.imageInterpolation.disabled,
		},
		{
			key: 'chromium',
			name: language.settings.imageInterpolation.disabled+' (Chromium)',
			upscaling: upscaling,
			select: !current || current == 'chromium' ? true : false,
		},
		{
			text: 'CSS Image Rendering', // https://jsfiddle.net/ericwilligers/8ayzskhn/
		},
		{
			key: 'pixelated',
			name: 'Pixelated',
			upscaling: upscaling,
			select: current == 'pixelated' ? true : false,
		},
		{
			key: 'webkit-optimize-contrast',
			name: 'Webkit Optimize Contrast',
			upscaling: upscaling,
			select: current == 'webkit-optimize-contrast' ? true : false,
		},
		{
			text: 'Sharp',
		},
		{
			key: 'nearest',
			name: 'Nearest',
			upscaling: upscaling,
			select: current == 'nearest' ? true : false,
		},
		{
			key: 'linear',
			name: 'Linear',
			upscaling: upscaling,
			select: current == 'linear' ? true : false,
		},
		{
			key: 'mitchell',
			name: 'Mitchell',
			upscaling: upscaling,
			select: current == 'mitchell' ? true : false,
		},
		{
			key: 'lanczos2',
			name: 'Lanczos2',
			upscaling: upscaling,
			select: current == 'lanczos2' ? true : false,
		},
		{
			key: 'lanczos3',
			name: 'Lanczos3',
			upscaling: upscaling,
			select: current == 'lanczos3' ? true : false,
		},
		{
			key: 'cubic',
			name: 'Cubic (Catmull-Rom spline)',
			upscaling: upscaling,
			select: current == 'cubic' ? true : false,
		},
		{
			text: 'Sharp Affine',
		},
		{
			key: 'bicubic',
			name: 'Bicubic',
			upscaling: upscaling,
			select: current == 'bicubic' ? true : false,
		},
		{
			key: 'bilinear',
			name: 'Bilinear',
			upscaling: upscaling,
			select: current == 'bilinear' ? true : false,
		},
		{
			key: 'nohalo',
			name: 'Nohalo',
			upscaling: upscaling,
			select: current == 'nohalo' ? true : false,
		},
		{
			key: 'locally-bounded-bicubic',
			name: 'Locally Bounded Bicubic (LBB)',
			upscaling: upscaling,
			select: current == 'locally-bounded-bicubic' ? true : false,
		},
		{
			key: 'vertex-split-quadratic-basis-spline',
			name: 'Vertex-Split Quadratic B-Splines (VSQBS)',
			upscaling: upscaling,
			select: current == 'vertex-split-quadratic-basis-spline' ? true : false,
		},

	];

	handlebarsContext.interpolationMethods = interpolationMethods;
	document.querySelector('#settings-image-interpolation .menu-simple-content').innerHTML = template.load('settings.elements.menus.interpolation.method.html');
}

function getInterpolationMethodName(key = 'lanczos3')
{
	let names = {
		'webkit-optimize-contrast': 'Webkit Optimize Contrast',
		'cubic': 'Cubic (Catmull-Rom spline)',
		'locally-bounded-bicubic': 'Locally Bounded Bicubic (LBB)',
		'vertex-split-quadratic-basis-spline': 'Vertex-Split Quadratic B-Splines (VSQBS)',
	};

	if(!key || key == 'chromium')
		return language.settings.imageInterpolation.disabled+' (Chromium)';
	else if(names[key])
		return names[key];
	else
		return app.capitalize(key);
}

function getColorProfiles()
{
	const configInit = storage.get('configInit');
	const current = configInit.forceColorProfile;

	let colorProfiles = [
		{
			key: '',
			name: language.settings.colorProfile.default,
			select: !current || current == 'default' ? true : false,
		},
		{
			key: 'srgb',
			name: 'sRGB',
			select: current == 'srgb' ? true : false,
		},
		{
			key: 'display-p3-d65',
			name: 'Display P3 D65',
			select: current == 'display-p3-d65' ? true : false,
		},
		{
			key: 'rec2020',
			name: 'ITU-R BT.2020',
			select: current == 'rec2020' ? true : false,
		},
		{
			key: 'color-spin-gamma24',
			name: 'Color spin with gamma 2.4',
			select: current == 'color-spin-gamma24' ? true : false,
		},
		{
			key: 'scrgb-linear',
			name: 'scRGB linear (HDR where available)',
			select: current == 'scrgb-linear' ? true : false,
		},
		{
			key: 'hdr10',
			name: 'HDR10 (HDR where available)',
			select: current == 'hdr10' ? true : false,
		},
	];

	handlebarsContext.colorProfiles = colorProfiles;
	document.querySelector('#settings-color-profiles .menu-simple-content').innerHTML = template.load('settings.elements.menus.color.profiles.html');
}

function getColorProfileName(key = '')
{
	let names = {
		'srgb': 'sRGB',
		'display-p3-d65': 'Display P3 D65',
		'rec2020': 'ITU-R BT.2020',
		'color-spin-gamma24': 'Color spin with gamma 2.4',
		'scrgb-linear': 'scRGB linear (HDR where available)',
		'hdr10': 'HDR10 (HDR where available)',
	};

	if(!key || key == 'default')
		return language.settings.colorProfile.default;
	else if(names[key])
		return names[key];
	else
		return app.capitalize(key);
}

function getOpeningBehavior(folder = false)
{
	const current = folder ? config.openingBehaviorFolder : config.openingBehaviorFile;
	const lang = language.settings.navigation.openingBehavior;

	let items = [
		{
			text: lang.fileList,
		},
		{
			key: 'file-list',
			name: lang.fileList,
		},
		{
			text: lang.onlyLastFolder,
		},
		{
			key: 'first-page-last',
			name: language.reading.firstPage+' ('+lang.lastFolder+')',
		},
		{
			key: 'continue-reading-last',
			name: language.comics.continueReading+' ('+lang.lastFolder+')',
		},
		{
			key: 'continue-reading-first-page-last',
			name: lang.continueReadingOrFirstPage+' ('+lang.lastFolder+')',
		},
		{
			text: lang.anyFolder,
		},
		{
			key: 'first-page',
			name: language.reading.firstPage,
		},
		{
			key: 'continue-reading',
			name: language.comics.continueReading,
		},
		{
			key: 'continue-reading-first-page',
			name: lang.continueReadingOrFirstPage,
		},
	];

	for(let i = 0, len = items.length; i < len; i++)
	{
		const item = items[i];
		if(item.text) continue;

		item.function = 'settings.set(\''+(folder ? 'openingBehaviorFolder' : 'openingBehaviorFile')+'\', \''+item.key+'\');';
		item.select = item.key == current ? true : false;
		item.paddingLeft = true;
	}

	events.menuSimple(items);
}

function getOpeningBehaviorName(key = '')
{
	const lang = language.settings.navigation.openingBehavior;

	let names = {
		'': lang.fileList,
		'file-list': lang.fileList,
		'first-page-last': language.reading.firstPage+' ('+lang.lastFolder+')',
		'continue-reading-last': language.comics.continueReading+' ('+lang.lastFolder+')',
		'continue-reading-first-page-last': lang.continueReadingOrFirstPage+' ('+lang.lastFolder+')',
		'first-page': language.reading.firstPage,
		'continue-reading': language.comics.continueReading,
		'continue-reading-first-page': lang.continueReadingOrFirstPage,
	};

	return names[key];
}

function changeSaveImageFolder()
{
	const dialog = electronRemote.dialog;

	dialog.showOpenDialog({properties: ['openDirectory', 'createDirectory'], filters: [{name: language.settings.saveImages.autoSave}], securityScopedBookmarks: macosMAS, defaultPath: config.saveImageFolder}).then(async function (files) {

		fileManager.macosSecurityScopedBookmarks(files);

		if(files.filePaths && files.filePaths[0])
		{
			const folder = files.filePaths[0];
			settings.set('saveImageFolder', relative.path(folder));
			dom.queryAll('.settings-save-image-folder .path-selector span').html(folder);
		}

	});
}

function changeDownloadOpdsFolder()
{
	const dialog = electronRemote.dialog;

	dialog.showOpenDialog({properties: ['openDirectory', 'createDirectory'], filters: [{name: language.dialog.opds.autoSave}], securityScopedBookmarks: macosMAS, defaultPath: config.downloadOpdsFolder}).then(async function (files) {

		fileManager.macosSecurityScopedBookmarks(files);

		if(files.filePaths && files.filePaths[0])
		{
			const folder = files.filePaths[0];
			settings.set('downloadOpdsFolder', relative.path(folder));
			dom.queryAll('.settings-download-opds-folder .path-selector span').html(folder);
		}

	});
}

function changeCustomCacheAndTmpFolder()
{
	const dialog = electronRemote.dialog;

	dialog.showOpenDialog({properties: ['openDirectory', 'createDirectory'], filters: [{name: language.dialog.opds.autoSave}], securityScopedBookmarks: macosMAS, defaultPath: config.customCacheAndTmpFolder}).then(async function (files) {

		fileManager.macosSecurityScopedBookmarks(files);

		if(files.filePaths && files.filePaths[0])
		{
			const folder = files.filePaths[0];
			const path = relative.path(folder);
			changedCustomCacheAndTmpFolder({customCacheAndTmpFolder: path});

			settings.set('customCacheAndTmpFolder', path);
			dom.queryAll('.settings-custom-cache-and-tmp-folder .path-selector span').html(folder);
		}

	});
}

function changeCustomModelsFolder()
{
	const dialog = electronRemote.dialog;

	dialog.showOpenDialog({properties: ['openDirectory', 'createDirectory'], filters: [{name: language.settings.ai.customModelsFolder}], securityScopedBookmarks: macosMAS, defaultPath: config.readingCustomModelsFolder}).then(async function (files) {

		fileManager.macosSecurityScopedBookmarks(files);

		if(files.filePaths && files.filePaths[0])
		{
			const folder = files.filePaths[0];
			settings.set('readingCustomModelsFolder', relative.path(folder));
			dom.queryAll('.settings-custom-models-folder .path-selector span').html(folder);
		}

	});
}

function changedCustomCacheAndTmpFolder(options = {})
{
	const currentTmpFolder = settings.getTmpFolder();
	const newTmpFolder = settings.getTmpFolder(options);

	if(currentTmpFolder !== newTmpFolder)
	{
		fs.cpSync(currentTmpFolder, newTmpFolder, {recursive: true});
		fse.emptyDirSync(currentTmpFolder);
	}

	const currentCacheFolder = settings.getCacheFolder();
	const newCacheFolder = settings.getCacheFolder(options);

	if(currentCacheFolder !== newCacheFolder)
	{
		fs.cpSync(currentCacheFolder, newCacheFolder, {recursive: true});
		fse.emptyDirSync(currentCacheFolder);
	}

	// Update paths
	tempFolder = newTmpFolder;
	cache.setCacheFolder(newCacheFolder);

}

function getTabState()
{
	const contentRight = template._contentRight();
	const activeTab = contentRight.querySelector('.tabs .active').dataset.name;

	const data = {
		activeTab,
	};

	return data;
}

let activeTab = false;

async function setTabStateFirst(data)
{
	if(!data) return;
	activeTab = data.activeTab;
}

function setMaxMargin(value, save = false)
{
	if(save) storage.setKey('config', 'readingMaxMargin', value);
}

function setCacheMaxSize(value, save = false)
{
	if(save) storage.setKey('config', 'cacheMaxSize', value);
}

function setCacheMaxOld(value, save = false)
{
	if(save) storage.setKey('config', 'cacheMaxOld', value);
}

function setGlobalZoom(value)
{
	storage.setKey('config', 'readingGlobalZoom', value);
}

function setMoveZoomWithMouse(value)
{
	storage.setKey('config', 'readingMoveZoomWithMouse', value);
}

function setScrollWithMouse(value)
{
	storage.setKey('config', 'readingScrollWithMouse', value);
}

function setStartReadingInFullScreen(value)
{
	storage.setKey('config', 'readingStartReadingInFullScreen', value);
}

function setTrackingAtTheEnd(value)
{
	storage.setKey('config', 'readingTrackingAtTheEnd', value);
}

function setIgnoreSingleFoldersLibrary(value)
{
	storage.setKey('config', 'ignoreSingleFoldersLibrary', value);
}

function setShowFullPathLibrary(value)
{
	storage.setKey('config', 'showFullPathLibrary', value);
}

function setShowFullPathOpened(value)
{
	storage.setKey('config', 'showFullPathOpened', value);
}

function setStartInFullScreen(value)
{
	storage.setKey('config', 'startInFullScreen', value);
}

function setStartInContinueReading(value)
{
	storage.setKey('config', 'startInContinueReading', value);

	dom.query('.settings-start-only-from-library').class(!value, 'disable-pointer');
}

function setStartOnlyFromLibrary(value)
{
	storage.setKey('config', 'startOnlyFromLibrary', value);
}

function setStartOnStartup(value)
{
	storage.setKey('config', 'startOnStartup', value);
	electron.ipcRenderer.send('open-at-login', value);
}

function set(key, value, save = true)
{
	switch (key)
	{
		case 'openingBehaviorFolder':

			dom.queryAll('.settings-opening-behavior-folder .text').html(getOpeningBehaviorName(value));

			break;

		case 'openingBehaviorFile':

			dom.queryAll('.settings-opening-behavior-file .text').html(getOpeningBehaviorName(value));

			break;

		case 'readingImageInterpolationMethodUpscaling':

			dom.queryAll('.settings-image-interpolation-method-upscaling .text').html(getInterpolationMethodName(value));

			break;

		case 'readingImageInterpolationMethodDownscaling':

			dom.queryAll('.settings-image-interpolation-method-downscaling .text').html(getInterpolationMethodName(value));

			break;

		case 'saveImageToFolder':

			dom.query('.settings-save-image-folder').class(!value, 'disable-pointer');

			break;

		case 'downloadOpdsToFolder': 

			dom.query('.settings-body .settings-download-opds-folder').class(!value, 'disable-pointer');

			break;

		case 'disableTapZones': 

			dom.queryAll('.settings-body .settings-tap-zones, .settings-body .settings-invert-tap-zones-in-manga, .settings-body .settings-middle-click-auto-scroll-in-all-tap-zones').class(value, 'disable-pointer');
			dom.queryAll('.settings-body .settings-middle-click-auto-scroll-in-center-tap-zone').class(config.middleClickAutoScrollInAllTapZones, 'disable-pointer');

			break;

		case 'middleClickAutoScrollInAllTapZones':

			dom.queryAll('.settings-body .settings-middle-click-auto-scroll-in-center-tap-zone').class(value, 'disable-pointer');

			break;

		case 'readingDiscordRcp': 

			reading.discord.set(value);

			break;

		case 'useCustomCacheAndTmpFolder': 

			dom.query('.settings-body .settings-custom-cache-and-tmp-folder').class(!value, 'disable-pointer');
			changedCustomCacheAndTmpFolder({useCustomCacheAndTmpFolder: value});

			break;
	
		case 'openFilesInNewTab': 

			dom.query('.settings-body .settings-open-files-in-new-tab').class(value, 'disable-pointer');

			break;

		case 'readingShowBarsOnClick':

			dom.query('.settings-body .settings-show-bars-delay').class(!!value, 'disable-pointer');

			break;

		case 'checkReleases':

			dom.queryAll('.settings-check-prereleases, .settings-check-nightly-releases').class(!value, 'disable-pointer');

			break;

		case 'readingUsePercentageMargin':

			dom.queryAll('.settings-max-margin, .settings-max-percentage-margin').class(!!value, 'disable-pointer');

			break;
	}

	if(save)
		storage.setKey('config', key, value);

	switch (key)
	{
		case 'restoreTabsFromLastSession':
		case 'showAlwaysTabsBar': 

			dom.query('.settings-body .start-in-continue-reading').class((config.restoreTabsFromLastSession && config.showAlwaysTabsBar), 'disable-pointer');

			tabs.visibility();

			break;
	}

}

function setInit(key, value, save = true)
{
	switch (key)
	{
		case 'forceColorProfile':

			dom.queryAll('.settings-color-profile .text').html(getColorProfileName(value));

			break;

	}

	if(save)
		storage.setKey('configInit', key, value);
}

function getTmpFolder(options = {})
{
	options = {
		useCustomCacheAndTmpFolder: config.useCustomCacheAndTmpFolder,
		customCacheAndTmpFolder: config.customCacheAndTmpFolder,
		...options,
	};

	let tmpFolder;
	const customCacheAndTmpFolder = relative.resolve(options.customCacheAndTmpFolder);

	if(options.useCustomCacheAndTmpFolder && customCacheAndTmpFolder && fs.existsSync(customCacheAndTmpFolder))
	{
		tmpFolder = p.join(customCacheAndTmpFolder, 'opencomic', 'tmp');
	}
	else
	{
		// Use cache folder on Linux and Darwin to avoid tmp system cleanup on reboot
		if(process.platform == 'linux' || process.platform == 'darwin')
			tmpFolder = p.join(electronRemote.app.getPath('cache'), 'opencomic', 'tmp');
		else
			tmpFolder = p.join(os.tmpdir(), 'opencomic');
	}

	if(!fs.existsSync(tmpFolder))
		fs.mkdirSync(tmpFolder, {recursive: true});

	return tmpFolder;
}

function getCacheFolder(options = {})
{
	options = {
		useCustomCacheAndTmpFolder: config.useCustomCacheAndTmpFolder,
		customCacheAndTmpFolder: config.customCacheAndTmpFolder,
		...options,
	};

	let cacheFolder;
	const customCacheAndTmpFolder = relative.resolve(options.customCacheAndTmpFolder);

	if(options.useCustomCacheAndTmpFolder && customCacheAndTmpFolder && fs.existsSync(customCacheAndTmpFolder))
	{
		cacheFolder = p.join(customCacheAndTmpFolder, 'opencomic', 'cache');
	}
	else
	{
		cacheFolder = p.join(electronRemote.app.getPath('cache'), 'opencomic', 'cache');

		if(process.platform == 'win32' || process.platform == 'win64')
			cacheFolder = cacheFolder.replace(/AppData\\Roaming/, 'AppData\\Local');
	}

	if(!fs.existsSync(cacheFolder))
		fs.mkdirSync(cacheFolder, {recursive: true});

	return cacheFolder;
}

module.exports = {
	start: start,
	startSecond: startSecond,
	set: set,
	setInit: setInit,
	setMaxMargin: setMaxMargin,
	setGlobalZoom: setGlobalZoom,
	setMoveZoomWithMouse: setMoveZoomWithMouse,
	setScrollWithMouse: setScrollWithMouse,
	setStartReadingInFullScreen: setStartReadingInFullScreen,
	setTrackingAtTheEnd: setTrackingAtTheEnd,
	setIgnoreSingleFoldersLibrary: setIgnoreSingleFoldersLibrary,
	setShowFullPathLibrary: setShowFullPathLibrary,
	setShowFullPathOpened: setShowFullPathOpened,
	setStartInFullScreen: setStartInFullScreen,
	setStartInContinueReading: setStartInContinueReading,
	setStartOnlyFromLibrary: setStartOnlyFromLibrary,
	setStartOnStartup: setStartOnStartup,
	getTurnPagesWithMouseWheelShortcut: getTurnPagesWithMouseWheelShortcut,
	setTurnPagesWithMouseWheelShortcut: setTurnPagesWithMouseWheelShortcut,
	changeShortcut: changeShortcut,
	removeShortcut: removeShortcut,
	changeButton: changeButton,
	removeButton: removeButton,
	restoreShortcuts: restoreShortcuts,
	restoreTapZones: restoreTapZones,
	changeTapZone: changeTapZone,
	setTapZone: setTapZone,
	getTapZoneActions: getTapZoneActions,
	addMasterFolder: addMasterFolder,
	removeMasterFolder: removeMasterFolder,
	addServer: addServer,
	editServer: editServer,
	removeServer: removeServer,
	addIgnoreFilesRegex: addIgnoreFilesRegex,
	editIgnoreFilesRegex: editIgnoreFilesRegex,
	removeIgnoreFilesRegex: removeIgnoreFilesRegex,
	showOnLibrary: showOnLibrary,
	filesInSubfolders: filesInSubfolders,
	getImageInterpolationMethods: getImageInterpolationMethods,
	getColorProfiles: getColorProfiles,
	getOpeningBehavior: getOpeningBehavior,
	changeSaveImageFolder: changeSaveImageFolder,
	changeDownloadOpdsFolder: changeDownloadOpdsFolder,
	changeCustomCacheAndTmpFolder: changeCustomCacheAndTmpFolder,
	changeCustomModelsFolder: changeCustomModelsFolder,
	setCacheMaxSize: setCacheMaxSize,
	setCacheMaxOld: setCacheMaxOld,
	clearCache: clearCache,
	removeTemporaryFiles: removeTemporaryFiles,
	purgeTemporaryFiles: purgeTemporaryFiles,
	purgeTemporaryFilesEveryTimes: purgeTemporaryFilesEveryTimes,
	generateShortcutsTable: generateShortcutsTable,
	getTabState,
	setTabStateFirst,
	getTmpFolder,
	getCacheFolder,
	macros,
	search,
};
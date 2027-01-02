const safe = require(p.join(appDir, '.dist/storage/safe.js')),
	driver = require(p.join(appDir, '.dist/storage/driver.mjs')).default,
	backup = require(p.join(appDir, '.dist/storage/backup.mjs')).default,
	syncWindows = require(p.join(appDir, '.dist/storage/sync-windows.mjs')).default;

const changes = 193; // Update this if readingPagesConfig or storageDefault is updated

const readingPagesConfig = {
	readingPresetName: '',
	readingView: 'slide',
	readingViewConfig: {
		roughPageTurn: {
			perspective: 6000,
		},
		smoothPageTurn: {
			angle: 30,
		},
		panels: {
			model: '', // Not used for now
			type: 'focus', // focus, hide and immersive
			maxZoom: {
				active: true,
				value: 2,
			},
			margin: 100,
			focus: {
				prevPanels: 0, // Keep focus on the previous panel
				nextPanels: 0,
			},
			showFullPage: {
				beforeFirstPanel: false,
				afterLastPanel: false,
			},
			// Only in hide mode
			upscaleMask: {
				model: '', // Not used for now
				scale: 1,
			},
			hideEffect: 'black',
			expandPanel: 0,
			visibility: {
				prevPanels: -1, // -1 = all
				nextPanels: 0,
			},
		},
	},
	readingViewSpeed: 0.3,
	readingViewAdjustToWidth: false,
	readingNotEnlargeMoreThanOriginalSize: true,
	readingRotate: 0,
	readingRotateHorizontals: 0,
	readingForceSinglePage: false,
	readingMargin: {
		margin: 16,
		top: 16,
		bottom: 16,
		left: 16,
		right: 16
	},
	readingHorizontalsMarginActive: false,
	readingHorizontalsMargin: {
		margin: 16,
		top: 16,
		bottom: 16,
		left: 16,
		right: 16
	},
	readingDoublePageGapActive: true,
	readingDoublePageGap: 16,
	readingLimitImageSize: false,
	readingSize: {
		width: 800,
		height: 1140,
	},
	readingHorizontalsSizeActive: false,
	readingHorizontalsSize: {
		width: 1600,
		height: 1140,
	},
	readingImageClip: {
		top: 0,
		bottom: 0,
		left: 0,
		right: 0
	},
	readingDelayComicSkip: 2,
	readingDoublePage: false,
	readingDoublePageShadow: {
		active: false,
		size: 7,
		opacity: 50,
		displacement: 5,
	},
	readingDoNotApplyToHorizontals: true,
	readingAlignWithNextHorizontal: true,
	readingBlankPage: false,
	readingManga: false,
	readingMangaReverseNavigation: true,
	readingWebtoon: false,
	readingExtractDocumentImages: false,
	readingSoundEffect: {
		page: {
			play: false,
			volume: 1.0,
			adaptive: true,
			sound: 'page-1',
		},
	},
	readingFilters: {
		brightness: 100,
		saturation: 100,
		contrast: 100,
		sepia: 0,
		hueRotate: 0,
		invert: false,
		negative: false,
		colorize: false,
		onlyBlackAndWhite: true,
		colorPreset: 'redAndBlueGray',
		colors: [{
			h: 0,
			s: 0,
			m: 1,
		}],
	},
	readingEbook: {
		integrated: true,
		ratio: 1.4,
		fontSize: 20,
		fontFamily: '',
		forceLeftToRight: false,
		textAlign: false,
		italic: false,
		fontWeight: 0,
		maxWidth: 800,
		minMargin: 40,
		verticalMargin: 20,
		letterSpacing: 0,
		wordSpacing: 0,
		pSpacing: 4,
		pLineHeight: 0.3,
		lineHeight: 1.6,
		colorsTheme: 'app',
	},
	readingAi: {
		artifactRemoval: {
			active: false,
			model: 'opencomic-ai-artifact-removal-fast-v4-preview',
		},
		descreen: {
			active: false,
			model: 'opencomic-ai-descreen-hard-fast-v4-preview',
			keepBigHalftone: true,
			minSize: 3,
		},
		upscale: {
			active: false,
			model: 'opencomic-ai-upscale-fast-v3',
			maxMegapixels: 2,
			scale: 4,
			noise: 0,
			autoScale: true,
		},
	},
};

const tabsConfig = {
	idCounter: 0,
	lastUsedTabs: [0],
	list: [
		{
			id: 0,
			title: '',
			type: '',
			icon: '',
			active: false,
			position: 0,
			parents: [0],
			data: '', // Serialized this
		}
	],
};

const storageDefault = {
	config: {
		appVersion: _package.version,
		changes: changes,
		language: 'en',
		theme: 'material-design',
		themeColor: 'blue',
		communityTheme: {
			id: '',
			baseColor: '',
			path: '',
		},
		nightMode: false,
		lightModeBlackBackgroundOnReading: false,
		nightModeBlackBackground: false,
		nightModeWhiteBlankPage: false,
		systemNightMode: false,
		zoomFactor: 1,
		foldersFirst: true,
		foldersFirstReading: true,
		compressedFirst: true,
		compressedFirstReading: true,
		view: 'module',
		viewIndex: 'module',
		viewRecentlyOpened: 'module',
		sort: 'name-numeric',
		sortIndex: 'name',
		sortRecentlyOpened: 'last-opened',
		sortReading: 'name-numeric',
		sortInvert: false,
		sortInvertIndex: false,
		sortInvertRecentlyOpened: false,
		sortInvertReading: false,
		continueReading: true,
		continueReadingIndex: true,
		continueReadingRecentlyOpened: true,
		recentlyAddedIndex: true,
		recentlyAddedRecentlyOpened: true,
		viewModuleSize: 150,
		viewModuleSizeIndex: 150,
		viewModuleSizeRecentlyOpened: 150,
		fadeCompleted: true,
		fadeCompletedIndex: true,
		fadeCompletedRecentlyOpened: true,
		progressBar: true,
		progressBarIndex: true,
		progressBarRecentlyOpened: true,
		progressPages: true,
		progressPagesIndex: true,
		progressPagesRecentlyOpened: true,
		progressPercent: false,
		progressPercentIndex: false,
		progressPercentRecentlyOpened: false,
		sortAndView: {
			wildcard: {
				view: 'module',
				sort: 'name',
				sortInvert: false,
				foldersFirst: true,
				compressedFirst: true,
				continueReading: true,
				recentlyAdded: true,
				viewModuleSize: 150,	
				fadeCompleted: true,
				progressBar: true,
				progressPages: true,
				progressPercent: false,
			}
		},
		recentlyOpenedItems: 100,
		recentWindows: 14,
		labelsExpanded: true,
		showFullPathLibrary: false,
		showFullPathOpened: false,
		showLibraryPath: true,
		showFileExtension: false,
		...readingPagesConfig,
		readingMagnifyingGlass: false,
		readingMagnifyingGlassZoom: 2,
		readingMagnifyingGlassSize: 400,
		readingMagnifyingGlassRatio: 1.25,
		readingMagnifyingGlassRadius: 4,
		readingHideContentLeft: false,
		readingHideBarHeader: false,
		readingHideTabsBar: false,
		readingShowPageNumber: false,
		readingIncognito: false,
		readingHideContentLeftFullScreen: true,
		readingHideBarHeaderFullScreen: true,
		readingHideTabsBarFullScreen: true,
		readingShowBarsDelay: 0.5,
		readingShowBarsOnClick: false,
		readingShowPageNumberFullScreen: false,
		readingAlignToPageBounds: false,
		readingUsePercentageMargin: false,
		readingUsePercentageSize: false,
		readingMaxMargin: 800,
		readingMaxPercentageMargin: 40,
		readingGlobalZoom: true,
		readingGlobalZoomSlide: true,
		readingMoveZoomWithMouse: false,
		readingPrevZoom: {
			scale: 2,
			tranX: 0,
			tranY: 0,
		},
		readingStartPrevZoom: 1,
		readingStartWithPrevZoom: false,
		readingStartWithPrevZoomPerFile: false,
		readingResetZoomButtonToPrevZoom: false,
		readingScrollWithMouse: false,
		readingGoNextPrevChapterWithScroll: true,
		readingAutodetectWebtoon: true,
		readingDisableThumbnails: false,
		readingStartReadingInFullScreen: false,
		readingTrackingAtTheEnd: true,
		readingTrackingAutoPrompt: false,
		readingTrackingAutoPromptFavorites: true,
		readingDiscordRcp: false,
		readingImageInterpolationMethodDownscaling: 'lanczos3',
		readingImageInterpolationMethodUpscaling: 'chromium',
		readingImagesToPreload: 10,
		readingCustomModelsFolder: '',
		readingMusic: {
			play: false,
			volume: 1.0,
			fade: 0.5,
			sfx: {
				active: true,
				volume: 1.0,
				fade: 0,
			},
		},
		gamepadSensitivity: 5,
		gamepadDeadZone: 0.1,
		disableGamepadInput: false,
		sensitivityInZoom: 10,
		mouseWheelSensitivityInZoom: 10,
		zoomMoveStep: 200,
		scrollMovePercent: 40,
		scrollMovePercentInVerticalMode: false,
		disableTapZones: false,
		middleClickAutoScrollInAllTapZones: false,
		middleClickAutoScrollInCenterTapZone: true,
		invertTapZonesInManga: true,
		saveImageTemplate: '[parentFolder] - [folder] - [image] - [page]',
		saveImageFolder: relative.path(getDownloadsPath()),
		saveImageLastFolder: '',
		saveImageToFolder: false,
		downloadOpdsFolder: relative.path(p.join(getDocumentsPath(), 'OPDS')),
		downloadOpdsToFolder: false,
		switchToNewTab: false,
		openFilesInNewTab: true,
		openFilesInNewWindow: false,
		startInFullScreen: false,
		showAlwaysTabsBar: false,
		restoreTabsFromLastSession: true,
		startInContinueReading: false,
		startOnlyFromLibrary: true,
		startOnStartup: false,
		ignoreSingleFoldersLibrary: true,
		ignoreFilesRegex: [
			'',
		],
		openingBehaviorFolder: 'file-list',
		openingBehaviorFile: 'continue-reading-first-page',
		useTheFirstImageAsPosterInFolders: false,
		useTheFirstImageAsPosterInParentFolders: false,
		useTheFirstImageAsPosterInFiles: true,
		renderMaxWidth: 12000,
		checkReleases: installedFromStore.check() ? false : true,
		checkPreReleases: true,
		checkNightlyReleases: true,
		lastCheckedRelease: '',
		lastCheckedReleaseTime: 0,
		lastCheckedNightlyRelease: '',
		serverTimeoutMultiplier: 1,
		useCustomCacheAndTmpFolder: false,
		customCacheAndTmpFolder: '',
		cacheMaxSize: 256, // MB
		cacheMaxOld: 60,
		tmpMaxSize: 4, // GB
		tmpMaxOld: 30,
		trackingSites: {
			wildcard: {
				favorite: false,
				access: {
					pass: '',
					user: '',
					token: '',
				},
				session: {
					valid: false,
					token: '',
					refreshToken: '',
					expires: 0,
					expiresIn: 0,
				},
			},
		},
	},
	configInit: {
		forceColorProfile: '',
		openDevTools: false,
	},
	readingShortcutPagesConfig: {
		wildcard: {
			key: 0,
			labels: [
				'',
			],
			...readingPagesConfig,
		}
	},
	readingPagesConfig: {
		wildcard: {
			configKey: false,
			...readingPagesConfig,
		}
	},
	comics: [{
		name: 'Name',
		path: 'Files path',
		added: 0,
		compressed: false,
		bookmark: false,  // TODO: I think this is no longer used now, but I not sure
		folder: true,
		readingProgress: { // TODO: I think this is no longer used now, but I not sure
			path: 'Path',
			lastReading: 0,
			progress: 0,
		},
	},
	{
		name: 'Pepper & Carrot',
		path: relative.path(asarToAsarUnpacked(p.join(appDir, 'Pepper & Carrot'))),
		added: 0,
		compressed: false,
		bookmark: false,
		folder: true,
		readingProgress: {
			index: 0,
			path: '',
			lastReading: 0,
			progress: 0,
		},
	}],
	recentlySearched: {
		browse: [
			'',
		],
		settings: [
			'',
		]
	},
	masterFolders: [
		'',
	],
	servers: [{
		name: '',
		path: '',
		user: '',
		pass: '',
		auth: '',
		domain: '',
		showOnLibrary: false,
		filesInSubfolders: false,
	}],
	customThemes: [{
		active: false,
		name: '',
		path: '',
	}],
	favorites: {
		wildcard: {
			added: 0,
		}
	},
	hiddenFolders: {
		wildcard: {
			added: 0,
		}
	},
	labels: [
		'',
	],
	comicLabels: {
		wildcard: [
			'',
		],
	},
	securityScopedBookmarks: {
		wildcard: [{
			path: '',
			bookmark: '',
		}]
	},
	bookmarks: {
		wildcard: [{
			index: 0,
			path: 'Path',
			ebook: false,
			progress: 0,
			chapterIndex: 0,
			chapterProgress: 0,
		}]
	},
	readingProgress: {
		wildcard: {
			index: 0,
			path: 'Path',
			lastReading: 0,
			ebook: false,
			progress: 0,
			chapterIndex: 0,
			chapterProgress: 0,
			// Visible progress
			page: 0,
			pages: 0,
			percent: 0,
			completed: false,
		}
	},
	readingPages: {
		wildcard: {
			pages: 0,
			lastAccess: 0,
		},
	},
	readingPerFileZoom: {
		wildcard: 1,
	},
	customBlankPages: {
		wildcard: {
			wildcard: 0,
		},
	},
	recentlyOpened: {
		wildcard: {
			path: '',
			lastOpened: 0,
		},
	},
	tabs: tabsConfig,
	recentWindows: [{
		id: '',
		date: 0,
		lastAccess: 0,
		...tabsConfig,
	}],
	tracking: {
		wildcard: {
			wildcard: {
				id: '',
				active: false,
				autoPrompt: false,
				chapters: 0,
				volumes: 0,
				progress: {
					chapters: 0,
					volumes: 0,
				}
			},
		}
	},
	opdsCatalogs: [{
		title: '',
		subtitle: '',
		url: '',
		downloadAuto: false,
		showOnLeft: false,
		pass: '',
		user: '',
		auth: '',
		downloadFiles: {
			wildcard: {
				path: '',
				name: '',
			},
		},
	}],
	macros: {
		wildcard: {
			id: '',
			name: '',
			toggleMode: true,
			actions: [{
				name: '',
				action: '',
				targetState: true,
				delay: 0,
			}],
		},
	},
	shortcuts: {
		browse: {
			actionsConfigured: [
				'',
			],
			shortcuts: {
				wildcard: '',
			},
			tapZones: {
				wildcard: {
					wildcard: {
						leftClick: '',
						rightClick: '',
						middleClick: '',
					},
				},
			},
			gamepad: {
				wildcard: '',
			},
		},
		opds: {
			actionsConfigured: [
				'',
			],
			shortcuts: {
				wildcard: '',
			},
			tapZones: {
				wildcard: {
					wildcard: {
						leftClick: '',
						rightClick: '',
						middleClick: '',
					},
				},
			},
			gamepad: {
				wildcard: '',
			},
		},
		reading: {
			actionsConfigured: [
				'',
			],
			shortcuts: {
				wildcard: '',
			},
			tapZones: {
				wildcard: {
					wildcard: {
						leftClick: '',
						rightClick: '',
						middleClick: '',
					},
				},
			},
			gamepad: {
				wildcard: '',
			},
		},
	},
	colorPresets: [{
		name: '',
		colors: [{
			h: 0,
			s: 0,
			m: 1,
		}],
	}],
	compressedPasswords: {
		wildcard: '',
	},
	compressedMetadata: {
		wildcard: {
			title: '',
			author: '',
		}
	},
	disks: [{
		name: '',
		mount: '',
		type: '',
		hdd: false,
		ssd: false,
		nvme: false,
	}],
	cache: {
		wildcard: {
			lastAccess: 0,
			size: 0,
		}
	},
	cacheFolderThumbnails: {
		wildcard: {
			lastAccess: 0,
			poster: {
				path: '',
				sha: '',
			},
			images: [{
				path: '',
				sha: '',
			}],
		}
	},
	tmpUsage: {
		wildcard: {
			lastAccess: 0,
		}
	},
};

const syncIgnoreKeys = ['cache', 'tmpUsage'];
const storageJson = {};

function safeGetPath(name)
{
	try
	{
		return electronRemote.app.getPath(name);
	}
	catch
	{
		return '';
	}
}

function getDownloadsPath()
{
	const macosMAS = (installedFromStore.check() && process.platform == 'darwin') ? true : false;
	let path = safeGetPath('downloads') || safeGetPath('documents') || safeGetPath('home') || '';

	if(macosMAS)
	{
		const downloads = p.basename(path);
		let segments = path.split(p.sep).filter(Boolean);

		segments = segments.slice(0, 2);
		segments.push(downloads);

		path = p.join('/', ...segments);
	}

	return path;
}

function getDocumentsPath()
{
	const macosMAS = (installedFromStore.check() && process.platform == 'darwin') ? true : false;
	let path = safeGetPath('documents') || safeGetPath('downloads') || safeGetPath('home') || '';

	if(macosMAS)
	{
		const documents = p.basename(path);
		let segments = path.split(p.sep).filter(Boolean);

		segments = segments.slice(0, 2);
		segments.push(documents);

		path = p.join('/', ...segments);
	}

	return path;
}

function purgeOldAtomic()
{
	// Remove old atomic files
	const files = fs.readdirSync(storagePath);
	const now = Date.now();

	for(const file of files)
	{
		const path = p.join(storagePath, file);
		const stats = fs.statSync(path);

		if((/^[a-z]+\.json\.[0-9]+$/iu.test(file) || /^[a-z]+\.json\.tmp-[a-z0-9]+$/iu.test(file)) && (now - stats.mtimeMs) > 86400000) // 24 hours
		{
			try
			{
				fs.unlinkSync(path);
			}
			catch(error)
			{
				console.error(error);
			}
		}
	}
}

var languagesList = false, getLocaleUserLanguageCache = {};

function getLocaleUserLanguage(userLanguage = false)
{
	if(userLanguage === false)
		userLanguage = navigator.language || navigator.userLanguage;

	if(!userLanguage)
		return 'en';

	userLanguage = userLanguage.replace(/\_/g, '-').toLowerCase();

	if(getLocaleUserLanguageCache[userLanguage])
		return getLocaleUserLanguageCache[userLanguage];

	var _userLanguage = userLanguage;

	if(languagesList === false)
		languagesList = JSON.parse(readFileApp('/languages/languagesList.json'));

	var codes = [];

	for(let code in languagesList)
	{
		if(languagesList[code].active)
		{
			codes.push(code.replace(/\_/g, '-'));
		}
	}

	for(let i = 0, len = codes.length; i < len; i++)
	{
		if(codes[i] === userLanguage)
		{
			return getLocaleUserLanguageCache[_userLanguage] = codes[i];
		}
	}

	// Match the language with its script, so zh-TW, zh-HK and zh-Hant-TW use zh-hant instead of the first zh-* language
	let languageScript = false;

	try
	{
		const locale = new Intl.Locale(userLanguage).maximize();
		if(locale.script) languageScript = (locale.language+'-'+locale.script).toLowerCase();
	}
	catch{}

	for(let i = 0, len = codes.length; i < len; i++)
	{
		if(codes[i] === languageScript)
		{
			return getLocaleUserLanguageCache[_userLanguage] = codes[i];
		}
	}

	userLanguage = extract(/^([a-z]+)/iu, userLanguage, 1).toLowerCase();

	for(let i = 0, len = codes.length; i < len; i++)
	{
		if(codes[i] === userLanguage)
		{
			return getLocaleUserLanguageCache[_userLanguage] = codes[i];
		}
	}

	for(let i = 0, len = codes.length; i < len; i++)
	{
		if(extract(/^([a-z]+)/iu, codes[i], 1).toLowerCase() === userLanguage)
		{
			return getLocaleUserLanguageCache[_userLanguage] = codes[i];
		}
	}

	return getLocaleUserLanguageCache[_userLanguage] = 'en';
}

function parseDefaultObj(defaultObj)
{
	let newData;

	if(typeof defaultObj !== 'object')
	{
		newData = defaultObj;
	}
	else if(Array.isArray(defaultObj))
	{
		newData = updateStorageArrayMD([], defaultObj);
	}
	else
	{
		newData = {};

		for(let key in defaultObj)
		{
			if(Array.isArray(defaultObj[key]))
				newData[key] = updateStorageArrayMD([], defaultObj[key]);
			else if(key !== 'wildcard' && typeof defaultObj[key] == 'object')
				newData[key] = parseDefaultObj(defaultObj[key]);
			else if(key !== 'wildcard')
				newData[key] = defaultObj[key];
		}
	}

	return newData;
}

function updateStorageArrayMD(data, defaultObj)
{
	let newData = [];

	if(!isEmpty(data))
	{
		for(let i = 0, len = data.length; i < len; i++)
		{
			newData.push(updateStorageMD(data[i], defaultObj[0]));
		}
	}
	else
	{
		let len = defaultObj.length;

		if(len > 1)
		{
			newData = [];

			for(let i = 1; i < len; i++)
			{
				newData.push(defaultObj[i]);
			}
		}
	}

	return newData;
}

function updateStorageMD(data, defaultObj)
{
	let newData;

	if(Array.isArray(defaultObj))
	{
		newData = updateStorageArrayMD(data, defaultObj);
	}
	else if(typeof defaultObj !== 'object')
	{
		newData = data;
	}
	else
	{
		newData = {};

		for(let key in defaultObj)
		{
			if(key == 'wildcard')
			{
				if(isEmpty(data))
					data = {};

				newData = {};

				for(let key2 in data)
				{
					if(key2 == 'wildcard') // Remove data generated from a previous bug
						delete newData[key2];
					else
						newData[key2] = updateStorageMD(data[key2], defaultObj[key]);
				}
			}
			else if(isEmpty(data) || typeof data[key] === 'undefined')
			{
				newData[key] = parseDefaultObj(defaultObj[key]);
			}
			else if(Array.isArray(defaultObj[key]))
			{
				newData[key] = updateStorageArrayMD(data[key], defaultObj[key]);
			}
			else if(typeof defaultObj[key] == 'object')
			{
				newData[key] = updateStorageMD(data[key], defaultObj[key]);
			}
			else
			{
				newData[key] = data[key];
			}
		}
	}

	return newData;
}

function setKey(key, keyVar, value)
{
	if(typeof storageJson[key] === 'undefined')
		storageJson[key] = {};

	storageJson[key][keyVar] = value;

	setData(key, storageJson[key]);
	setLastUpdate(key);
}

function deleteKey(key, keyVar)
{
	if(typeof storageJson[key] === 'undefined')
		storageJson[key] = {};

	delete storageJson[key][keyVar];

	setData(key, storageJson[key]);
	setLastUpdate(key);
}

function set(key, value)
{
	storageJson[key] = value;

	setData(key, storageJson[key]);
	setLastUpdate(key);
}

function push(key, item)
{
	storageJson[key].push(item);

	setData(key, storageJson[key]);
	setLastUpdate(key);
}

var throttles = {};
var debounces = {};

// Improve save perfomance in places that do not require instantaneous save
async function setThrottle(key, value)
{
	storageJson[key] = value;

	app.setThrottle('storage-'+key, function() {

		setData(key, storageJson[key]);
		setLastUpdate(key);

	}, 300, 3000);
}

async function setData(key, data)
{
	await driver.write(key, data, (syncWindows.num > 1) ? true : false); // If multiple windows, force write

	if(syncIgnoreKeys.includes(key))
		return;

	syncWindows.storageUpdated(key);
}

const storageKeys = Object.keys(storageDefault);

async function start(callback)
{
	driver.setPath(storagePath);

	let data = await driver.readMany(storageKeys);
	const setup = !data?.config?.appVersion; // Check if this is the first run

	const _appVersion = data?.config?.appVersion || false;
	const _changes = data?.config?.changes || false;

	if(!setup && _changes != changes)
	{
		const migration = require(p.join(appDir, '.dist/migration.js'));
		data = await migration.start(data);
	}

	for(const key of storageKeys)
	{
		if(setup)
		{
			if(key == 'config')
				storageDefault[key].language = getLocaleUserLanguage();

			let baseData = false;

			switch (key)
			{
				case 'opdsCatalogs':

					baseData = opds.addNewDefaultCatalogs({opdsCatalogs: []}, 0).opdsCatalogs;

					break;
			}

			const newData = updateStorageMD(baseData, storageDefault[key]);

			driver.write(key, newData, true);
			storageJson[key] = newData;
		}
		else
		{
			if(_appVersion != _package.version || _changes != changes)
			{
				if(key == 'config')
					storageDefault[key].language = getLocaleUserLanguage();

				const newData = (_changes != changes) ? updateStorageMD(data[key], storageDefault[key]) : data[key];

				if(key == 'config')
				{
					newData.appVersion = _package.version;
					newData.changes = changes;
				}

				driver.write(key, newData, true);
				storageJson[key] = newData;
			}
			else
			{
				storageJson[key] = data[key];
			}
		}
	}

	callback();

	await app.sleep(500);
	backup.save();
}

function _config()
{
	config = storage.get('config');

	tempFolder = settings.getTmpFolder();
	cache.setCacheFolder(settings.getCacheFolder());

	return config;
}

async function getDataFromDiskAsync(key, callback = false)
{
	if(syncIgnoreKeys.includes(key) || syncWindows.num === 1 || !driver.path)
		return;

	const data = await driver.read(key);

	if(app.isDifferent(storageJson[key], data))
	{
		storageJson[key] = data;
		setLastUpdate(key);

		if(key === 'config')
			storage.config();

		if(callback)
			callback();
	}

	return;
}

// Periodically get data from disk to keep it updated if multiple windows are open
async function getPeriodicallyFromDisk()
{
	if(syncWindows.num === 1) // Only one instance, no need to sync
		return;

	const data = await driver.readMany(storageKeys);

	for(const key of storageKeys)
	{
		if(app.isDifferent(storageJson[key], data[key]))
		{
			storageJson[key] = data[key];
			setLastUpdate(key);

			if(key === 'config')
				storage.config();
		}
	}
}

setInterval(getPeriodicallyFromDisk, 60000); // Every 60 seconds

function updatedFromOtherInstance(key)
{
	getDataFromDiskAsync(key, function() {

		if(storageChangeCallbacks.has(key))
		{
			for(const callback of storageChangeCallbacks.get(key))
			{
				callback(key);
			}
		}

	});
}

const storageChangeCallbacks = new Map();

function onChangeFromOtherInstance(keys, callback) {

	if(typeof keys === 'string')
		keys = [keys];

	for(const key of keys)
	{
		if(!storageChangeCallbacks.has(key))
			storageChangeCallbacks.set(key, []);

		storageChangeCallbacks.get(key).push(callback);
	}
}

function get(key)
{
	return storageJson[key];
}

function getKey(key, key2)
{
	return storageJson[key][key2];
}

const lastUpdate = new Map();

function setLastUpdate(key)
{
	lastUpdate.set(key, (lastUpdate.get(key) || 0) + 1);
}

function _lastUpdate(key)
{
	return lastUpdate.get(key) || 0;
}

function info()
{
	const toKB = (bytes) => (bytes / (1024 ** 1)).toFixed(1);
	let sizes = '';

	for(const key in storage.storageJson)
	{
		sizes += key+': '+toKB(JSON.stringify(storage.get(key)).length)+'KB\n';
	}

	console.log('');
	console.log('Storage info: {key: size}');
	console.log(sizes);
}

module.exports = {
	start: start,
	config: _config,
	get: get,
	set: set,
	setThrottle: setThrottle,
	lastUpdate: _lastUpdate,
	getKey: getKey,
	setKey: setKey,
	deleteKey: deleteKey,
	push: push,
	storageJson: storageJson,
	updateStorageMD: updateStorageMD,
	parseDefaultObj: parseDefaultObj,
	getLocaleUserLanguage: getLocaleUserLanguage,
	readingPagesConfig: readingPagesConfig,
	changes: changes,
	getDownloadsPath: getDownloadsPath,
	purgeOldAtomic,
	info,
	getDataFromDiskAsync,
	updatedFromOtherInstance,
	storageKeys,
	safe,
	driver,
	backup,
	syncWindows,
	onChangeFromOtherInstance,
};

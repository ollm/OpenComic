const MouseWheel = require(p.join(appDir, '.dist/shortcuts/mouse-wheel.js')),
	macros = require(p.join(appDir, '.dist/shortcuts/macros.mjs')).default,
	presets = require(p.join(appDir, '.dist/reading/presets.mjs')).default;

var shosho = false;
var shoshoMouse = false;
var mouseWheel = false;

var shortcuts = false;

async function loadShoShoObject()
{
	if(shosho) return;

	const contentRight = document.querySelector('.content-right');

	shosho = new ShoSho({
		capture: true,
		target: document,
	});

	shoshoMouse = new ShoSho({
		capture: true,
		target: contentRight,
	});

	mouseWheel = new MouseWheel({
		capture: true,
		target: contentRight,
	});

	window.addEventListener('mousedown', function(event) {

		if(event.button === 1 && !inputIsFocused()) // Middle mouse button
		{
			const buttons = {
				0: 'leftClick',
				1: 'middleClick',
				2: 'rightClick',
			};

			const inContentRight = (event.target.closest('.content-right') || event.target.classList.contains('content-right')) ? true : false;
			const hasMousedown = (event.target.closest('*[onmousedown]') || event.target.hasAttribute('onmousedown')) ? true : false;

			const button = buttons[event.button] ?? 'middleClick';
			const action = getTapZoneAction(event, button);

			if(hasMousedown)
				event.preventDefault();
			else if(inContentRight && action && !config.disableTapZones)
				event.preventDefault();
		}

	}, true);

	return true;
}

function inputIsFocused()
{
	if(document.activeElement && document.activeElement.tagName === 'INPUT')
		return document.activeElement;

	return false;
}

let elementFromPoint = {
	element: false,
	imageIndex: false,
	blankPage: false,
};

function calcEventFromPoint(event = false)
{
	if(event === false)
	{
		elementFromPoint = {
			element: false,
			imageIndex: false,
			blankPage: false,
		};

		return;
	}

	const validCoords = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY);
	const element = validCoords ? document.elementFromPoint(event.clientX, event.clientY) : false;
	const blankPage = (element && element.classList.contains('blank-page')) ? true : false;

	const imageIndex = (element && element.tagName.toLowerCase() === 'img' && element.dataset.index) ? +element.dataset.index : false;

	elementFromPoint = {
		element,
		imageIndex,
		blankPage,
	};
}

function getTapZoneAction(event, button)
{
	const contentRight = template._contentRight();
	const rect = contentRight.getBoundingClientRect();

	let pageX = app.pageX(event) - rect.left;
	let pageY = app.pageY(event) - rect.top;

	if(pageX < 0 || pageY < 0 || pageX > rect.width || pageY > rect.height)
		return false;

	pageY = pageY / rect.height;
	pageX = pageX / rect.width;

	if(config.invertTapZonesInManga && reading.manga())
		pageX = 1 - pageX;

	calcEventFromPoint(event);

	const vertical = (pageY > 0.66666 ? 'bottom' : (pageY > 0.33333 ? 'center' : 'top'));
	const horizontal = (pageX > 0.66666 ? 'right' : (pageX > 0.33333 ? 'center' : 'left'));

	if(process.platform == 'win32' && button === 'middleClick' && (config.middleClickAutoScrollInAllTapZones || (vertical === 'center' && horizontal === 'center' && config.middleClickAutoScrollInCenterTapZone)) && reading.viewIs('scroll'))
		return false;

	const action = shortcuts?.[currentlyRegistered]?.tapZones?.[vertical]?.[horizontal]?.[button];
	return action !== 'disabled' ? shortcuts?.[currentlyRegistered]?.actions?.[action] : false;
}

function clickTapZone(event, button)
{
	if(config.readingShowBarsOnClick)
	{
		const showedSome = reading.showHiddenBars(event, true);
		if(showedSome) return false;
	}

	if(config.disableTapZones)
		return false;

	if(reading.abortClick(event) && button != 'rightClick' && button != 'middleClick')
		return false;

	if(reading.ebookHasSelection)
		return false;

	const sfxElement = (event.target.closest('oc-sfx') || event.target.tagName.toLowerCase() === 'oc-sfx') ? true : false;

	if(sfxElement)
		return false;

	const action = getTapZoneAction(event, button);

	if(action)
		action.function(event);
	else
		return false;

	return true;
}

function shortcutSnackbar(string, status = null)
{
	events.closeSnackbar();
	
	string = string+(status !== null ? ': '+(status ? language.buttons.on : language.buttons.off) : '');

	events.snackbar({
		key: string,
		text: string,
		duration: 2,
		buttons: [
			{
				text: language.buttons.dismiss,
				function: 'events.closeSnackbar();',
			},
		],
	});
}

const mangaInvert =  new Set([
	'ArrowRight',
	'ArrowLeft',
	'KeyD',
	'KeyA',
]);

function loadShortcuts()
{
	const shortcutsReading = function(conf, lang, force) {

		if(force === null) force = !config[conf];
		settings.set(conf, force);
		shortcutSnackbar(language.settings.reading[lang], force);
		reading.reloadAnimated(true);

	}

	const tabsShortcuts = {
		tabsNew: {
			name: language.settings.shortcuts.tabs.new,
			function: function(){
				tabs.new();
				return true;
			},
		},
		tabsClose: {
			name: language.settings.shortcuts.tabs.close,
			function: function(){
				tabs.close();
				return true;
			},
		},
		tabsReopenClosed: {
			name: language.settings.shortcuts.tabs.reopenClosed,
			function: function(){
				tabs.reopenClosed();
				return true;
			},
		},
		tabsGoNext: {
			name: language.settings.shortcuts.tabs.goNext,
			function: function(){
				tabs.goNext();
				return true;
			},
		},
		tabsGoPrev: {
			name: language.settings.shortcuts.tabs.goPrev,
			function: function(){
				tabs.goPrev();
				return true;
			},
		},
		tabsGoTo1: {
			name: language.settings.shortcuts.tabs.goTo1,
			function: function(){
				tabs.goToNumberTab(1);
				return true;
			},
		},
		tabsGoTo2: {
			name: language.settings.shortcuts.tabs.goTo2,
			function: function(){
				tabs.goToNumberTab(2);
				return true;
			},
		},
		tabsGoTo3: {
			name: language.settings.shortcuts.tabs.goTo3,
			function: function(){
				tabs.goToNumberTab(3);
				return true;
			},
		},
		tabsGoTo4: {
			name: language.settings.shortcuts.tabs.goTo4,
			function: function(){
				tabs.goToNumberTab(4);
				return true;
			},
		},
		tabsGoTo5: {
			name: language.settings.shortcuts.tabs.goTo5,
			function: function(){
				tabs.goToNumberTab(5);
				return true;
			},
		},
		tabsGoTo6: {
			name: language.settings.shortcuts.tabs.goTo6,
			function: function(){
				tabs.goToNumberTab(6);
				return true;
			},
		},
		tabsGoTo7: {
			name: language.settings.shortcuts.tabs.goTo7,
			function: function(){
				tabs.goToNumberTab(7);
				return true;
			},
		},
		tabsGoTo8: {
			name: language.settings.shortcuts.tabs.goTo8,
			function: function(){
				tabs.goToNumberTab(8);
				return true;
			},
		},
		tabsGoTo9: {
			name: language.settings.shortcuts.tabs.goTo9,
			function: function(){
				tabs.goToNumberTab(9);
				return true;
			},
		},
		tabsGoToLast: {
			name: language.settings.shortcuts.tabs.goToLast,
			function: function(){
				tabs.goToLastTab();
				return true;
			},
		},
	};

	const appShortcuts = {
		globalCloseApp: {
			name: language.global.contextMenu.closeApp,
			function: function() {
				electronRemote.app.quit();
			},
		},
	};
	
	shortcuts = {
		browse: {
			actionsOrder: [
				'reload',
				'search',
				'searchFilter',
				'prevChapter',
				'nextChapter',
				'goBack',
				'goForwards',
			],
			actions: {
				reload: {
					name: language.reading.prev,
					function: function(){
						dom.reload();
						return true;
					},
				},
				search: {
					name: language.global.search,
					function: function(){
						dom.search.showHide();
						return true;
					},
				},
				searchFilter: {
					name: language.global.search,
					function: function(){
						dom.search.showHide(true);
						return true;
					},
				},
				prevChapter: {
					name: language.reading.prevChapter,
					function: function(){
						dom.goPrevComic();
						return true;
					},
				},
				nextChapter: {
					name: language.reading.nextChapter,
					function: function(){
						dom.goNextComic();
						return true;
					},
				},
				goBack: {
					name: language.global.goBack,
					function: function(){
						gamepad.goBack();
						return true;
					},
				},
				goForwards: {
					name: language.global.goForwards,
					function: function(){
						gamepad.goForwards();
						return true;
					},
				},
				// Tabs
				...tabsShortcuts,
				// App
				...appShortcuts,
			},
			shortcuts: {},
			_shortcuts: {
				'F5': 'reload',
				'Ctrl+F': 'search',
				'Ctrl+G': 'searchFilter',
				'Mouse3': 'goBack',
				'Mouse4': 'goForwards',
				// Tabs
				'Ctrl+T': 'tabsNew',
				'Ctrl+Shift+T': 'tabsReopenClosed',
				'Ctrl+W': 'tabsClose',
				'Ctrl+F4': 'tabsClose',
				'Ctrl+Tab': 'tabsGoNext',
				'Ctrl+Shift+Tab': 'tabsGoPrev',
				'Ctrl+1': 'tabsGoTo1',
				'Ctrl+2': 'tabsGoTo2',
				'Ctrl+3': 'tabsGoTo3',
				'Ctrl+4': 'tabsGoTo4',
				'Ctrl+5': 'tabsGoTo5',
				'Ctrl+6': 'tabsGoTo6',
				'Ctrl+7': 'tabsGoTo7',
				'Ctrl+8': 'tabsGoTo8',
				'Ctrl+9': 'tabsGoTo9',
				'Ctrl+0': 'tabsGoToLast',
			},
			_shortcutsForce: {},
			tapZones: {},
			_tapZones: {},
			gamepad: {},
			_gamepad: {
				'X': 'reload',
				'LB': 'prevChapter',
				'RB': 'nextChapter',
			},
		},
		opds: {
			actionsOrder: [
				'reload',
				'search',
				'goBack',
				'goForwards',
			],
			actions: {
				reload: {
					name: language.reading.prev,
					function: function(){
						dom.reload();
						return true;
					},
				},
				search: {
					name: language.global.search,
					function: function(){
						opds.search.show();
						return true;
					},
				},
				goBack: {
					name: language.global.goBack,
					function: function(){
						gamepad.goBack();
						return true;
					},
				},
				goForwards: {
					name: language.global.goForwards,
					function: function(){
						gamepad.goForwards();
						return true;
					},
				},
				// Tabs
				...tabsShortcuts,
				// App
				...appShortcuts,
			},
			shortcuts: {},
			_shortcuts: {
				'F5': 'reload',
				'Ctrl+F': 'search',
				'Mouse3': 'goBack',
				'Mouse4': 'goForwards',
				// Tabs
				'Ctrl+T': 'tabsNew',
				'Ctrl+Shift+T': 'tabsReopenClosed',
				'Ctrl+W': 'tabsClose',
				'Ctrl+F4': 'tabsClose',
				'Ctrl+Tab': 'tabsGoNext',
				'Ctrl+Shift+Tab': 'tabsGoPrev',
				'Ctrl+1': 'tabsGoTo1',
				'Ctrl+2': 'tabsGoTo2',
				'Ctrl+3': 'tabsGoTo3',
				'Ctrl+4': 'tabsGoTo4',
				'Ctrl+5': 'tabsGoTo5',
				'Ctrl+6': 'tabsGoTo6',
				'Ctrl+7': 'tabsGoTo7',
				'Ctrl+8': 'tabsGoTo8',
				'Ctrl+9': 'tabsGoTo9',
				'Ctrl+0': 'tabsGoToLast',
			},
			_shortcutsForce: {},
			tapZones: {},
			_tapZones: {},
			gamepad: {},
			_gamepad: {
				'X': 'reload',
			},
		},
		reading: {
			actionsOrder: [
				'prev',
				'next',
				'start',
				'end',
				'prevComic',
				'nextComic',
				'openFolder',
				'magnifyingGlass',
				'createAndDeleteBookmark',
				'pageLayout',
				'slide',
				'scroll',
				'roughPageTurn',
				'smoothPageTurn',
				'fade',
				'panels',
				'readingManga',
				'readingWebtoon',
				'doublePage',
				'doNotApplyToHorizontals',
				'blankPage',
				'adjustToWidth',
				'notEnlargeMoreThanOriginalSize',
				'rotate',
				'rotateHorizontals',
				'increaseHorizontalMargin',
				'decreaseHorizontalMargin',
				'panelsFocus',
				'panelsHide',
				'panelsImmersive',
				'ebookLayout',
				'increaseFontSize',
				'decreaseFontSize',
				'hideBarHeader',
				'hideContentLeft',
				'fullscreen',
				'zoomIn',
				'zoomOut',
				'zoomUp',
				'zoomDown',
				'zoomLeft',
				'zoomRight',
				'zoomToTop',
				'zoomToBottom',
				'saveImage',
				'saveAllImages',
				'copyImage',
				'saveBookmarksImages',
				'saveAllBookmarksImages',
				'resetZoom',
				'resetZoomOrPrevZoom',
				'goBack',
				'goForwards',
				'contextMenu',
				'gamepadMenu',

				// Tabs
				'tabsNew',
				'tabsReopenClosed',
				'tabsClose',
				'tabsGoNext',
				'tabsGoPrev',
				'tabsGoTo1',
				'tabsGoTo2',
				'tabsGoTo3',
				'tabsGoTo4',
				'tabsGoTo5',
				'tabsGoTo6',
				'tabsGoTo7',
				'tabsGoTo8',
				'tabsGoTo9',
				'tabsGoToLast',

				// Settings
				'globalZoomSlide',
				'globalZoom',
				'moveZoomWithMouse',
				'scrollWithMouse',
				'goNextPrevChapterWithScroll',
				'turnPagesWithMouseWheel',
				'autodetectWebtoon',

				// App
				'globalCloseApp',
			],
			actionsGroups: [
				{
					name: language.settings.macros.main,
					macro: true,
					items: [

					],
				},
				{
					name: language.reading.pages.presets,
					items: [

					],
				},
				{
					name: language.settings.general,
					items: [
						'prev',
						'next',
						'start',
						'end',
						'prevComic',
						'nextComic',
						'openFolder',
						'magnifyingGlass',
						'createAndDeleteBookmark',
					],
				},
				{
					name: language.reading.pages.pageLayout,
					items: [
						'pageLayout',
						'slide',
						'scroll',
						'roughPageTurn',
						'smoothPageTurn',
						'fade',
						'readingManga',
						'readingWebtoon',
						'doublePage',
						'doNotApplyToHorizontals',
						'blankPage',
						'adjustToWidth',
						'notEnlargeMoreThanOriginalSize',
						'rotate',
						'rotateHorizontals',
						'increaseHorizontalMargin',
						'decreaseHorizontalMargin',
						'panelsFocus',
						'panelsHide',
						'panelsImmersive',
					],
				},
				{
					name: language.reading.pages.ebookLayout,
					items: [
						'ebookLayout',
						'increaseFontSize',
						'decreaseFontSize',
					],
				},
				{
					name: language.settings.shortcuts.screen,
					items: [
						'hideBarHeader',
						'hideContentLeft',
						'fullscreen',
					],
				},
				{
					name: language.settings.shortcuts.zoom,
					items: [
						'zoomIn',
						'zoomOut',
						'zoomUp',
						'zoomDown',
						'zoomLeft',
						'zoomRight',
						'zoomToTop',
						'zoomToBottom',
						'resetZoom',
						'resetZoomOrPrevZoom',
					],
				},
				{
					name: language.settings.navigation.main,
					items: [
						'goBack',
						'goForwards',
					],
				},
				{
					name: language.global.contextMenu.saveImage,
					items: [
						'saveImage',
						'saveAllImages',
						'copyImage',
						'saveBookmarksImages',
						'saveAllBookmarksImages',
					],
				},
				{
					name: language.settings.shortcuts.menus,
					items: [
						'contextMenu',
						'gamepadMenu',
					],
				},
				{
					name: language.settings.shortcuts.tabs.main,
					items: [
						'tabsNew',
						'tabsClose',
						'tabsReopenClosed',
						'tabsGoNext',
						'tabsGoPrev',
						'tabsGoTo1',
						'tabsGoTo2',
						'tabsGoTo3',
						'tabsGoTo4',
						'tabsGoTo5',
						'tabsGoTo6',
						'tabsGoTo7',
						'tabsGoTo8',
						'tabsGoTo9',
						'tabsGoToLast',
					],
				},
				{
					name: language.settings.reading.main,
					items: [
						'globalZoomSlide',
						'globalZoom',
						'moveZoomWithMouse',
						'scrollWithMouse',
						'goNextPrevChapterWithScroll',
						'turnPagesWithMouseWheel',
						'autodetectWebtoon',
					],
				},
				{
					name: language.appName, // TODO: Change this in future with some like more general
					items: [
						'globalCloseApp',
					],
				},
			],
			actions: {
				disabled: { // Disabled action
					name: language.settings.imageInterpolation.disabled,
					function: function(event){

						return false;

					},
				},
				prev: {
					name: language.reading.previous,
					function: function(event){

						const code = event?.code || '';

						if(reading.manga() && !mangaInvert.has(code))
							reading.goNext();
						else
							reading.goPrev();

						return true;

					},
				},
				next: {
					name: language.reading.next,
					function: function(event){

						const code = event?.code || '';

						if(reading.manga() && !mangaInvert.has(code))
							reading.goPrev();
						else
							reading.goNext();

						return true;

					},
				},
				start: {
					name: language.reading.firstPage,
					function: function(event){

						if(!reading.readingViewIs('scroll') || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
						{
							const code = event?.code || '';

							if(reading.manga() && !mangaInvert.has(code))
								reading.goEnd();
							else
								reading.goStart();

							return true;
						}
						else if(!reading.zoomingIn())
						{
							reading.disableOnScroll(false);

							if(reading.scrollNextOrPrevComic(true))
							{
								return true;
							}
							else if(reading.readingViewIs('scroll'))
							{
								reading.goScrollPercent(-30, true);
								return true;
							}
						}

						return false;
					},
				},
				end: {
					name: language.reading.lastPage,
					function: function(event){

						if(!reading.readingViewIs('scroll') || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
						{
							const code = event?.code || '';

							if(reading.manga() && !mangaInvert.has(code))
								reading.goStart();
							else
								reading.goEnd();

							return true;
						}
						else if(!reading.zoomingIn())
						{
							reading.disableOnScroll(false);

							if(reading.scrollNextOrPrevComic(false))
							{
								return true;
							}
							else if(reading.readingViewIs('scroll'))
							{
								reading.goScrollPercent(30, true);
								return true;
							}
						}

						return false;
					},
				},
				prevComic: {
					name: language.reading.prevChapter,
					function: function(event){

						if(!reading.readingViewIs('scroll') || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
						{
							const code = event?.code || '';

							if(reading.manga() && !mangaInvert.has(code))
								reading.goNextComic();
							else
								reading.goPrevComic();

							return true;
						}
						else if(!reading.zoomingIn())
						{
							reading.disableOnScroll(false);
							if(reading.scrollNextOrPrevComic(true)) return true;
						}

						return false;
					},
				},
				nextComic: {
					name: language.reading.nextChapter,
					function: function(event){

						if(!reading.readingViewIs('scroll') || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey)
						{
							const code = event?.code || '';

							if(reading.manga() && !mangaInvert.has(code))
								reading.goPrevComic();
							else
								reading.goNextComic();

							return true;
						}
						else if(!reading.zoomingIn())
						{
							reading.disableOnScroll(false);
							if(reading.scrollNextOrPrevComic(false)) return true;
						}

						return false;
					},
				},
				magnifyingGlass: {
					name: language.reading.magnifyingGlass.main,
					function: function(event, gamepad = false, force = null){
						if(force !== null && force === config.readingMagnifyingGlass) return true;
						reading.activeMagnifyingGlass(null, !!gamepad);
						return true;
					},
					state: () => config.readingMagnifyingGlass,
					forzable: true,
				},
				hideBarHeader: {
					name: language.reading.moreOptions.hideBarHeader,
					function: function(event, gamepad, force = null){
						if(force !== null && force === reading.getHideContent().hideBarHeader) return true;
						reading.hideBarHeader();
						return true;
					},
					state: () => reading.getHideContent().hideBarHeader,
					forzable: true,
				},
				hideContentLeft: {
					name: language.reading.moreOptions.hideContentLeft,
					function: function(event, gamepad, force = null){
						if(force !== null && force === reading.getHideContent().hideContentLeft) return true;
						reading.hideContentLeft();
						return true;
					},
					state: () => reading.getHideContent().hideContentLeft,
					forzable: true,
				},
				createAndDeleteBookmark: {
					name: language.reading.addBookmark,
					function: function(event, gamepad, force = null){
						reading.createAndDeleteBookmark(false, force);
						return true;
					},
					state: () => reading.currentPageIsBookmark(),
					forzable: true,
				},
				zoomIn: {
					name: language.menu.view.zoomIn,
					function: function(event){

						const delta = Math.abs(event.deltaX || event.deltaY);

						if(event instanceof WheelEvent)
							reading.zoomIn(true, false, delta);
						else
							reading.zoomIn(true, true);

						return true;
					},
				},
				zoomOut: {
					name: language.menu.view.zoomOut,
					function: function(event){

						const delta = Math.abs(event.deltaX || event.deltaY);

						if(event instanceof WheelEvent)
							reading.zoomOut(true, false, delta);
						else
							reading.zoomOut(true, true);

						return true;
					},
				},
				zoomUp: {
					name: language.menu.view.zoomUp,
					function: function(event){
						const delta = Math.abs(event.deltaY);
						reading.zoomUp(delta || undefined, true);
						return true;
					},
				},
				zoomDown: {
					name: language.menu.view.zoomDown,
					function: function(event){
						const delta = Math.abs(event.deltaY);
						reading.zoomDown(delta || undefined, true);
						return true;
					},
				},
				zoomLeft: {
					name: language.menu.view.zoomLeft,
					function: function(event){
						const delta = Math.abs(event.deltaX);
						reading.zoomLeft(delta || undefined, true);
						return true;
					},
				},
				zoomRight: {
					name: language.menu.view.zoomRight,
					function: function(event){
						const delta = Math.abs(event.deltaX);
						reading.zoomRight(delta || undefined, true);
						return true;
					},
				},
				zoomToTop: {
					name: language.menu.view.zoomToTop,
					function: function(event){
						reading.zoomUp(99999, true);
						return true;
					},
				},
				zoomToBottom: {
					name: language.menu.view.zoomToBottom,
					function: function(event){
						reading.zoomDown(99999, true);
						return true;
					},
				},
				resetZoom: { // resetZoomOrOriginalSize
					name: language.menu.view.resetZoom+'<br>'+language.menu.view.originalSize,
					function: function(){
						let center = true;
						if(event instanceof PointerEvent) center = false;
						reading.resetZoomOrOriginalSize(true, true, center);
						return true;
					},
				},
				resetZoomOrPrevZoom: {
					name: language.menu.view.resetZoom+'<br>'+language.menu.view.prevZoom,
					function: function(){
						let center = true;
						if(event instanceof PointerEvent) center = false;
						reading.resetZoomOrPrevZoom(true, true, center);
						return true;
					},
				},
				fullscreen: {
					name: language.menu.view.toggleFullScreen,
					function: function(event, gamepad, force = null){
						fullScreen(force);
						return true;
					},
					state: () => isFullScreen,
					forzable: true,
				},
				goBack: {
					name: language.global.goBack,
					function: function(){
						gamepad.goBack();
						return true;
					},
				},
				goForwards: {
					name: language.global.goForwards,
					function: function(){
						gamepad.goForwards();
						return true;
					},
				},
				openFolder: {
					name: language.menu.file.openFolder,
					function: function(){
						reading.openFolder();
						return true;
					},
				},
				gamepadMenu: {
					name: language.settings.shortcuts.gamepadMenu,
					function: function(){
						gamepad.showMenu();
						return true;
					},
				},
				contextMenu: {
					name: language.settings.shortcuts.contextMenu,
					function: function(event, gamepad = false){
						reading.contextMenu.show(event, !!gamepad);
						return true;
					},
				},
				pageLayout: {
					name: language.reading.pages.pageLayout,
					function: function(){

						reading.loadReadingPages(false, false, 'page-layout');
						events.activeMenu('#reading-pages', '.bar-right-buttons .button-page-layout', 'right');
						events.eventsTab();

						return true;
					},
				},
				slide: {
					name: language.reading.pages.slide,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'slide', false);

						shortcutSnackbar(language.reading.pages.slide);

						return true;
					},
				},
				scroll: {
					name: language.reading.pages.scroll,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'scroll', false);

						shortcutSnackbar(language.reading.pages.scroll);

						return true;
					},
				},
				roughPageTurn: {
					name: language.reading.pages.roughPageTurn,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'rough-page-turn', false);

						shortcutSnackbar(language.reading.pages.roughPageTurn);

						return true;
					},
				},
				smoothPageTurn: {
					name: language.reading.pages.smoothPageTurn,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'smooth-page-turn', false);

						shortcutSnackbar(language.reading.pages.smoothPageTurn);

						return true;
					},
				},
				fade: {
					name: language.reading.pages.fade,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'fade', false);

						shortcutSnackbar(language.reading.pages.fade);

						return true;
					},
				},
				panels: {
					name: language.reading.pages.panels,
					function: function(){

						if(_config.readingWebtoon) reading.changePagesView(9, false, false);
						reading.changePagesView(1, 'panels', false);

						shortcutSnackbar(language.reading.pages.panels);

						return true;
					},
				},
				readingManga: {
					name: language.reading.pages.readingManga,
					function: function(event, gamepad = false, force = null){

						if(force !== null && force === _config.readingManga) return true;

						if(!_config.readingWebtoon)
						{
							reading.changePagesView(8, !_config.readingManga, false);
							shortcutSnackbar(language.reading.pages.readingManga, _config.readingManga);
						}

						return true;
					},
					state: () => _config.readingManga,
					forzable: true,
				},
				readingWebtoon: {
					name: language.reading.pages.readingWebtoon,
					function: function(event, gamepad = false, force = null){

						reading.changePagesView(9, !_config.readingWebtoon, false);
						shortcutSnackbar(language.reading.pages.readingWebtoon, _config.readingWebtoon);

						return true;
					},
					state: () => _config.readingWebtoon,
					forzable: true,
				},
				doublePage: {
					name: language.reading.pages.doublePage,
					function: function(event, gamepad = false, force = null){
						
						if(force !== null && force === _config.readingDoublePage) return true;
						
						if(!_config.readingWebtoon)
						{
							reading.changePagesView(6, !_config.readingDoublePage, false);
							shortcutSnackbar(language.reading.pages.doublePage, _config.readingDoublePage);
						}

						return true;
					},
					state: () => _config.readingDoublePage,
					forzable: true,
				},
				doNotApplyToHorizontals: {
					name: language.reading.pages.doNotApplyToHorizontals+' ('+language.reading.pages.doublePage+')',
					function: function(event, gamepad = false, force = null){

						if(force !== null && force === _config.readingDoNotApplyToHorizontals) return true;

						if(!_config.readingWebtoon && _config.readingDoublePage)
						{
							reading.changePagesView(7, !_config.readingDoNotApplyToHorizontals, false);
							shortcutSnackbar(language.reading.pages.doNotApplyToHorizontals, _config.readingDoNotApplyToHorizontals);
						}

						return true;
					},
					state: () => _config.readingDoNotApplyToHorizontals,
					forzable: true,
				},
				blankPage: {
					name: language.reading.pages.blankPage+' ('+language.reading.pages.doublePage+')',
					function: function(event, gamepad = false, force = null){

						if(force !== null && force === _config.readingBlankPage) return true;

						if(!_config.readingWebtoon && _config.readingDoublePage)
						{
							reading.changePagesView(12, !_config.readingBlankPage, false);
							shortcutSnackbar(language.reading.pages.blankPage, _config.readingBlankPage);
						}

						return true;
					},
					state: () => _config.readingBlankPage,
					forzable: true,
				},
				adjustToWidth: {
					name: language.reading.pages.adjustToWidth+' ('+language.reading.pages.scroll+')',
					function: function(event, gamepad = false, force = null){

						if(force !== null && force === _config.readingViewAdjustToWidth) return true;

						if(reading.readingViewIs('scroll') && !_config.readingWebtoon)
						{
							reading.changePagesView(3, !_config.readingViewAdjustToWidth, false);
							shortcutSnackbar(language.reading.pages.adjustToWidth, _config.readingViewAdjustToWidth);
						}

						return true;
					},
					state: () => _config.readingViewAdjustToWidth,
					forzable: true,
				},
				notEnlargeMoreThanOriginalSize: {
					name: language.reading.pages.notEnlargeMoreThanOriginalSize,
					function: function(event, gamepad = false, force = null){

						if(force !== null && force === _config.readingNotEnlargeMoreThanOriginalSize) return true;

						reading.changePagesView(18, !_config.readingNotEnlargeMoreThanOriginalSize, false);
						shortcutSnackbar(language.reading.pages.notEnlargeMoreThanOriginalSize, _config.readingNotEnlargeMoreThanOriginalSize);

						return true;
					},
					state: () => _config.readingNotEnlargeMoreThanOriginalSize,
					forzable: true,
				},
				rotate: {
					name: language.reading.pages.rotate,
					function: function(){

						const _rotate = [2, 0, 3, 1];
						const rotate = _rotate[_config.readingRotate];

						reading.changePagesView(22, rotate, false);
						shortcutSnackbar(language.reading.pages.rotate, rotate);

						return true;
					},
				},
				rotateHorizontals: {
					name: language.reading.pages.rotateHorizontals,
					function: function(event){

						const _rotate = [2, 0, 3, 1];
						const rotate = _rotate[_config.readingRotateHorizontals];

						if(force !== null)

						reading.changePagesView(19, rotate, false);
						shortcutSnackbar(language.reading.pages.rotateHorizontals, _config.readingRotateHorizontals);

						return true;
					},
				},
				increaseHorizontalMargin: {
					name: language.reading.pages.increaseHorizontalMargin,
					function: function(){

						let margin = _config.readingMargin.left + 10;

						if(margin > config.readingMaxMargin)
							margin = config.readingMaxMargin;

						reading.changePagesView(10, margin, true);

						return true;
					},
				},
				decreaseHorizontalMargin: {
					name: language.reading.pages.decreaseHorizontalMargin,
					function: function(){

						let margin = _config.readingMargin.left - 10;

						if(margin < 0)
							margin = 0;

						reading.changePagesView(10, margin, true);

						return true;
					},
				},
				panelsFocus: {
					name: language.reading.pages.panels+' ('+language.reading.panels.focus+')',
					function: function(){

						reading.panels.change('type', 'focus'),
						shortcutSnackbar(language.reading.pages.panels+' ('+language.reading.panels.focus+')');

						return true;
					},
				},
				panelsHide: {
					name: language.reading.pages.panels+' ('+language.reading.panels.hide+')',
					function: function(){

						reading.panels.change('type', 'hide');
						shortcutSnackbar(language.reading.pages.panels+' ('+language.reading.panels.hide+')');

						return true;
					},
				},
				panelsImmersive: {
					name: language.reading.pages.panels+' ('+language.reading.panels.immersive+')',
					function: function(){

						reading.panels.change('type', 'immersive');
						shortcutSnackbar(language.reading.pages.panels+' ('+language.reading.panels.immersive+')');

						return true;
					},
				},
				ebookLayout: {
					name: language.reading.pages.ebookLayout,
					function: function(){

						reading.loadReadingPages(false, false, 'ebook-layout');
						events.activeMenu('#reading-pages', '.bar-right-buttons .button-ebook-layout', 'right');
						events.eventsTab();

						return true;
					},
				},
				increaseFontSize: {
					name: language.reading.pages.increaseFontSize,
					function: function(){
						reading.ebook.increase('fontSize');
						return true;
					},
				},
				decreaseFontSize: {
					name: language.reading.pages.decreaseFontSize,
					function: function(){
						reading.ebook.decrease('fontSize');
						return true;
					},
				},
				saveImage: {
					name: language.global.contextMenu.saveImage,
					function: function(event){
						reading.contextMenu.saveImage();
						return true;
					},
				},
				saveAllImages: {
					name: language.global.contextMenu.saveAllImages,
					function: function(event){
						reading.contextMenu.saveAllImages();
						return true;
					},
				},
				copyImage: {
					name: language.global.contextMenu.copyImage,
					function: function(event){
						reading.contextMenu.copyImageToClipboard();
						return true;
					},
				},
				saveBookmarksImages: {
					name: language.global.contextMenu.saveBookmarksImages,
					function: function(event){
						reading.contextMenu.saveBookmarksImages(true);
						return true;
					},
				},
				saveAllBookmarksImages: {
					name: language.global.contextMenu.saveAllBookmarksImages,
					function: function(event){
						reading.contextMenu.saveAllBookmarksImages(true);
						return true;
					},
				},
				// Tabs
				...tabsShortcuts,
				// App
				...appShortcuts,
				// Settings
				globalZoomSlide: {
					name: language.settings.reading.globalZoomSlide,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingGlobalZoomSlide', 'globalZoomSlide', force);

					},
					state: () => config.readingGlobalZoomSlide,
					forzable: true,
				},
				globalZoom: {
					name: language.settings.reading.globalZoom,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingGlobalZoom', 'globalZoom', force);

					},
					state: () => config.readingGlobalZoom,
					forzable: true,
				},
				moveZoomWithMouse: {
					name: language.settings.reading.moveZoomWithMouse,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingMoveZoomWithMouse', 'moveZoomWithMouse', force);

					},
					state: () => config.readingMoveZoomWithMouse,
					forzable: true,
				},
				scrollWithMouse: {
					name: language.settings.reading.scrollWithMouse,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingScrollWithMouse', 'scrollWithMouse', force);

					},
					state: () => config.readingScrollWithMouse,
					forzable: true,
				},
				goNextPrevChapterWithScroll: {
					name: language.settings.reading.goNextPrevChapterWithScroll,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingGoNextPrevChapterWithScroll', 'goNextPrevChapterWithScroll', force);

					},
					state: () => config.readingGoNextPrevChapterWithScroll,
					forzable: true,
				},
				turnPagesWithMouseWheel: {
					name: language.settings.reading.turnPagesWithMouseWheel,
					function: function(event, gamepad = false, force = null) {

						if(force === null) force = !settings.getTurnPagesWithMouseWheelShortcut();
						settings.setTurnPagesWithMouseWheelShortcut(force, false);
						shortcutSnackbar(language.settings.reading.turnPagesWithMouseWheel, force);
						reading.reloadAnimated(true);
					},
					state: () => settings.getTurnPagesWithMouseWheelShortcut(),
					forzable: true,
				},
				autodetectWebtoon: {
					name: language.settings.reading.autodetectWebtoon,
					function: function(event, gamepad = false, force = null) {

						shortcutsReading('readingAutodetectWebtoon', 'autodetectWebtoon', force);

					},
					state: () => config.readingAutodetectWebtoon,
					forzable: true,
				},

				// Mouse
				leftClick: {
					name: '',
					function: function(event){
						return clickTapZone(event, 'leftClick');
					},
				},
				rightClick: {
					name: '',
					function: function(event){
						if(event.button == 2 && event.type != 'contextmenu') return false;
						return clickTapZone(event, 'rightClick');
					},
				},
				middleClick: {
					name: '',
					function: function(event){
						return clickTapZone(event, 'middleClick');
					},
				},
			},
			shortcuts: {},
			_shortcuts: {
				'Left': 'prev',
				'Mouse4': 'prev',
				'Right': 'next',
				'Space': 'next',
				'Mouse3': 'next',
				'Up': 'start',
				//'W': 'start',
				'Home': 'start',
				'Down': 'end',
				//'S': 'end',
				'End': 'end',
				'Ctrl+Up': 'prevComic',
				'Ctrl+Left': 'prevComic',
				'Ctrl+Down': 'nextComic',
				'Ctrl+Right': 'nextComic',
				'Enter': 'openFolder',
				'M': 'magnifyingGlass',
				'B': 'hideBarHeader',
				'H': 'hideBarHeader',
				'L': 'hideContentLeft',
				'P': 'hideContentLeft',
				'B': 'createAndDeleteBookmark',
				'C': 'contextMenu',
				'Ctrl+P': 'pageLayout',
				'Shift+1': 'pageLayout',
				'Shift+2': 'slide',
				'Shift+3': 'scroll',
				'Shift+4': 'roughPageTurn',
				'Shift+5': 'smoothPageTurn',
				'Shift+6': 'fade',
				'Shift+7': 'panels',
				'Ctrl+M': 'readingManga',
				'Ctrl+W': 'readingWebtoon',
				'Ctrl+D': 'doublePage',
				'Ctrl+H': 'doNotApplyToHorizontals',
				'Ctrl+B': 'blankPage',
				'Ctrl+A': 'adjustToWidth',
				'Ctrl+L': 'notEnlargeMoreThanOriginalSize',
				'Ctrl+R': 'rotate',
				'Shift+R': 'rotateHorizontals',
				'Ctrl+.': 'increaseHorizontalMargin',
				'Ctrl+,': 'decreaseHorizontalMargin',
				'Shift+F': 'panelsFocus',
				'Shift+H': 'panelsHide',
				'Shift+I': 'panelsImmersive',
				'Shift+G': 'panelsImmersive',
				'Shift+E': 'ebookLayout',
				'Shift+.': 'increaseFontSize',
				'Shift+,': 'decreaseFontSize',
				'Q': 'zoomIn',
				'E': 'zoomOut',
				'A': 'zoomRight',
				'D': 'zoomLeft',
				'W': 'zoomUp',
				'S': 'zoomDown',
				'Shift+A': 'zoomRight',
				'Shift+D': 'zoomLeft',
				'Shift+W': 'zoomToTop',
				'Shift+S': 'zoomToBottom',
				'Ctrl+Shift+W': 'zoomToTop',
				'Ctrl+Shift+S': 'zoomToBottom',
				'Z': 'resetZoom',
				'X': 'resetZoomOrPrevZoom',
				'Esc': 'goBack',
				'Backspace': 'goBack',
				'Ctrl+S': 'saveImage',
				'Ctrl+C': 'copyImage',
				'F11': 'fullscreen',
				'G': 'gamepadMenu',
				'MouseUp': 'zoomIn',
				'MouseDown': 'zoomOut',
				'Ctrl+MouseUp': 'zoomIn',
				'Ctrl+MouseDown': 'zoomOut',
				'Shift+MouseUp': 'zoomUp',
				'Shift+MouseDown': 'zoomDown',
				'Shift+MouseLeft': 'zoomLeft',
				'Shift+MouseRight': 'zoomRight',
				'Alt+MouseUp': 'prev',
				'Alt+MouseDown': 'next',
				'Ctrl+RightClick': 'contextMenu',
				'Alt+1': 'preset-0',
				// Tabs
				'Ctrl+T': 'tabsNew',
				'Ctrl+Shift+T': 'tabsReopenClosed',
				'Ctrl+W': 'tabsClose',
				'Ctrl+F4': 'tabsClose',
				'Ctrl+Tab': 'tabsGoNext',
				'Ctrl+Shift+Tab': 'tabsGoPrev',
				'Ctrl+1': 'tabsGoTo1',
				'Ctrl+2': 'tabsGoTo2',
				'Ctrl+3': 'tabsGoTo3',
				'Ctrl+4': 'tabsGoTo4',
				'Ctrl+5': 'tabsGoTo5',
				'Ctrl+6': 'tabsGoTo6',
				'Ctrl+7': 'tabsGoTo7',
				'Ctrl+8': 'tabsGoTo8',
				'Ctrl+9': 'tabsGoTo9',
				'Ctrl+0': 'tabsGoToLast',
			},
			_shortcutsForce: {
				'LeftClick': 'leftClick',
				'RightClick': 'rightClick',
				'MiddleClick': 'middleClick',
			},
			tapZones: {},
			_tapZones: {
				top: {
					left: {
						leftClick: 'prev',
						rightClick: 'next',
						middleClick: 'resetZoom',
					},
					center: {
						leftClick: 'resetZoom',
						rightClick: 'contextMenu',
						middleClick: 'resetZoom',
					},
					right: {
						leftClick: 'next',
						rightClick: 'prev',
						middleClick: 'resetZoom',
					},
				},
				center: {
					left: {
						leftClick: 'prev',
						rightClick: 'next',
						middleClick: 'resetZoom',
					},
					center: {
						leftClick: 'resetZoom',
						rightClick: 'contextMenu',
						middleClick: 'resetZoom',
					},
					right: {
						leftClick: 'next',
						rightClick: 'prev',
						middleClick: 'resetZoom',
					},
				},
				bottom: {
					left: {
						leftClick: 'prev',
						rightClick: 'next',
						middleClick: 'resetZoom',
					},
					center: {
						leftClick: 'resetZoom',
						rightClick: 'contextMenu',
						middleClick: 'resetZoom',
					},
					right: {
						leftClick: 'next',
						rightClick: 'prev',
						middleClick: 'resetZoom',
					},
				},
			},
			gamepad: {},
			_gamepad: {
				'A': 'createAndDeleteBookmark',
				'B': 'goBack',
				'X': 'hideContentLeft',
				'Y': 'hideBarHeader',
				'LB': 'prev',
				'RB': 'next',
				'LT': 'zoomOut',
				'RT': 'zoomIn',
				'View': 'magnifyingGlass',
				'Menu': 'gamepadMenu',
				'L': 'resetZoom',
				'R': 'fullscreen',
				'Up': 'start',
				'Down': 'end',
				'Left': 'prev',
				'Right': 'next',
				'Xbox': 'gamepadMenu',
			},
		},
	}

	// Macros
	const _macros = storage.get('macros') || {};
	shortcuts.reading.actionsGroups[0].items = Object.keys(_macros);

	for(const key in _macros)
	{
		shortcuts.reading.actions[key] = {
			name: _macros[key].name,
			function: function(event, gamepad, force = null, fromMacro = false, deep = 0){
				macros.run(key, force, fromMacro, deep);
				return true;
			},
			state: () => macros.state(key).state,
			forzable: true,
		};
	}

	// Presets
	const _presets = presets.list();
	shortcuts.reading.actionsGroups[1].items = Object.keys(_presets);

	for(const key in _presets)
	{
		shortcuts.reading.actions[key] = {
			name: _presets[key].name,
			function: function(event, gamepad, force = null, fromMacro = false){
				presets.set(key);
				return true;
			},
		};
	}

	// Load here from saved
	let _shortcuts = storage.get('shortcuts');

	for(let section in shortcuts)
	{
		// Shortcuts
		for(let shortcut in _shortcuts[section]?.shortcuts)
		{
			shortcuts[section].shortcuts[shortcut] = _shortcuts[section].shortcuts[shortcut];
		}

		// Set not configured shortcuts
		for(let shortcut in shortcuts[section]._shortcuts)
		{
			let action = shortcuts[section]._shortcuts[shortcut];

			if(!inArray(action, _shortcuts[section]?.actionsConfigured || []) && !_shortcuts[section]?.shortcuts[shortcut])
				shortcuts[section].shortcuts[shortcut] = action;
		}

		// Set force shortcuts
		for(let shortcut in shortcuts[section]._shortcutsForce)
		{
			let action = shortcuts[section]._shortcutsForce[shortcut];
			shortcuts[section].shortcuts[shortcut] = action;
		}

		// Tap zones
		for(let shortcut in _shortcuts[section]?.tapZones)
		{
			shortcuts[section].tapZones[shortcut] = _shortcuts[section].tapZones[shortcut];
		}

		// Set not configured tap zones
		for(let shortcut in shortcuts[section]._tapZones)
		{
			let action = shortcuts[section]._tapZones[shortcut];

			if(!_shortcuts[section]?.tapZones || !_shortcuts[section]?.tapZones[shortcut])
				shortcuts[section].tapZones[shortcut] = action;
		}

		// Gamepad
		for(let button in _shortcuts[section]?.gamepad)
		{
			shortcuts[section].gamepad[button] = _shortcuts[section].gamepad[button];
		}

		// Set not configured gamepad
		for(let button in shortcuts[section]._gamepad)
		{
			let action = shortcuts[section]._gamepad[button];

			if(!inArray(action, _shortcuts[section]?.actionsConfigured || []) && !_shortcuts[section]?.gamepad[button])
				shortcuts[section].gamepad[button] = action;
		}
	}
}

var currentlyRegistered = false;

async function register(section = 'reading', force = false)
{
	if(currentlyRegistered === section && !force)
		return;

	await loadShoSho();
	loadShoShoObject();
	loadShortcuts();

	shosho.reset();
	shoshoMouse.reset();
	mouseWheel.reset();

	let readingGlobalShortcuts = {};

	// Apply custom tabs and app shortcuts (global) from the reading section to other sections
	if(section !== 'reading')
	{
		const readingShortcuts = shortcuts['reading'].shortcuts;

		readingGlobalShortcuts = Object.fromEntries(
			Object.entries(readingShortcuts).filter(([shortcut, value]) => value.startsWith('tabs') || value.startsWith('global'))
		);

		console.log(readingGlobalShortcuts);
	}

	const _shortcuts = Object.assign({}, readingGlobalShortcuts, shortcuts[section].shortcuts);

	for(let shortcut in _shortcuts)
	{
		let actionKey = _shortcuts[shortcut];
		let action = shortcuts[section].actions[actionKey];

		const callback = function(event) {

			if(inputIsFocused() || (section === 'reading' && !reading.isLoaded()))
				return false;

			macros.cancel();
			return action.function(event);

		}

		if(isMouseShortcut(shortcut))
			shoshoMouse.register(shortcut, callback);
		else if(isMouseWheelShortcut(shortcut))
			mouseWheel.register(shortcut, callback);
		else
			shosho.register(shortcut, callback);
	}

	shosho.start();
	shoshoMouse.start();
	mouseWheel.start();

	// Gamepad
	gamepad.reset('shortcuts');

	for(let button in shortcuts[section].gamepad)
	{
		let actionKey = shortcuts[section].gamepad[button];
		let action = shortcuts[section].actions[actionKey];

		gamepad.setButtonEvent('shortcuts', gamepad.buttonKey(button), action.function);
	}

	currentlyRegistered = section;
}

function unregister(force = false)
{
	if(!force || currentlyRegistered !== false)
	{
		shosho.reset();
		shoshoMouse.reset();
		gamepad.reset('shortcuts');
		currentlyRegistered = false;
	}
}

var mouse = [
	'LeftClick',
	'RightClick',
	'ClickLeft',
	//'MouseLeft',
	'ClickMiddle',
	'MouseMiddle',
	'ClickRight',
	//'MouseRight',
];

var mouseRegexp = new RegExp(mouse.join('|'), 'iu');

function isMouseShortcut(shortcut)
{
	return mouseRegexp.test(shortcut);
}

function isMouseWheelShortcut(shortcut)
{
	return /MouseUp|MouseDown|MouseLeft|MouseRight/.test(shortcut);
}

var modifiers = [
	'Ctrl',
	'Meta',
	'§',
	'OS',
	'Alt',
	'Shift',
];

var modifiersRegexp = new RegExp('(?:'+modifiers.join('|')+')$', 'iu');

var dispose = false, disposeMouseWheel = false;

function record(callback)
{
	if(dispose) return;

	dispose = shosho.record(function(shortcut){

		shortcut = ShoSho.format(shortcut, 'short-inflexible-nondirectional');

		if(!modifiersRegexp.test(shortcut))
		{
			callback(shortcut);

			dispose();
			disposeMouseWheel();

			setTimeout(function(){
				dispose = false;
				disposeMouseWheel = false;
			}, 100);
		}

	});

	disposeMouseWheel = mouseWheel.record(function(shortcut){

		callback(shortcut);

		dispose();
		disposeMouseWheel();

		setTimeout(function(){
			dispose = false;
			disposeMouseWheel = false;
		}, 100);

	});
}

function stopRecord()
{
	if(dispose)
	{
		dispose();
		dispose = false;
	}
}

function change(section, action, current, shortcut)
{
	if(!shortcuts[section])
		loadShortcuts();

	let saved = storage.getKey('shortcuts', section) || {};

	saved.gamepad = shortcuts[section].gamepad;

	saved.actionsConfigured = [];

	for(let key in shortcuts[section].actionsOrder)
	{
		saved.actionsConfigured.push(shortcuts[section].actionsOrder[key]);
	}

	saved.shortcuts = {};

	for(let key in shortcuts[section].shortcuts)
	{
		if(key === current && shortcut)
			saved.shortcuts[shortcut] = action;
		else if(key !== shortcut && key !== current)
			saved.shortcuts[key] = shortcuts[section].shortcuts[key];
	}

	if(!current && shortcut)
		saved.shortcuts[shortcut] = action;

	storage.setKey('shortcuts', section, saved);
	loadShortcuts();
}

function changeGamepad(section, action, current, button)
{
	let saved = storage.getKey('shortcuts', section) || {};

	saved.shortcuts = shortcuts[section].shortcuts;

	saved.actionsConfigured = [];

	for(let key in shortcuts[section].actionsOrder)
	{
		saved.actionsConfigured.push(shortcuts[section].actionsOrder[key]);
	}

	saved.gamepad = {};

	for(let key in shortcuts[section].gamepad)
	{
		if(key === current && button)
			saved.gamepad[button] = action;
		else if(key !== button && key !== current)
			saved.gamepad[key] = shortcuts[section].gamepad[key];
	}

	if(!current && button)
		saved.gamepad[button] = action;

	storage.setKey('shortcuts', section, saved);
	loadShortcuts();
}

function changeTapZone(section, vertical, horizontal, button, action)
{
	const saved = storage.getKey('shortcuts', section) || {};

	saved.tapZones = shortcuts[section].tapZones;
	saved.tapZones[vertical][horizontal][button] = action;

	storage.setKey('shortcuts', section, saved);
	loadShortcuts();
}

function restoreDefaults()
{
	const saved = storage.get('shortcuts');

	saved.browse.actionsConfigured = [];
	saved.browse.shortcuts = {};
	saved.browse.gamepad = {};

	saved.opds.actionsConfigured = [];
	saved.opds.shortcuts = {};
	saved.opds.gamepad = {};

	saved.reading.actionsConfigured = [];
	saved.reading.shortcuts = {};
	saved.reading.gamepad = {};

	storage.set('shortcuts', saved);
}

function restoreDefaultsTapZones()
{
	const saved = storage.get('shortcuts');

	saved.browse.tapZones = {};
	saved.opds.tapZones = {};
	saved.reading.tapZones = {};

	storage.set('shortcuts', saved);
}

var _currentlyRegistered = false, pauseST = false;

function play()
{
	clearTimeout(pauseST);

	if(_currentlyRegistered)
	{
		register(_currentlyRegistered);
		currentlyRegistered = _currentlyRegistered;
	}
	
	_currentlyRegistered = false;
}

function pause()
{
	clearTimeout(pauseST);

	_currentlyRegistered = currentlyRegistered;

	pauseST = setTimeout(function(){

		unregister(true);

	}, 50);
}

module.exports = {
	register: register,
	unregister: unregister,
	shortcuts: function(){loadShortcuts(); return shortcuts;},
	record: record,
	stopRecord: stopRecord,
	change: change,
	changeGamepad: changeGamepad,
	changeTapZone: changeTapZone,
	restoreDefaults: restoreDefaults,
	restoreDefaultsTapZones: restoreDefaultsTapZones,
	play: play,
	pause: pause,
	inputIsFocused: inputIsFocused,
	calcEventFromPoint: calcEventFromPoint,
	get elementFromPoint() {return elementFromPoint;},
};
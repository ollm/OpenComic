const render = require(p.join(appDir, '.dist/reading/render.js')),
	filters = require(p.join(appDir, '.dist/reading/filters.js')),
	ai = require(p.join(appDir, '.dist/reading/ai.js')),
	music = require(p.join(appDir, '.dist/reading/music.js')),
	contextMenu = require(p.join(appDir, '.dist/reading/context-menu.js')),
	pageTransitions = require(p.join(appDir, '.dist/reading/page-transitions.js')),
	readingEbook = require(p.join(appDir, '.dist/reading/ebook.js')),
	sidebar = require(p.join(appDir, '.dist/reading/sidebar.js')),
	discord = require(p.join(appDir, '.dist/reading/discord.js')),
	progress = require(p.join(appDir, '.dist/reading/progress.js')),
	doublePage = require(p.join(appDir, '.dist/reading/double-page.js')),
	view = require(p.join(appDir, '.dist/reading/view.mjs')).default,
	panels = require(p.join(appDir, '.dist/reading/panels.mjs')).default,
	animate = require(p.join(appDir, '.dist/animate.mjs')).default;


var items = [], imagesData = {}, imagesDataClip = {}, imagesPath = {}, imagesNum = 0, contentNum = 0, imagesNumLoad = 0, currentIndex = 1, imagesDistribution = [], currentPageXY = {x: 0, y: 0}, currentMousePosition = {pageX: 0, pageY: 0}, currentPage = 0;

let currentComics = [];
let tabIncognito = false;

function setCurrentComics(comics)
{
	currentComics = {};

	for(let key in comics)
	{
		currentComics[comics[key].index] = comics[key];
	}
}

let prevChangeHeaderButtons = {};

function changeHeaderButtons(scrollInStart = null, scrollInEnd = null)
{
	let canGoPrev = true, canGoNext = true, prevIsPrevComic = false, nextIsNextComic = false;

	let barHeader = template._barHeader();

	let lastPage = barHeader.querySelector('.button-last-page');
	let next = barHeader.querySelector('.button-next');
	let prev = barHeader.querySelector('.button-prev');
	let firstPage = barHeader.querySelector('.button-first-page');

	if((scrollInStart === null || scrollInStart) && currentIndex == 1 && !((readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)) && currentPageVisibility > 0))
	{
		if(readingManga())
		{
			prevIsPrevComic = true;
			canGoPrev = dom.nextComic();
		}
		else
		{
			prevIsPrevComic = true;
			canGoPrev = dom.previousComic();
		}
	}

	if((scrollInEnd === null || scrollInEnd) && currentIndex == view.distribution.total && !((readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)) && currentPageVisibility < maxPageVisibility))
	{
		if(readingManga())
		{
			nextIsNextComic = true;
			canGoNext = dom.previousComic();
		}
		else
		{
			nextIsNextComic = true;
			canGoNext = dom.nextComic();
		}
	}

	let currentChangeHeaderButtons = {
		prevIsPrevComic: prevIsPrevComic,
		nextIsNextComic: nextIsNextComic,
		canGoPrev: canGoPrev,
		canGoNext: canGoNext,
		readingManga: readingManga(),
	};

	if(!isEqual(prevChangeHeaderButtons, currentChangeHeaderButtons))
	{
		dom.this([prev, firstPage]).class(!canGoPrev, 'disable-pointer');
		dom.this([next, lastPage]).class(!canGoNext, 'disable-pointer');

		firstPage.innerHTML = prevIsPrevComic ? 'skip_previous' : 'first_page';
		lastPage.innerHTML = nextIsNextComic ? 'skip_next' : 'last_page';

		prev.setAttribute('hover-text', readingManga() ? language.reading.next : language.reading.previous);
		next.setAttribute('hover-text', readingManga() ? language.reading.previous : language.reading.next);
		firstPage.setAttribute('hover-text', readingManga() ? (prevIsPrevComic ? language.reading.nextChapter : language.reading.lastPage) : (prevIsPrevComic ? language.reading.prevChapter : language.reading.firstPage));
		lastPage.setAttribute('hover-text', readingManga() ? (nextIsNextComic ? language.reading.prevChapter : language.reading.firstPage) : (nextIsNextComic ? language.reading.nextChapter : language.reading.lastPage));

		if(config.readingTrackingAtTheEnd && !trackingCurrent && ((readingManga() && prevIsPrevComic) || (!readingManga() && nextIsNextComic)))
		{
			trackingCurrent = true;
			tracking.track();
		}

		prevChangeHeaderButtons = currentChangeHeaderButtons;
	}
}

//Go to a specific comic image (Left menu)
function goToImageCL(index, animation = true, fromScroll = false, onlyMoveScroll = false)
{
	if(!onReading) return;

	if(!onlyMoveScroll)
	{
		render.focusIndex(index, doublePage.active());
		filters.focusIndex(index);
		music.focusIndex();
		panels.focusPage(index, fromScroll); // Use index as page
		shortcuts.calcEventFromPoint(false);
	}

	let animationDurationMS = ((animation) ? _config.readingViewSpeed : 0) * 1000;
	let contentLeft = template._contentLeft();

	let leftScroll = contentLeft.firstElementChild;
	let leftItem;

	const _animation = animation && _config.readingViewSpeed > 0.2;

	if(readingIsEbook)
	{
		let currentPage = index;
		let closest = 0;

		for(let i = 0, len = _ebook.tocPages.length; i < len; i++)
		{
			if(_ebook.tocPages[i] <= index && _ebook.tocPages[i] > closest)
				closest = _ebook.tocPages[i];
		}

		leftItem = contentLeft.querySelector('.reading-toc-page-'+closest+' .reading-toc-title');
		const titles = dom.this(contentLeft).find('.reading-toc-title.s', true);

		if(_animation)
			titles.removeClass('s');
		else
			titles.removeClass('s', 'transition');

		if(leftItem)
		{
			leftItem.classList.add('s');
			if(_animation) leftItem.classList.add('transition');
		}
	}
	else
	{
		leftItem = contentLeft.querySelector('.r-l-i'+index);
		const titles = dom.this(contentLeft).find('.reading-left.s', true);

		if(_animation)
			titles.removeClass('s');
		else
			titles.removeClass('s', 'transition');

		if(leftItem)
		{
			leftItem.classList.add('s');
			if(_animation) leftItem.classList.add('transition');
		}
	}

	if(leftItem)
	{
		let scrollTop = 0;
		let scrollHeight = 0;
		const leftSize = view.leftSize(false);
		const currentScrollTop = sidebar.getScrollTop();

		if(readingIsEbook)
		{
			const rectItem = leftItem.getBoundingClientRect();

			scrollTop = (((rectItem.top + currentScrollTop) - leftSize.top) + (rectItem.height / 2)) - (leftSize.height / 2);
			scrollHeight = leftScroll.scrollHeight;
		}
		else
		{
			const position = sidebar.getPosition(leftItem.dataset.page);

			scrollTop = (position.top + (position.height / 2)) - (leftSize.height / 2);
			scrollHeight = sidebar.scrollHeight;
		}

		const maxScrollTop = scrollHeight - leftSize.height;
		const targetScrollTop = Math.max(0, Math.min(scrollTop, maxScrollTop));

		if(currentScrollTop !== targetScrollTop)
			sidebar.setScrollTop(targetScrollTop, (animation ? animationDurationMS : false));

		sidebar.disableEvent(animationDurationMS + 50);
	}

	if(!onlyMoveScroll)
	{
		let input = contentLeft.querySelector('.simple-slider input');
		if(input) events.goRange(input, index, false);

		currentPage = index;
		reading.discord.updateThrottle();

		dom.this(template._contentRight()).find('.reading-progress').class(isFullScreen ? config.readingShowPageNumberFullScreen : config.readingShowPageNumber, 'active').find('textPath', true).html(reading.currentPage()+' / '+reading.totalPages());

		tracking.trackImage();
	}

	const readingLeft = contentLeft.querySelector('.reading-left-images');
	if(readingLeft) readingLeft.style.opacity = 1;

	sidebar.goToImage(index);

	// Change header buttons
	if(!onlyMoveScroll && (!readingViewIs('scroll') || !fromScroll))
		changeHeaderButtons();
}

//Go to a specific comic image
function goToImage(imageIndex, disableSave = false)
{
	goToPage(imageIndex, disableSave);
}

//Go to a specific comic folder
function goToFolder(folderIndex)
{
	goToPage(folderIndex);
}

function openFolder()
{
	if(!onReading) return;

	const distribution = reading.view.distribution.currentDistribution[reading.currentImagePosition()];

	for(const item of distribution)
	{
		if(item.folder)
		{
			reading.progress.save();
			dom.openComic(true, item.fristImage, item.mainPath)

			break;
		}
	}
}

//Go to a specific page
function goToPage(page, disableSave = false)
{
	const item = items.find(item => item.index == page);
	if(!item) return;

	readingDirection = true;

	let newIndex = item.position + 1;

	if(readingManga())
		newIndex = (view.distribution.total - newIndex) + 1;

	calculateRealReadingDirection(newIndex);

	goToIndex(newIndex);
	goToImageCL(page, true)
}

async function goToEbookId({id, href, kindle} = {})
{
	const page = await _ebook.getPage({id, href, kindle});

	if(page)
		return goToPage(page);
}

var pageRangeHistory = [];

function pageRange(page, end)
{
	if(!end)
	{
		goToImageCL(page, false, false, true);
	}
	else
	{
		template._contentLeft().querySelector('.range input').blur();
		template._contentLeft().querySelector('.slider-reset').classList.add('active');
		pageRangeHistory.push(currentIndex);
		reading.goToPage(page);
	}
}

function goBackPageRangeHistory()
{
	let page = pageRangeHistory.pop();
	reading.goToPage(page);

	if(pageRangeHistory.length == 0)
		template._contentLeft().querySelector('.slider-reset').classList.remove('active');
}

function goPageDialog(go = false)
{
	if(go)
	{
		let input = document.querySelector('.input-goto-page');
		reading.goToPage(input.value);
	}
	else
	{
		handlebarsContext.currentIndex = currentIndex;

		events.dialog({
			header: language.dialog.pages.readingGotoPage,
			width: 400,
			height: false,
			content: template.load('dialog.pages.reading.goto.page.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.menu.goto.main,
					function: 'events.closeDialog(); reading.goPageDialog(true);',
				}
			],
		});

		events.focus('.input-goto-page');
		events.eventInput();
	}
}

//Returns the highest image
function returnLargerImage(index)
{
	const positions = view.imagesFullPosition?.[index] ?? [];
	const items = view.distribution?.currentDistribution?.[index] ?? [];

	const position0 = positions[0];
	const position1 = doublePage.active() ? positions[1] : undefined;
	const item0 = items[0];
	const item1 = items[1];

	const getHeight = function(position, item) {

		if(!position) return 0;

		const rendered = item?.rendered;
		const scale = position.original.height
			? position.height / position.original.height
			: (readingGlobalZoom() ? reading.scalePrevData().scale : 1);

		return position.height + ((rendered?.top ?? 0) + (rendered?.bottom ?? 0)) * scale;

	};

	const height0 = getHeight(position0, item0);
	const height1 = getHeight(position1, item1);
	const useImage1 = height0 < height1;
	const position = useImage1 ? position1 : position0;
	const item = items[useImage1 ? 1 : 0];

	const result = {
		image: item?.element ?? null,
		height: useImage1 ? height1 : height0,
		top: position?.top ?? 0,
	};

	return result;
}

var currentPageVisibility = 0, maxPageVisibility = 0, currentPageStart = true, readingDirection = true, realReadingDirection = true, disableOnScrollST = false;

function calculateRealReadingDirection(index)
{
	if(currentIndex > index)
		realReadingDirection = false;
	else
		realReadingDirection = true;
}

var goScrollPercentST = false;

function goScrollPercent(screenPercent = 50, animation = true)
{
	if(_config.readingWebtoon || readingViewIs('scroll'))
	{
		let animationDurationMS = (animation ? _config.readingViewSpeed : 0) * 1000;

		const content = template._contentRight().firstElementChild;
		const rect = getViewportRect();

		const now = Date.now();
		const prevNow = +content.dataset.now;

		const currentScrollTop = +(content.dataset.scrollTop ?? content.scrollTop)
		const scrollHeight = content.scrollHeight - rect.height;
		let scrollTop = currentScrollTop + (screenPercent / 100 * rect.height);

		if(scrollTop < 0)
			scrollTop = 0;
		else if(scrollTop > scrollHeight)
			scrollTop = scrollHeight;

		content.dataset.scrollTop = scrollTop;
		content.dataset.now = now;

		clearTimeout(goScrollPercentST);
		goScrollPercentST = setTimeout(function(){

			delete content.dataset.scrollTop;
			delete content.dataset.now;

		}, animationDurationMS);

		if(currentScrollTop === scrollTop)
			return;

		$(content).stop(true).animate({scrollTop: scrollTop+'px'}, animationDurationMS, ((now - prevNow) < animationDurationMS ? 'linear' : 'swing'));
	}
}

function pageVisibilityImage(index)
{
	const margin = readingMargin();

	let largerImage = returnLargerImage(index);

	let height = largerImage.height + margin.top;
	let scrollTop = largerImage.top;

	if(config.readingAlignToPageBounds)
	{
		height -= margin.top * 2;
		scrollTop += margin.top;
	}

	return {
		height,
		scrollTop,
	};
}

//Go to a specific comic index
function goToIndex(index, animation = true, nextPrevious = false, end = false)
{
	let animationDurationS = ((animation) ? _config.readingViewSpeed : 0);
	let animationDurationMS = animationDurationS * 1000;

	let _currentScale = currentScale;

	// This is necesary to avoid prev page to overlap the view
	if(currentScale != 1 && animation && !(readingGlobalZoom() && readingViewIs('scroll')))
		reading.resetZoom(true, true, true, (readingGlobalZoomSlide() && !readingViewIs('scroll')));

	const content = template._contentRight().firstElementChild;
	const viewSize = view.viewSize();
	const {width: contentWidth, height: contentHeight} = viewSize;

	let updateCurrentIndex = true;

	let eIndex = index;

	let pageVisibilityIndex = 0;

	let imgHeight = false;

	if(((nextPrevious && currentPageStart) || !nextPrevious || end) && (readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)))
	{
		imgHeight = pageVisibilityImage(eIndex-1).height;

		if(imgHeight > contentHeight)
		{
			let pageVisibility = Math.floor(imgHeight / contentHeight)

			maxPageVisibility = pageVisibility;

			if(readingDirection && !end)
				currentPageVisibility = 0;
			else
				currentPageVisibility = pageVisibility;
		}
		else
		{
			currentPageVisibility = 0;
			maxPageVisibility = 0;
		}

		if(nextPrevious !== false && nextPrevious !== true) currentPageVisibility = nextPrevious;
		pageVisibilityIndex = currentPageVisibility;

		currentPageStart = false;
	}
	else if(nextPrevious && !currentPageStart && (readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)))
	{
		eIndex = currentIndex;

		imgHeight = pageVisibilityImage(eIndex-1).height;

		if(readingDirection)
			currentPageVisibility++;
		else
			currentPageVisibility--;

		if(nextPrevious !== false && nextPrevious !== true) currentPageVisibility = nextPrevious;
		pageVisibilityIndex = currentPageVisibility;

		let pageVisibility = Math.floor(imgHeight / contentHeight);

		maxPageVisibility = pageVisibility;

		if(!((readingDirection && currentPageVisibility > pageVisibility) || (!readingDirection && currentPageVisibility < 0)))
		{
			updateCurrentIndex = false;
		}
		else
		{
			eIndex = index;

			imgHeight = pageVisibilityImage(eIndex-1).height;

			if(imgHeight > contentHeight)
			{
				pageVisibility = Math.floor(imgHeight / contentHeight)

				if(readingDirection)
					currentPageVisibility = 0;
				else
					currentPageVisibility = pageVisibility;
			}
			else
			{
				currentPageVisibility = 0;
			}

			if(nextPrevious !== false && nextPrevious !== true) currentPageVisibility = nextPrevious;
			pageVisibilityIndex = currentPageVisibility;
			currentPageStart = false;
		}
	}
	else
	{
		currentPageStart = true;
	}

	if(readingViewIs('compact'))
	{
		pageTransitions.goToIndex(eIndex, animation);
	}
	else if(readingViewIs('slide'))
	{
		template.contentRight('.reading-body > div, .reading-lens > div > div').css({
			'transition': 'transform '+animationDurationS+'s',
			'transform': 'translate(-'+(contentWidth * (eIndex - 1))+'px, 0)',
		});
	}
	else if(readingViewIs('scroll'))
	{
		let largerImage = pageVisibilityImage(eIndex-1);
		let scrollTop = largerImage.scrollTop;

		let scrollSum = 0;

		if((_config.readingViewAdjustToWidth || _config.readingWebtoon) && pageVisibilityIndex !== false)
		{
			imgHeight = largerImage.height;

			if(imgHeight > contentHeight)
			{
				let pageVisibility = Math.floor(imgHeight / contentHeight);

				maxPageVisibility = pageVisibility;

				let contentHeightRes = ((contentHeight * pageVisibility) - imgHeight) / pageVisibility;

				scrollSum = ((contentHeight - contentHeightRes) - contentHeight / pageVisibility) * pageVisibilityIndex;
			}		
		}

		clearTimeout(disableOnScrollST);

		disableOnScroll(true);

		disableOnScrollST = setTimeout(function(){

			reading.disableOnScroll(false);

		}, animationDurationMS + 200); // Add 200 of margin to avoid errors

		const targetScrollTop = scrollTop + scrollSum;

		if(!restoringTabState || !restoringTabState.restoreScrollTop)
		{
			if(animationDurationMS > 0)
			{
				$(content).stop(true).animate({scrollTop: targetScrollTop+'px'}, animationDurationMS);
			}
			else
			{
				$(content).stop(true);
				content.scrollTop = targetScrollTop;
			}
		}
	}

	let newIndex = (eIndex - 1);

	if(readingManga())
		newIndex = (view.distribution.total - newIndex) - 1;

	if(updateCurrentIndex)
		currentIndex = index;

	eachImagesDistribution(newIndex, ['image', 'folder'], function(image){

		goToImageCL(image.index, animation);

	}, false, false, true);

	if(_currentScale && _currentScale != 1 && readingGlobalZoomSlide() && !readingViewIs('scroll'))
	{
		currentZoomIndex = false;
		currentScale = _currentScale;
		reading.applyScale(false, _currentScale, true, _currentScale > 1 ? false : true);

		if(animation)
		{
			const offset = !readingManga() ? 99999 : -99999;

			if(config.readingMoveZoomWithMouse)
				applyMoveZoomWithMouse();
			else
				zoomMove(0, readingDirection ? offset : -offset);
		}
	}

	//goToImageCL(imagesDistribution[eIndex-1][0].index, animation);

	var isBookmarkTrue = false;

	eachImagesDistribution(newIndex, ['image', 'folder'], function(image){

		if(!isBookmarkTrue && imagesData[image.index] && isBookmark(p.normalize(imagesData[image.index].path)))
			isBookmarkTrue = true;

	});
}

// 
var nextOpenChapterProgress = false;

function setNextOpenChapterProgress(chapterIndex, chapterProgress)
{
	nextOpenChapterProgress = {
		chapterIndex: chapterIndex,
		chapterProgress: chapterProgress,
	};
}

// Go to ebook chapter progress
function goToChapterProgress(chapterIndex, chapterProgress, animation = true)
{
	nextOpenChapterProgress = false;
	let closest = false;

	for(let i = 0, len = _ebook.chaptersPages[chapterIndex].length; i < len; i++)
	{
		let diff = Math.abs(_ebook.chaptersPages[chapterIndex][i].chapterProgress - chapterProgress);

		if(closest === false || diff < closest.diff)
		{
			closest = {
				page: _ebook.chaptersPages[chapterIndex][i],
				diff: diff,
			};
		}
	}

	if(closest.page)
	{
		let index = closest.page.index;

		if(doublePage.active())
			index = Math.ceil(index / 2);

		if(readingManga())
			index = (view.distribution.total - closest.page.index);

		reading.goToIndex(index, animation);
	}
}

let zoomVerticalPageTurnST = false, zoomVerticalPageTurnDirection = null;

function resetZoomVerticalPageTurn()
{
	if(zoomVerticalPageTurnST) clearTimeout(zoomVerticalPageTurnST);
	zoomVerticalPageTurnST = false;
	zoomVerticalPageTurnDirection = null;
}

//Go to the next comic page
function goNext()
{
	resetZoomVerticalPageTurn();
	progress.activeSave();

	if(readingViewIs('panels'))
	{
		if(panels.goNext())
			return;
	}

	var nextIndex = currentIndex + 1;

	readingDirection = realReadingDirection = true;

	if(currentIndex < 1)
	{
		showPreviousComic(2, true);
	}
	else if(nextIndex <= view.distribution.total || ((readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)) && currentPageVisibility < maxPageVisibility))
	{
		if(_config.readingWebtoon || config.scrollMovePercentInVerticalMode)
			goScrollPercent(config.scrollMovePercent, true);
		else
			goToIndex(nextIndex, true, true);

		music.soundEffect.page();
	}
	else if(currentIndex == view.distribution.total && dom.nextComic() && !readingManga())
	{
		showNextComic(1, true);
	}
	else if(currentIndex == view.distribution.total && dom.previousComic() && readingManga())
	{
		showNextComic(1, true, true);
	}
}

//Go to the previous comic page
function goPrevious()
{
	resetZoomVerticalPageTurn();
	progress.activeSave();

	if(readingViewIs('panels'))
	{
		if(panels.goPrev())
			return;
	}

	var previousIndex = currentIndex - 1;

	readingDirection = realReadingDirection = false;

	if(currentIndex > view.distribution.total)
	{
		showNextComic(2, true);
	}
	else if(previousIndex > 0 || ((readingViewIs('scroll') && (_config.readingViewAdjustToWidth || _config.readingWebtoon)) && currentPageVisibility > 0))
	{
		if(_config.readingWebtoon || config.scrollMovePercentInVerticalMode)
			goScrollPercent(-config.scrollMovePercent, true);
		else
			goToIndex(previousIndex, true, true);

		music.soundEffect.page();
	}
	else if(previousIndex == 0 && dom.previousComic() && !readingManga())
	{
		showPreviousComic(1, true);
	}
	else if(previousIndex == 0 && dom.nextComic() && readingManga())
	{
		showPreviousComic(1, true, true);
	}
}

//Go to the start of the comic
function goStart(force = false)
{
	if(force || !readingManga() || 1)
	{
		const hasComic = readingManga() ? dom.nextComic() : dom.previousComic();
		progress.activeSave();

		if((currentIndex > view.distribution.total || (currentIndex - 1 == 0 && hasComic)) && (!maxPageVisibility || currentPageVisibility == 0))
		{
			goPrevious();

			return false;
		}
		else
		{
			readingDirection = true;
			realReadingDirection = false;

			goToIndex(1, true);

			return true;
		}
	}
	else
	{
		return goEnd(true);
	}
}

function goPrevComic()
{
	const hasComic = readingManga() ? dom.nextComic() : dom.previousComic();
	
	if(hasComic)
	{
		let speed = _config.readingViewSpeed;
		_config.readingViewSpeed = 0;

		let double = goStart();
		if(double) goStart();

		_config.readingViewSpeed = speed;
	}
}

//Go to the end of the comic
function goEnd(force = false)
{
	if(force || !readingManga() || 1)
	{
		const hasComic = readingManga() ? dom.previousComic() : dom.nextComic();
		progress.activeSave();

		if((currentIndex < 1 || (currentIndex == view.distribution.total && hasComic)) && (!maxPageVisibility || maxPageVisibility == currentPageVisibility))
		{
			goNext();

			return false;
		}
		else
		{
			readingDirection = false;
			realReadingDirection = true;

			goToIndex(view.distribution.total, true, true, true);

			return true;
		}
	}
	else
	{
		return goStart(true);
	}
}

function goNextComic()
{
	const hasComic = readingManga() ? dom.previousComic() : dom.nextComic();

	if(hasComic)
	{
		let speed = _config.readingViewSpeed;
		_config.readingViewSpeed = 0;

		let double = goEnd();
		if(double) goEnd();

		_config.readingViewSpeed = speed;
	}
}

var scrollNextOrPrevComicDelayed = false, scrollNextOrPrevComicST = false;

function scrollNextOrPrevComic(prev = false, delay = false)
{
	if(!config.readingGoNextPrevChapterWithScroll) return;

	if(delay && !scrollNextOrPrevComicDelayed && ((prev && scrollInStart) || (!prev && scrollInEnd)))
	{
		if(scrollNextOrPrevComicST) return;

		scrollNextOrPrevComicST = setTimeout(function(){

			scrollNextOrPrevComicDelayed = true;
			scrollNextOrPrevComicST = false;

		}, 500);

		return;
	}

	scrollNextOrPrevComicDelayed = false;

	if(prev && (scrollInStart || currentIndex == view.distribution.total + 1))
	{
		if(currentIndex != 0)
			reading.goPrev();

		return true;
	}
	else if(!prev && (scrollInEnd || currentIndex == 0))
	{	
		if(currentIndex != view.distribution.total + 1)
			reading.goNext();

		return true;
	}

	return false;
}

function onScroll(event)
{
	if(!isLoaded || !onReading) return;

	if(activeOnScroll && readingViewIs('scroll'))
	{
		let scrollTop = this.scrollTop;

		let center = 0;

		let availableScroll = view.rightSize.scrollHeight - view.rightSize.height;
		let centerOffset = (availableScroll < view.rightSize.height ? availableScroll : view.rightSize.height) / 2;

		if(scrollTop < centerOffset)
			center = scrollTop + (centerOffset * (scrollTop / centerOffset));
		else if(scrollTop + centerOffset > availableScroll)
			center = scrollTop + centerOffset + (centerOffset * (1 - (availableScroll - scrollTop) / centerOffset));
		else
			center = scrollTop + centerOffset;

		let selIndex = false;
		let closest = false;

		toBreak:
		for(let key1 = 0, len = view.imagesFullPosition.length; key1 < len; key1++)
		{
			const group = view.imagesFullPosition[key1];

			for(const position of group)
			{
				if(position.top < center && position.bottom > center)
				{
					selIndex = +key1;
					break toBreak;
				}
				else
				{
					let diff = Math.abs(position.center - center);

					if(closest === false || diff < closest.diff)
					{
						selIndex = +key1;
						closest = {center: position.center, diff: diff};
					}
				}
			}
		}

		let imgHeight = view.imagesFullPosition[selIndex][0].bottom - view.imagesFullPosition[selIndex][0].top + (readingMargin().top * 2);

		let pageVisibility = Math.floor(imgHeight / view.rightSize.height);

		maxPageVisibility = pageVisibility;

		let contentHeightRes = pageVisibility > 0 ? ((view.rightSize.height * pageVisibility) - imgHeight) / pageVisibility : 0;

		const scrollPart = ((view.rightSize.height - contentHeightRes) - view.rightSize.height / pageVisibility);

		currentPageVisibility = Math.round((scrollTop - (view.imagesFullPosition[selIndex][0].top - readingMargin().top)) / scrollPart);
		if(currentPageVisibility < 0) currentPageVisibility = 0;

		if(currentIndex != selIndex + 1)
		{
			if(currentScale != 1 && !(readingGlobalZoom() && readingViewIs('scroll')))
				reading.resetZoom();

			var isBookmarkTrue = false;

			eachImagesDistribution(selIndex, ['image'], function(image){

				if(!isBookmarkTrue && imagesData[image.index] && isBookmark(p.normalize(imagesData[image.index].path)))
					isBookmarkTrue = true;

			});

			var imageIndex = false;

			eachImagesDistribution(selIndex, ['image', 'folder'], function(image){

				if(!imageIndex)
					imageIndex = image.index

			});

			currentIndex = selIndex + 1;

			if(imageIndex)
			{
				progress.activeSave();

				goToImageCL(imageIndex, true, true);
			}
		}

		view.stayInLine.previousScrollTop = scrollTop;

		scrollInStart = scrollTop <= 1 ? true : false;
		scrollInEnd = scrollTop >= availableScroll - 1 ? true : false;

		changeHeaderButtons(scrollInStart, scrollInEnd, true);
	}

	if(onReading && config.readingMagnifyingGlass)
		magnifyingGlassControlPrev();
}

function abortClick(event)
{
	if(event.target.classList.contains('folder') || event.target.closest('.folder'))
		return true;

	const pageX = app.pageX(event);
	const pageY = app.pageY(event);

	const maxDiff = Math.max(Math.abs(pageX - zoomMoveData.x), Math.abs(pageY - zoomMoveData.y));
	const isTouch = (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents) ? true : false;

	if((!reading.haveZoom() || (config.readingMoveZoomWithMouse && !readingViewIs('scroll')) || maxDiff < 10) && (!readingDragScroll || !readingDragScroll.start) && (!isTouch || !config.readingMagnifyingGlass))
		return false;

	return true;
}

function leftClick(event)
{
	if(event.target.classList.contains('folder') || event.target.closest('.folder')) return;

	let pageX = app.pageX(event);
	let pageY = app.pageY(event);

	let maxDiff = Math.max(Math.abs(pageX - zoomMoveData.x), Math.abs(pageY - zoomMoveData.y));

	let isTouch = (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents) ? true : false;

	if((!reading.haveZoom() || (config.readingMoveZoomWithMouse && !readingViewIs('scroll')) || maxDiff < 10) && (!readingDragScroll || !readingDragScroll.start) && (!isTouch || !config.readingMagnifyingGlass))
	{
		if(isTouch)
			reading.goNext();
		else
			reading.goPrevious();

		return true;
	}

	return false;
}

function rightClick(e)
{
	if(event.target.classList.contains('folder') || event.target.closest('.folder')) return;

	let pageX = app.pageX(event);
	let pageY = app.pageY(event);

	let maxDiff = Math.max(Math.abs(pageX - zoomMoveData.x), Math.abs(pageY - zoomMoveData.y));

	let isTouch = (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents) ? true : false;

	if((!reading.haveZoom() || (config.readingMoveZoomWithMouse && !readingViewIs('scroll')) || maxDiff < 10) && (!readingDragScroll || !readingDragScroll.start) && (!isTouch || !config.readingMagnifyingGlass))
	{
		if(isTouch)
			reading.goPrevious();
		else
			reading.goNext();

		return true;
	}

	return false;
}

var showComicSkip = false;

//Begins to show the next comic
function showNextComic(mode, animation = true, invert = false)
{	
	var content = template.contentRight().children('div');
	var contentWidth = content.width();
	var contentHeight = content.height();

	clearTimeout(showComicSkip);

	if(mode == 1)
	{
		var transition = _config.readingViewSpeed < config.readingDelayComicSkip ? _config.readingViewSpeed : config.readingDelayComicSkip;

		if(config.readingDelayComicSkip != 0)
		{
			if(readingViewIs('scroll'))
			{
				var skip = template.contentRight('.reading-skip-bottom');

				skip.css({
					'transition': transition+'s, background-color 0.2s, box-shadow 0.2s',
					'transform': 'translate(0px, -116px)',
					'opacity': 1,
				});

				var scale = ((contentHeight - 132) / contentHeight);

				template.contentRight('.reading-body').css({
					'transform-origin': 'center '+(template.contentRight('.reading-body').height() - contentHeight)+'px',
					'transition': 'transform '+((animation) ? transition : 0)+'s, background-color 0.2s, box-shadow 0.2s',
					'transition-property': 'transform',
					'transform': 'scale('+scale+')',
				});
			}
			else
			{
				var skip = template.contentRight('.reading-skip-right');

				skip.css({
					'transition': transition+'s, background-color 0.2s, box-shadow 0.2s',
					'transform': 'translate(-116px, 0px)',
					'opacity': 1,
				});

				var scale = ((contentWidth - 132) / contentWidth);

				template.contentRight('.reading-body > div').css({
					'transform-origin': '0px center',
					'transition': 'transform '+((animation) ? transition : 0)+'s, background-color 0.2s, box-shadow 0.2s',
					'transition-property': 'transform',
					'transform': 'scale('+scale+') translate(-'+(contentWidth * (readingViewIs('slide') ? (view.distribution.total - 1) : 0))+'px, 0px)',
				});
			}

			skip.find('circle').css('animation-duration', config.readingDelayComicSkip+'s').removeClass('a').delay(10).queue(function(next){$(this).addClass('a');next();});
		}

		if(invert)
			showComicSkip = setTimeout('reading.progress.save(); reading.setFromSkip(); dom.openComic(true, "'+escapeQuotes(escapeBackSlash(dom.previousComic()), 'doubles')+'", "'+escapeQuotes(escapeBackSlash(dom.history.mainPath), 'doubles')+'", true, false, true);', config.readingDelayComicSkip * 1000);
		else
			showComicSkip = setTimeout('reading.progress.save(); reading.setFromSkip(); dom.openComic(true, "'+escapeQuotes(escapeBackSlash(dom.nextComic()), 'doubles')+'", "'+escapeQuotes(escapeBackSlash(dom.history.mainPath), 'doubles')+'", false, false, true);', config.readingDelayComicSkip * 1000);

		currentIndex = view.distribution.total + 1;
	}
	else
	{
		if(readingViewIs('scroll'))
		{
			var skip = template.contentRight('.reading-skip-bottom').css({
				'transition': _config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'translate(0px, 0px)',
				'opacity': 0,
			});

			template.contentRight('.reading-body').css({
				'transition': 'transform '+_config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'scale(1) translate(0px, 0px)',
			});
		}
		else
		{
			var skip = template.contentRight('.reading-skip-right').css({
				'transition': _config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'translate(0px, 0px)',
				'opacity': 0,
			});

			template.contentRight('.reading-body > div').css({
				'transition': 'transform '+_config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'scale(1) translate(-'+(contentWidth * (readingViewIs('slide') ? (view.distribution.total - 1) : 0))+'px, 0px)',
			});
		}

		showComicSkip = setTimeout(function(){showComicSkip = false}, _config.readingViewSpeed * 1000);
		currentIndex = view.distribution.total;
	}
}

//Begins to show the previous comic
function showPreviousComic(mode, animation = true, invert = false)
{
	var content = template.contentRight().children('div');
	var contentWidth = content.width();
	var contentHeight = content.height();

	clearTimeout(showComicSkip);

	if(mode == 1)
	{
		var transition = _config.readingViewSpeed < config.readingDelayComicSkip ? _config.readingViewSpeed : config.readingDelayComicSkip;

		if(config.readingDelayComicSkip != 0)
		{
			if(readingViewIs('scroll'))
			{
				var skip = template.contentRight('.reading-skip-top');

				skip.css({
					'transition': transition+'s, background-color 0.2s, box-shadow 0.2s',
					'transform': 'translate(0px, 116px)',
					'opacity': 1,
				});

				var scale = ((contentHeight - 132) / contentHeight);

				template.contentRight('.reading-body').css({
					'transform-origin': 'center '+contentHeight+'px',
					'transition': 'transform '+((animation) ? transition : 0)+'s, background-color 0.2s, box-shadow 0.2s',
					'transition-property': 'transform',
					'transform': 'scale('+scale+')',
				});
			}
			else
			{
				var skip = template.contentRight('.reading-skip-left');

				skip.css({
					'transition': transition+'s, background-color 0.2s, box-shadow 0.2s',
					'transform': 'translate(116px, 0px)',
					'opacity': 1,
				});

				var scale = ((contentWidth - 132) / contentWidth);

				template.contentRight('.reading-body').css({
					'transform-origin': contentWidth+'px center',
					'transition': 'transform '+((animation) ? transition : 0)+'s, background-color 0.2s, box-shadow 0.2s',
					'transition-property': 'transform',
					'transform': 'scale('+scale+')',
				});
			}

			skip.find('circle').css('animation-duration', config.readingDelayComicSkip+'s').removeClass('a').delay(10).queue(function(next){$(this).addClass('a');next();});
		}

		if(invert)
			showComicSkip = setTimeout('reading.progress.save(); reading.setFromSkip(); dom.openComic(true, "'+escapeQuotes(escapeBackSlash(dom.nextComic()), 'doubles')+'", "'+escapeQuotes(escapeBackSlash(dom.history.mainPath), 'doubles')+'", false, false, true);', config.readingDelayComicSkip * 1000);
		else
			showComicSkip = setTimeout('reading.progress.save(); reading.setFromSkip(); dom.openComic(true, "'+escapeQuotes(escapeBackSlash(dom.previousComic()), 'doubles')+'", "'+escapeQuotes(escapeBackSlash(dom.history.mainPath), 'doubles')+'", true, false, true);', config.readingDelayComicSkip * 1000);

		currentIndex = 0;
	}
	else
	{
		if(readingViewIs('scroll'))
		{
			var skip = template.contentRight('.reading-skip-top');

			skip.css({
				'transition': _config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'translate(0px, 0px)',
				'opacity': 0,
			});

			template.contentRight('.reading-body').css({
				'transition': 'transform '+_config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'scale(1) translate(0px, 0px)',
			});
		}
		else
		{
			var skip = template.contentRight('.reading-skip-left');

			skip.css({
				'transition': _config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'translate(0px, 0px)',
				'opacity': 0,
			});

			template.contentRight('.reading-body').css({
				'transition': 'transform '+_config.readingViewSpeed+'s, background-color 0.2s, box-shadow 0.2s',
				'transform': 'scale(1) translate(0px, 0px)',
			});
		}

		showComicSkip = setTimeout(function(){showComicSkip = false}, _config.readingViewSpeed * 1000);
		currentIndex = 1;
	}
}

var currentScale = 1, scalePrevData = {tranX: 0, tranX2: 0, tranY: 0, tranY2: 0, scale: 1, scrollTop: 0, extra: {tranX: false, tranY: false}}, originalRect = false, originalRectReadingBody = false, originalRect2 = false, originalRectReadingBody2 = false, haveZoom = false, currentZoomIndex = false, applyScaleST = false, zoomingIn = false, prevAnime = false;

// Scroll container, includes the 12px scrollbar that view.rightSize excludes in scroll view
function getViewportRect()
{
	const rightSize = view.rightSize;
	if(!rightSize) return template._contentRight().getBoundingClientRect();

	return {
		left: rightSize.left,
		top: rightSize.top,
		width: rightSize.width + (readingViewIs('scroll') ? 12 : 0),
		height: rightSize.height,
	};
}

// .reading-body, it grows to the full scroll height in scroll view
function getBodyRect()
{
	const rightSize = view.rightSize;

	return {
		left: rightSize.left,
		top: rightSize.top - dom.getContentRightScrollTop(false, true),
		width: rightSize.width,
		height: rightSize.scrollHeight,
	};
}

// .image-position{index}, the row of the group (includes margins) in scroll view
function getGroupRect(index)
{
	const rightSize = view.rightSize;
	const group = view.imagesFullPosition?.[index]?.[0];
	if(!group) return null;

	const next = view.imagesFullPosition[index + 1]?.[0];
	const bottom = next ? next.top : rightSize.scrollHeight;

	return {
		left: rightSize.left,
		top: rightSize.top + group.top - dom.getContentRightScrollTop(false, true),
		width: rightSize.width,
		height: bottom - group.top,
	};
}

function resetZoomState()
{
	clearTimeout(applyScaleST);

	currentScale = 1;
	scalePrevData = {tranX: 0, tranX2: 0, tranY: 0, tranY2: 0, scale: 1, scrollTop: 0};
	originalRect = false;
	originalRectReadingBody = false;
	originalRect2 = false;
	originalRectReadingBody2 = false;
	haveZoom = false;
	currentZoomIndex = false;
	applyScaleST = false;
	zoomingIn = false;
	zoomMoveData = {};
	contentRightRect = false;
}

let applyScaleDelayedST = false;

function applyScale(animation = true, scale = 1, center = false, zoomOut = false, delayed = false, {force = false, tranX = false, tranY = false, crossZoomLimits = false, restoreScrollTop = false} = {})
{	
	if((!onReading && !_onReading) || !isLoaded)
		return;

	if(scale !== 1)
		settings.set('readingPrevZoom', {scale: scale, tranX: 0, tranY: 0});

	settings.set('readingStartPrevZoom', scale);

	if(config.readingStartWithPrevZoomPerFile && dom?.history?.mainPath)
	{
		const key = relative.path(dom.history.mainPath);

		if(scale === 1 && !config.readingStartWithPrevZoom)
			storage.deleteKey('readingPerFileZoom', key);
		else
			storage.setKey('readingPerFileZoom', key, scale);
	}

	let animationDurationS = ((animation) ? _config.readingViewSpeed : 0);
	let applyScaleEnd = false;

	if(currentZoomIndex === false)
	{
		if(center || !readingViewIs('scroll'))
		{
			currentZoomIndex = (currentIndex - 1);
		}
		else
		{
			const currentRect = getGroupRect(currentIndex - 1) || template.contentRight('.image-position'+(currentIndex - 1)).get(0).getBoundingClientRect();

			if(currentRect.top > currentPageXY.y && (currentIndex - 2) >= 0)
			{
				currentZoomIndex = (currentIndex - 2);
			}
			else if(currentRect.top + currentRect.height < currentPageXY.y && currentIndex <= view.distribution.total)
			{
				currentZoomIndex = currentIndex;
			}
			else
			{
				currentZoomIndex = (currentIndex - 1);
			}			
		}
	}

	let scrollTop = 0, translateX = 0, translateY = 0;

	if(scale != scalePrevData.scale || tranX != scalePrevData.extra?.tranX || tranY != scalePrevData.extra?.tranY || force)
	{
		scalePrevData.extra = {tranX: tranX, tranY: tranY};

		if(scale == 1 && config.readingResetZoomButtonToPrevZoom)
			template.barHeader('.button-reset-zoom').attr('hover-text', language.menu.view.prevZoom).html('zoom_out_map');
		else if(scale == 1)
			template.barHeader('.button-reset-zoom').attr('hover-text', language.menu.view.originalSize).html('view_real_size'); // aspect_ratio
		else
			template.barHeader('.button-reset-zoom').attr('hover-text', language.menu.view.resetZoom).html('aspect_ratio'); // zoom_out_map

		let contentRight = template._contentRight();

		contentRight.querySelector('.reading-body').classList.add('zooming');
		dom.this(contentRight).find('img.zoomOriginalSize', true).removeClass('zoomOriginalSize');
		if(scale == 1) dom.this(contentRight).find('img.zoomed', true).removeClass('zoomed');

		let content = contentRight.firstElementChild;
		$(content).stop(true);

		clearTimeout(applyScaleST);

		if(readingGlobalZoom() && readingViewIs('scroll'))
		{
			zoomingIn = true;
			disableOnScroll(true);

			if(originalRect === false)
			{
				originalRect = originalRect2 = getBodyRect();
				originalRectReadingBody = getViewportRect();
			}
			else if(originalRect2 === false)
			{
				originalRect2 = getBodyRect();
			}

			scrollTop = content.scrollTop;
			let scrollHeight = content.scrollHeight;

			let _scale = scalePrevData._scale ? scale / scalePrevData._scale : scale;

			let scaleOffset = 1 / scale;

			let _pageX = currentPageXY.x - originalRect2.left;
			let _pageY = currentPageXY.y - originalRectReadingBody.top;

			let addX = (0.5 - (_pageX / originalRect2.width)) * originalRect2.width;
			let addY = _pageY;

			if(center)
			{
				addX = 0;
				addY = originalRectReadingBody.height / 2;
			}

			translateX = (scalePrevData.tranX / scalePrevData.scale * scale) + (addX / scalePrevData.scale * (scale - scalePrevData.scale));

			if(zoomOut)
				translateX = scalePrevData.tranX * (scale - 1) / (scalePrevData.scale - 1);

			let scaleOffsetY = (originalRect2.height * _scale - originalRect2.height);

			translateY = -(scaleOffsetY * (scrollTop / scrollHeight));
			translateY = translateY - (addY * (scaleOffsetY / originalRect2.height));

			if(translateY > scrollTop)
				translateY = scrollTop;
			else if(originalRect2.height * _scale + translateY < scrollTop + originalRectReadingBody.height)
				translateY = (scrollTop + originalRectReadingBody.height) - originalRect2.height * _scale;

			if(scale <= 1)
			{
				translateX = 0;
				haveZoom = false;
			}
			else
			{
				haveZoom = true;
			}

			if(tranX !== false) translateX = tranX;
			if(tranY !== false) translateY = tranY + scrollTop;

			let withLimits = notCrossZoomLimits(translateX, translateY, scale, crossZoomLimits);
			translateX = withLimits.x;

			dom.this(contentRight).find('.reading-body > div, .reading-lens > div > div', true).css({
				transition: 'transform '+animationDurationS+'s, z-index '+animationDurationS+'s',
				transform: 'translateX('+app.roundDPR(translateX)+'px) translateY('+app.roundDPR(translateY)+'px) scale('+scale+')',
				transformOrigin: 'top center',
				zIndex: 1,
			});

			if(scale != 1) dom.this(contentRight).find('.reading-body > div img.originalSize', true).addClass('zoomed');

			fixBlurOnZoom(scale);

			applyScaleEnd = function() {

				let scrollTop = content.scrollTop;

				let translateY = 0;

				dom.this(contentRight).find('.reading-body').css({
					height: (scale == 1 ? '' : (originalRect.height * scale)+'px'),
				});

				dom.this(contentRight).find('.reading-body > div, .reading-lens > div > div', true).css({
					transition: 'transform 0s, z-index 0s',
					transform: 'translateX('+app.roundDPR(scalePrevData.tranX)+'px) translateY('+app.roundDPR(translateY)+'px) scale('+scale+')',
				});

				if(restoreScrollTop === false)
					content.scrollTop = app.roundHalfDownDPR(scrollTop + (translateY - scalePrevData.tranY));
				else
					content.scrollTop = restoreScrollTop;

				applyDiffScrolls((translateY - scalePrevData.tranY));

				scalePrevData.tranY = translateY;

				view.calculateView();

				disableOnScroll(false);

				originalRect2 = false;

				if(scale == 1)
				{
					originalRect = false;
					currentZoomIndex = false;
				}

				scalePrevData._scale = scale;

				contentRight.querySelector('.reading-body').classList.remove('zooming');

				applyScaleST = false;
				zoomingIn = false;

			};
		}
		else
		{
			zoomingIn = true;

			if(originalRect === false)
			{
				originalRect = !readingViewIs('scroll') ? getViewportRect() : (getGroupRect(currentZoomIndex) || contentRight.querySelector('.image-position'+currentZoomIndex).getBoundingClientRect());
				originalRectReadingBody = getViewportRect();
			}

			if(!zoomOut)
			{
				let _pageX = currentPageXY.x - originalRect.left;
				let _pageY = currentPageXY.y - originalRect.top;

				let addX = (0.5 - (_pageX / originalRect.width)) * originalRect.width;
				let addY = (0.5 - (_pageY / originalRect.height)) * originalRect.height;

				if(center)
				{
					addX = 0;
					addY = 0;
				}

				translateX = (scalePrevData.tranX / scalePrevData.scale * scale) + (addX / scalePrevData.scale * (scale - scalePrevData.scale));
				translateY = (scalePrevData.tranY / scalePrevData.scale * scale) + (addY / scalePrevData.scale * (scale - scalePrevData.scale));
			}
			else
			{
				translateX = scalePrevData.tranX * (scale - 1) / (scalePrevData.scale - 1);
				translateY = scalePrevData.tranY * (scale - 1) / (scalePrevData.scale - 1);
			}

			if(scale <= 1)
			{
				translateX = 0;
				translateY = 0;
				haveZoom = false;
			}
			else
			{
				haveZoom = true;
			}

			if(tranX !== false) translateX = tranX;
			if(tranY !== false) translateY = tranY;

			let withLimits = notCrossZoomLimits(translateX, translateY, scale, crossZoomLimits);

			translateX = withLimits.x;
			translateY = withLimits.y;

			let imagePosition = dom.this(contentRight).find('.image-position'+currentZoomIndex, true);

			if(delayed)
			{
				if(applyScaleDelayedST) clearTimeout(applyScaleDelayedST);
				applyScaleDelayedST = setTimeout(function() {

					imagePosition.css({
						transition: 'transform 0s, z-index 0s',
						transform: 'translateX('+app.roundDPR(translateX)+'px) translateY('+app.roundDPR(translateY)+'px) scale('+scale+')',
						transformOrigin: 'center center',
						zIndex: scale == 1 ? 1 : 3,
					});

				}, _config.readingViewSpeed * 1000);
			}
			else
			{
				imagePosition.css({
					transition: 'transform '+animationDurationS+'s, z-index '+animationDurationS+'s',
					transform: 'translateX('+app.roundDPR(translateX)+'px) translateY('+app.roundDPR(translateY)+'px) scale('+scale+')',
					transformOrigin: 'center center',
					zIndex: scale == 1 ? 1 : 3,
				});
			}

			if(scale == 1)
			{
				originalRect = false;
				currentZoomIndex = false;
			}
			else
			{
				dom.this(imagePosition._this).find('img.originalSize', true).addClass('zoomed');
			}

			fixBlurOnZoom(scale, currentZoomIndex);

			applyScaleEnd = function() {

				contentRight.querySelector('.reading-body').classList.remove('zooming');

				applyScaleST = false;
				zoomingIn = false;

			};
		}

		if(center)
		{
			zoomMoveData.x = (originalRect.left + originalRect.width / 2) - (translateX / scale);
			zoomMoveData.y = (originalRect.top + originalRect.height / 2) - (translateY / scale);
		}
		else
		{
			zoomMoveData.x = currentPageXY.x;
			zoomMoveData.y = currentPageXY.y;
		}

		scalePrevData = {
			tranX: translateX,
			tranX2: translateX,
			tranY: translateY,
			tranY2: translateY,
			scale: scale,
			_scale: scalePrevData._scale,
			scrollTop: scrollTop,
			extra: {
				tranX: tranX,
				tranY: tranY,
			},
		};

		render.setScale(scale, ((readingGlobalZoom() && readingViewIs('scroll')) || (readingGlobalZoomSlide() && !readingViewIs('scroll'))), doublePage.active());
	}

	setOriginalSize(scale);

	if(applyScaleEnd)
	{
		if(animationDurationS > 0)
			applyScaleST = setTimeout(applyScaleEnd, animationDurationS * 1000 + 100);
		else
			applyScaleEnd();
	}
}

function applyDiffScrolls(diff = 0)
{
	if(gamepadScroll)
		gamepadScroll.scrollTop = gamepadScroll.scrollTop + diff;

	if(readingDragScroll)
	{
		readingDragScroll.content.stop(true);
		readingDragScroll.scrollTop = readingDragScroll.scrollTop + diff;
	}
	else
	{
		template.contentRight().children().stop(true);
	}
}

function zoomScrollHeight()
{
	if(scalePrevData.scale != 1)
	{
		const globalZoomScroll = readingGlobalZoom() && readingViewIs('scroll');

		const contentRight = template._contentRight();
		const readingBody = contentRight.querySelector('.reading-body');

		const newRect = reading.view.rightSize;
		originalRectReadingBody = getViewportRect();

		const isScroll = readingViewIs('scroll')
		const height = isScroll ? newRect.scrollHeight : newRect.height;

		originalRect = {
			width: newRect.width,
			height: globalZoomScroll ? height / scalePrevData.scale : height,
			left: newRect.left,
			top: newRect.top,
		};

		originalRect2 = {
			width: originalRect.width,
			height: height,
			left: newRect.left,
			top: newRect.top,
		};

		if(!readingBody.classList.contains('zooming') && globalZoomScroll)
		{
			const readingBodyChild = readingBody.firstElementChild;
			const childRect = readingBodyChild.getBoundingClientRect();

			dom.this(contentRight).find('.reading-body').css({
				height: childRect.height+'px',
			});
		}
	}
}

// Zoom in
function zoomIn(animation = true, center = false, delta = false)
{
	if(zoomMoveData.active)
		return;

	resetZoomVerticalPageTurn();
	panels.removeAllMasks(true);

	if(delta) // From MouseWheel event
		delta = delta * (config.mouseWheelSensitivityInZoom / 10);
	else
		delta = 120 * (config.sensitivityInZoom / 10);

	const multipler = 0.25 * (delta / 120);

	if(currentScale < 8)
		currentScale *= 1 + multipler;

	applyScale(animation, currentScale, center);
}

// Zoom out
function zoomOut(animation = true, center = false, delta = false)
{
	if(zoomMoveData.active)
		return;

	resetZoomVerticalPageTurn();
	panels.removeAllMasks(true);

	if(delta) // From MouseWheel event
		delta = delta * (config.mouseWheelSensitivityInZoom / 10);
	else
		delta = 120 * (config.sensitivityInZoom / 10);

	const multipler = 0.25 * (delta / 120);

	if(currentScale > 0.2)
		currentScale /= 1 + multipler;

	applyScale(animation, currentScale, center, true);
}

function zoomMoveVertical(direction, delta, animation)
{
	const isUp = direction === 'up';
	const moved = zoomMove(0, isUp ? delta : -delta, animation);

	if(moved)
	{
		resetZoomVerticalPageTurn();
		return true;
	}

	if(!haveZoom)
	{
		resetZoomVerticalPageTurn();
		return false;
	}

	if(zoomVerticalPageTurnDirection === direction && !zoomVerticalPageTurnST)
	{
		resetZoomVerticalPageTurn();

		if(isUp)
			goPrevious();
		else
			goNext();
	}
	else if(zoomVerticalPageTurnDirection !== direction)
	{
		resetZoomVerticalPageTurn();
		zoomVerticalPageTurnDirection = direction;
		zoomVerticalPageTurnST = setTimeout(function(){zoomVerticalPageTurnST = false}, 500);
	}

	return false;
}

function zoomUp(delta = config.zoomMoveStep, animation = false)
{
	panels.removeAllMasks(true);
	return zoomMoveVertical('up', delta, animation);
}

function zoomDown(delta = config.zoomMoveStep, animation = false)
{
	panels.removeAllMasks(true);
	return zoomMoveVertical('down', delta, animation);
}

function zoomLeft(delta = config.zoomMoveStep, animation = false)
{
	panels.removeAllMasks(true);
	return zoomMove(-delta, 0, animation);
}

function zoomRight(delta = config.zoomMoveStep, animation = false)
{
	panels.removeAllMasks(true);
	return zoomMove(delta, 0, animation);
}

function zoomMove(x = 0, y = 0, animation = false)
{
	if(!haveZoom) return false;

	const prevY = scalePrevData.tranY;

	dragZoom(x, y, animation);
	dragZoomEnd(true);

	return Math.abs(scalePrevData.tranY - prevY) > 0.5;
}

// If the image original size scale corresponds to the current scale, mark it as original size
function setOriginalSize(currentScale)
{
	if(currentScale === 1 && _config.readingNotEnlargeMoreThanOriginalSize)
		return;

	const contentRight = template._contentRight();
	const images = contentRight.querySelectorAll('.r-img oc-img');

	for(let i = 0, len = images.length; i < len; i++)
	{
		const ocImg = images[i];
		const img = ocImg.querySelector('img');

		if(!img)
			continue;

		const devicePixelRatio = window.devicePixelRatio;

		const index = +img.dataset.index;
		const image = ai.size(imagesData[index]) || [];

		const width = +ocImg.dataset.width;
		const height = +ocImg.dataset.height;

		const scale = ((image.width / width + image.height / height) / 2) / devicePixelRatio;

		if(scale === currentScale)
			img.classList.add('zoomOriginalSize');
		else
			img.classList.remove('zoomOriginalSize');
	}
}

// Reset zoom or show in original size if is current in 1 scale
function resetZoom(animation = true, apply = true, center = true, delayed = false)
{
	panels.removeAllMasks(true);

	if(currentScale !== 1)
		settings.set('readingPrevZoom', {scale: currentScale, tranX: scalePrevData.tranX, tranY: scalePrevData.tranY});

	currentScale = 1;

	if(!apply)
	{
		resetZoomState();
		return;
	}

	if(readingGlobalZoom() && readingViewIs('scroll'))
	{
		applyScale(animation, currentScale, true);
	}
	else
	{
		applyScale(animation, currentScale, true, false, delayed);

		originalRect = false;
		scalePrevData = {tranX: 0, tranX2: 0, tranY: 0, tranY2: 0, scale: 1, scrollTop: 0};
		haveZoom = false;
		zoomMoveData.active = false;
		currentZoomIndex = false;

		render.setScale(1, ((readingGlobalZoom() && readingViewIs('scroll')) || (readingGlobalZoomSlide() && !readingViewIs('scroll'))), doublePage.active());
	}
}

function zoomToOriginalSize(animation = true, apply = true, center = true)
{
	panels.removeAllMasks(true);

	let _image = contextMenu.getCurrentImage(false, false);
	if(_image.folder || _image.blank) _image = contextMenu.getCurrentImage(false, false, 1) || false;

	if(_image && !_image.folder && !_image.blank)
	{
		const contentRight = template._contentRight();

		const image = ai.size(_image) || [];
		const img = contentRight.querySelector('.r-img-i'+_image.index+' oc-img');

		if(img)
		{
			if(zoomMoveData.active)
				return;

			const devicePixelRatio = window.devicePixelRatio;

			const width = +img.dataset.width;
			const height = +img.dataset.height;

			currentScale = ((image.width / width + image.height / height) / 2) / devicePixelRatio;

			if(apply)
			{
				const {scale, tranX, tranY} = config.readingPrevZoom;

				applyScale(animation, currentScale, center, (currentScale < 1) ? true : false);

				if(center && scale === currentScale && tranX !== undefined && tranY !== undefined)
					goToZoom(tranX, tranY, null);
			}
			else
			{
				setOriginalSize(currentScale);
			}
			return;
		}
	}
}

function zoomToPrevZoom(animation = true, apply = true, center = true)
{
	panels.removeAllMasks(true);

	const {scale, tranX, tranY} = config.readingPrevZoom;
	currentScale = scale;

	if(apply)
	{
		applyScale(animation, currentScale, center, (currentScale < 1) ? true : false);
		
		if(center && tranX !== undefined && tranY !== undefined)
			goToZoom(tranX, tranY, null);
	}
	else
	{
		setOriginalSize(currentScale);
	}
}

function resetZoomOrOriginalSize(animation = true, apply = true, center = true)
{
	if(currentScale == 1)
		zoomToOriginalSize(animation, apply, center);
	else
		resetZoom(animation, apply, center);
}
function resetZoomOrPrevZoom(animation = true, apply = true, center = true)
{
	if(currentScale == 1)
		zoomToPrevZoom(animation, apply, center);
	else
		resetZoom(animation, apply, center);
}

function resetZoomOrButtonConfig(animation = true, apply = true, center = true)
{
	if(config.readingResetZoomButtonToPrevZoom)
		resetZoomOrPrevZoom(animation, apply, center);
	else
		resetZoomOrOriginalSize(animation, apply, center);
}

function startWithPrevZoom(animation = true, apply = true, center = true)
{
	if(restoringTabState)
		return;

	let scale = 1;

	if(config.readingStartWithPrevZoomPerFile && dom?.history?.mainPath)
	{
		const savedFileScale = storage.getKey('readingPerFileZoom', relative.path(dom.history.mainPath));

		if(typeof savedFileScale === 'number')
			scale = savedFileScale;
		else if(config.readingStartWithPrevZoom)
			scale = config.readingStartPrevZoom;
	}
	else if(config.readingStartWithPrevZoom)
	{
		scale = config.readingStartPrevZoom;
	}

	if(!scale || scale === 1)
		return;

	applyScale(false, scale, true, (scale < 1) ? true : false);
	currentScale = scale;

	// Move image to top or bottom depending on reading direction and manga mode
	const offset = !readingManga() ? 99999 : -99999;

	if(config.readingMoveZoomWithMouse)
		applyMoveZoomWithMouse();
	else
		zoomMove(0, readingDirection ? offset : -offset);
}

/*
// Debug
let registeredMutationObserver = false;

function findMutation()
{
	if(registeredMutationObserver)
		return;

	const element = document.querySelector('.r-img-i113 img');
	if(!element)
		return;

	clearInterval(intervalId);

	registeredMutationObserver = true;

	const observer = new MutationObserver(mutations =>
	{
		console.group('[DOM modification]');

		console.trace('Call stack del observer');

		for(const mutation of mutations)
		{
			console.log({
				type: mutation.type,
				target: mutation.target,
				attribute: mutation.attributeName,
				oldValue: mutation.oldValue,
				class: mutation.target.className,
				style: mutation.target.getAttribute('style'),
			});
		}

		console.groupEnd();
	});

	observer.observe(element, {
		attributes: true,
		attributeOldValue: true,
		childList: true,
		subtree: true
	});
}

const intervalId = setInterval(findMutation, 1);
*/

// Fix blur on zoom cause by tranform scale, TODO: It is still possible that it may not work well in some cases.
function fixBlurOnZoom(scale = 1, index = false)
{
	const inverseScale = 1 / scale;
	const scaleIncrease = scale - 1;

	const contentRight = template._contentRight();
	const images = index !== false ? contentRight.querySelectorAll('.image-position'+index+' oc-img img') : contentRight.querySelectorAll('.r-img oc-img img');
	
	const scrollTop = dom.getContentRightScrollTop();
	const isScroll = readingViewIs('scroll');
	const viewSize = view.viewSize(isScroll);

	const dpr = window.devicePixelRatio;
	const inverseDPR = 1 / dpr;

	const viewDPR = {
		top: viewSize.top * dpr,
		left: viewSize.left * dpr,
		height: viewSize.height * dpr,
		width: viewSize.width * dpr,
	};

	const halfHeight = viewDPR.height / 2;
	const halfWidth = viewDPR.width / 2;

	for(let i = 0, len = images.length; i < len; i++)
	{
		const img = images[i];
		const image = imagesData[+img.dataset.index] || [];

		const rendered = image.rendered;
		const position = view.imagesFullPosition[image.distribution.key1][image.distribution.key2] ?? [];
		const original = position.original;

		const renderedDPR = {
			top: rendered.top * dpr,
			// left: rendered.left * dpr,
		};

		const originalDPR = {
			top: original.top * dpr,
			left: original.left * dpr,
		};

		const imageEdges = {
			top: originalDPR.top + renderedDPR.top + viewDPR.top,
			left: originalDPR.left + viewDPR.left,
		};

		// Round, Even if the image isn't actually centered on a physical pixel, Chrome will center it as long as there is no transform applied.
		const imageEdgesRound = {
			top: Math.round(imageEdges.top),
			left: Math.round(imageEdges.left),
		};
		
		const transformOrigin = {
			top: viewDPR.top + (isScroll ? 0 : halfHeight),
			left: viewDPR.left + halfWidth,
		};

		const displacementFromOrigin = {
			top: (transformOrigin.top - imageEdges.top) * scaleIncrease,
			left: (transformOrigin.left - imageEdges.left) * scaleIncrease,
		};

		let left = ((imageEdgesRound.left - displacementFromOrigin.left) % 1);
		let top = ((imageEdgesRound.top - displacementFromOrigin.top) % 1);

		left = -(left);
		top = -(top);

		left /= dpr;
		top /= dpr;

		if(left <= -0.5) left += inverseDPR;
		else if(left > 0.5) left -= inverseDPR;

		if(top <= -0.5) top += inverseDPR;
		else if(top > 0.5) top -= inverseDPR;

		const ocImg = img.parentElement;

		let width, height;

		width = +ocImg.dataset.width;
		height = +ocImg.dataset.height;

		width = Math.round(width * scale * dpr);
		height = Math.round(height * scale * dpr);

		const rotated = image?.rotated == 1 || image?.rotated == 2;
		if(rotated) [width, height] = [height, width];

		img.style.width = (width / dpr)+'px';
		img.style.height = (height / dpr)+'px';
		img.style.transform = 'scale('+inverseScale+') '+rotateImage(image?.rotated, left, top);
	}
}

function getIndexImagesSize(index)
{
	const contentRight = template._contentRight();

	let width = 0;
	let height = 0;

	const images = contentRight.querySelectorAll('.reading-body .image-position'+index+' .r-img > *');

	const len = images.length;
	const clip = readingImageClip();
	const clipWidth = 1 - ((clip.left + clip.right) / 100);
	const clipHeight = 1 - ((clip.top + clip.bottom) / 100);

	if(len == 1)
		width += readingMargin().left * 2;

	for(let i = 0; i < len; i++)
	{
		let img = images[i];
		const isImage = img.firstElementChild?.tagName === 'IMG';
		const imageWidth = +img.dataset.width * (isImage ? clipWidth : 1);
		const imageHeight = +img.dataset.height * (isImage ? clipHeight : 1);

		width += imageWidth;

		if(i > 0)
		{
			if(i == 1)
				width += +img.dataset.left * 3;
			else
				width += +img.dataset.left;
		}

		let _height = imageHeight + (readingMargin().top * 2);

		if(_height > height) height = _height;
	}

	return {
		width: width,
		height: height,
	};
}

function notCrossZoomLimits(x, y, scale = false, crossZoomLimits = false)
{
	scale = scale !== false ? scale : scalePrevData.scale;

	const margin = readingMargin();

	const offsetX = config.readingAlignToPageBounds ? margin.left * scale : 0;
	const offsetY = config.readingAlignToPageBounds ? margin.top * scale : 0;
	
	let indexSize = getIndexImagesSize((readingGlobalZoom() && readingViewIs('scroll')) ? (currentIndex - 1) : currentZoomIndex);

	let maxX = indexSize.width * 0.5 * scale - originalRect.width * 0.5;
	let minX = indexSize.width * -0.5 * scale - originalRect.width * -0.5;

	maxX -= offsetX;
	minX += offsetX;

	if(maxX < 0) maxX = 0;
	if(minX > 0) minX = 0;

	let maxDiff = readingViewIs('scroll') ? ((originalRect.top + originalRect.height) - (originalRectReadingBody.top + originalRectReadingBody.height)) : 0;
	let minDiff = readingViewIs('scroll') ? (originalRect.top - originalRectReadingBody.top) : 0;

	let maxY = (indexSize.height * 0.5 * scale - originalRect.height * 0.5) - (minDiff < 0 ? minDiff : 0);
	let minY = (indexSize.height * -0.5 * scale - originalRect.height * -0.5) - (maxDiff > 0 ? maxDiff + margin.top : 0);

	if(crossZoomLimits)
		return {x: x, y: y, maxX: maxX, maxY: maxY, height: indexSize.height, width: indexSize.width};

	maxY -= offsetY;
	minY += offsetY;

	if(maxY < 0) maxY = 0;
	if(minY > 0) minY = 0;

	if(x > maxX)
		x = maxX;
	else if(x < minX)
		x = minX;

	if(y > maxY)
		y = maxY;
	else if(y < minY)
		y = minY;

	return {x: x, y: y, maxX: maxX, maxY: maxY, height: indexSize.height, width: indexSize.width};
}

// Drag zoom
function dragZoom(dx, dy, animation = false)
{
	return applyZoom(scalePrevData.tranX2 + dx, scalePrevData.tranY2 + dy, animation);
}

// Go to zoom position
function goToZoom(x, y, animation = false, crossZoomLimits = false)
{
	applyZoom(x, y, animation, crossZoomLimits);
	dragZoomEnd(true);
}

function applyZoom(x, y, animation = false, crossZoomLimits = false)
{
	const transition = app.scrollTransition('dragZoom', animation ? _config.readingViewSpeed : 0);
	const withLimits = notCrossZoomLimits(x, y, crossZoomLimits);

	const diff = {
		x: x - withLimits.x,
		y: y - withLimits.y,
	};

	x = withLimits.x;
	y = withLimits.y;

	const contentRight = template._contentRight();

	if(readingGlobalZoom() && readingViewIs('scroll'))
	{
		scalePrevData.tranX = zoomMoveData.tranX = x;
		zoomMoveData.tranY = scalePrevData.tranY;

		dom.this(contentRight).find('.reading-body > div').css({
			...(animation !== null ? {transition: `transform ${transition.speed}s ${transition.function}, z-index 0s`} : {}),
			transform: `translateX(${app.roundDPR(x)}px) translateY(${app.roundDPR(scalePrevData.tranY)}px) scale(${scalePrevData.scale})`,
			transformOrigin: 'top center',
		});
	}
	else
	{
		zoomMoveData.tranX = x;
		zoomMoveData.tranY = y;

		dom.this(contentRight).find('.image-position'+currentZoomIndex, true).css({
			...(animation !== null ? {transition: `transform ${transition.speed}s ${transition.function}, z-index 0s`} : {}),
			transform: `translateX(${app.roundDPR(x)}px) translateY(${app.roundDPR(y)}px) scale(${scalePrevData.scale})`,
			transformOrigin: 'center center',
		});
	}

	return diff;
}


function dragZoomEnd(force = false)
{
	if(zoomMoveData.active || force)
	{
		if(typeof zoomMoveData.tranX !== 'undefined')
		{
			scalePrevData.tranX = scalePrevData.tranX2 = zoomMoveData.tranX;
			scalePrevData.tranY = scalePrevData.tranY2 = zoomMoveData.tranY;
		}

		zoomMoveData.active = false;
	}
}

function getTabState()
{
	const content = template._contentRight().firstElementChild;
	const data = {
		scaleData: {...scalePrevData},
		scrollTop: readingViewIs('scroll') && content ? content.scrollTop : undefined,
		window: {
			width: window.innerWidth,
			height: window.innerHeight,
		}
	};

	return data;
}

let restoringTabState = false;

function stateScrollTop(data)
{
	const width = window.innerWidth;
	const height = window.innerHeight;

	// Avoid restore scrollTop if the window size has changed
	// TODO: Consider using stayInLine to solve this
	const windowChangedSize = data?.window?.width !== width || data?.window?.height !== height;

	const scrollTop = data?.scrollTop;
	const hasScrollTop = Number.isFinite(scrollTop);
	const restoreScrollTop = hasScrollTop && readingViewIs('scroll') && !windowChangedSize ? scrollTop : false;

	return {
		restoreScrollTop,
		hasScrollTop,
		scrollTop,
	};
}

async function setTabState(data)
{
	const scaleData = data?.scaleData ?? false;
	const {restoreScrollTop, hasScrollTop, scrollTop} = stateScrollTop(data);

	if((scaleData && scaleData.scale !== 1) || hasScrollTop)
	{
		await onLoadPromise.promise;

		if(scaleData && scaleData.scale !== 1)
		{
			applyScale(false, scaleData.scale, true, (scaleData.scale < 1) ? true : false, false, {restoreScrollTop});
			applyZoom(scaleData.tranX, scaleData.tranY, false);
			// dragZoomEnd(true);

			scalePrevData.tranX = scalePrevData.tranX2 = zoomMoveData.tranX;

			if(!(readingGlobalZoom() && readingViewIs('scroll')))
				scalePrevData.tranY = scalePrevData.tranY2 = zoomMoveData.tranY;
			
			currentScale = scaleData.scale;
		}

		if(restoreScrollTop !== false)
			template._contentRight().firstElementChild.scrollTop = restoreScrollTop;
	}

	restoringTabState = false;
}

async function setTabStateFirst(data, incognito = false)
{
	tabIncognito = incognito;
	updateIncognitoIndicator();

	if(data === false)
	{
		restoringTabState = false;
		return;
	}

	const {restoreScrollTop, hasScrollTop, scrollTop} = stateScrollTop(data);

	restoringTabState = {
		...data,
		restoreScrollTop,
	} ?? false;
}

// Move scroll whit mouse
var scrollWithMouseStatus = {};

function startScrollWithMouse()
{
	if(config.readingScrollWithMouse)
	{
		let content = template._contentRight().firstElementChild;
		let rect = template._barHeader().getBoundingClientRect();

		scrollWithMouseStatus = {
			active: true,
			content: content,
			scrollTop: content.scrollTop,
			headerHeight: rect.height + rect.top,
		};

		scrollWithMouse();
	}
	else
	{
		scrollWithMouseStatus = {};
	}
}

function scrollWithMouse()
{
	if(!scrollWithMouseStatus.active) return;

	if(onReading && isLoaded && readingViewIs('scroll') && !events.dialogOrMenuActive())
	{
		let contentScrollTop = scrollWithMouseStatus.content.scrollTop;
		let scrollTop = scrollWithMouseStatus.scrollTop;

		if(Math.abs(contentScrollTop - scrollTop) > 5)
			scrollTop = contentScrollTop;

		let pageY = currentMousePosition.pageY;
		let pageX = currentMousePosition.pageX;

		let height = window.innerHeight;
		let zone = height / 4;

		let width = window.innerWidth;
		let zoneWidth = width / 4;

		let offset = 0;

		if(pageY < zone)
			offset = pageY - zone;
		else if(pageY > height - zone)
			offset = pageY - (height - zone);

		offset = offset / zone * 15;

		if(offset != 0 && pageY > scrollWithMouseStatus.headerHeight && pageX > zoneWidth && pageX < width - zoneWidth && isMouseenter.document)
		{
			let scrollHeight = scrollWithMouseStatus.content.scrollHeight;
			scrollTop = scrollTop + offset;

			if(scrollTop < 0)
				scrollTop = 0;
			else if(scrollTop > scrollHeight)
				scrollTop = scrollHeight;

			scrollWithMouseStatus.scrollTop = scrollTop;
			scrollWithMouseStatus.content.scrollTop = scrollTop;

			reading.scrollNextOrPrevComic(offset < 0, true);
		}
	}

	window.requestAnimationFrame(scrollWithMouse);
}

function rotateImage(rotated = false, x = 0, y = 0)
{
	if(rotated == 3)
		return 'rotate(180deg) translate(calc(-100% + '+x+'px), calc(-100% + '+y+'px))';
	else if(rotated)
		return 'rotate('+(rotated == 1 ? '-' : '')+'90deg) '+(rotated == 1 ? 'translate(calc(-100% + '+x+'px), '+y+'px)' : 'translate('+x+'px, calc(-100% + '+y+'px))');
	else if(x || y)
		return 'translate('+x+'px, '+y+'px)';

	return '';
}

//Turn the magnifying glass on and off
function activeMagnifyingGlass(active = null, gamepad = false, fromSwitch = false)
{
	// Toggle magnifying glass
	if(active === null) active = !config.readingMagnifyingGlass;

	if(active)
	{
		storage.setKey('config', 'readingMagnifyingGlass', true);
		render.setMagnifyingGlassStatus(config.readingMagnifyingGlassZoom, doublePage.active());

		if(gamepad)
		{
			const rect = getViewportRect();

			let pageX = (rect.width / 2) + rect.left;
			let pageY = (rect.height / 2) + rect.top;

			magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}});
		}
		else if(pointermoveEvent && !fromSwitch)
		{
			magnifyingGlassControl(1, pointermoveEvent);
		}
	}
	else
	{
		storage.setKey('config', 'readingMagnifyingGlass', false);
		magnifyingGlassControl(0);
		render.setMagnifyingGlassStatus(false);
	}
}

//Magnifying glass settings
function changeMagnifyingGlass(mode, value, save)
{
	const rect = getViewportRect();

	let pageX = (rect.width / 2) + rect.left;
	let pageY = (rect.height / 2) + rect.top;

	if(mode == 1) //Set the zoom
	{
		magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}}, {zoom: value});

		if(save) storage.setKey('config', 'readingMagnifyingGlassZoom', value);

		render.setScaleMagnifyingGlass(value, doublePage.active());
	}
	else if(mode == 2) //Set the size
	{
		magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}}, {size: value});

		if(save) storage.setKey('config', 'readingMagnifyingGlassSize', value);
	}
	else if(mode == 3) //Set the ratio
	{
		magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}}, {ratio: value});

		if(save) storage.setKey('config', 'readingMagnifyingGlassRatio', value);
	}
	else if(mode == 4) //Set the radius
	{
		magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}}, {radius: value});

		if(save) storage.setKey('config', 'readingMagnifyingGlassRadius', value);
	}
}

var magnifyingGlassView = false, magnifyingGlassPosition = {x: false, y: false, mode: false};

function magnifyingGlassControlPrev()
{
	if(magnifyingGlassPosition.mode !== false)
		magnifyingGlassControl(magnifyingGlassPosition.mode, {pageX: magnifyingGlassPosition.x, pageY: magnifyingGlassPosition.y, originalEvent: {touches: false}});
}

//Magnifying glass control
var magnifyingGlassControlST = false, prevMagnifyingGlassControlRect = false;

function magnifyingGlassControl(mode, event = false, lensData = false)
{
	let x = 0, y = 0;

	if(event)
	{
		const originalEvent = event.originalEvent || event;

		x = originalEvent.touches ? originalEvent.touches[0].pageX : (event.pageX || !event.clientX ? event.pageX : event.clientX);
		y = originalEvent.touches ? originalEvent.touches[0].pageY : (event.pageY || !event.clientY ? event.pageY : event.clientY);
	}

	let contentRight = template._contentRight();

	if(mode == 1)
	{
		if(mode !== magnifyingGlassPosition.mode)
			clearTimeout(magnifyingGlassControlST);

		let ratio = lensData?.ratio ? lensData.ratio : config.readingMagnifyingGlassRatio;
		let zoom = lensData?.zoom ? lensData.zoom : config.readingMagnifyingGlassZoom;
		let lensWidth = lensData?.size ? lensData.size : config.readingMagnifyingGlassSize;
		let lensHeight = Math.round(lensWidth * ratio);

		let lensHeightM = Math.round(lensHeight / 2);
		let lensWidthM = Math.round(lensWidth / 2);

		let top = (y - lensHeightM);
		let left = (x - (lensWidth / 2));

		let rect = showComicSkip !== false && prevMagnifyingGlassControlRect ? prevMagnifyingGlassControlRect : contentRight.querySelector('.reading-body').getBoundingClientRect();
		prevMagnifyingGlassControlRect = rect;

		let topLens = y - rect.top - (lensHeightM / zoom);
		let leftLens = x - rect.left - lensWidthM;

		dom.this(contentRight).find('.reading-lens').css({
			display: 'block',
			contentVisibility: 'visible',
			transform: 'translate('+left+'px, '+top+'px)',
			width: lensWidth+'px',
			height: lensHeight+'px',
			borderRadius: ((lensData && typeof lensData.radius != 'undefined') ? lensData.radius : config.readingMagnifyingGlassRadius)+'px'
		}).removeClass('d', 'h').addClass('a');

		dom.this(contentRight).find('.reading-lens > div').css({
			transform: 'scale('+zoom+') translate(' + (-(leftLens)) + 'px, ' + (-(topLens)) + 'px)',
			transformOrigin: '',
			transition: '',
		});

		magnifyingGlassView = true;

		magnifyingGlassPosition = {
			x: x,
			y: y,
			mode: mode,
		};

		contentRight.style.cursor = 'none';
	}
	else
	{
		if(mode !== magnifyingGlassPosition.mode)
		{
			magnifyingGlassControlST = setTimeout(function(){

				dom.this(contentRight).find('.reading-lens').css({display: 'none', contentVisibility: 'hidden'});

			}, 300);
		}

		dom.this(contentRight).find('.reading-lens').removeClass('a').addClass('d');
		magnifyingGlassView = false;
		magnifyingGlassPosition.mode = mode;

		contentRight.style.cursor = '';
	}

	//view.calculateView();
}

let resizeAfterLoad = false;

function resized()
{
    if(onLoadPromise)
    {
        if(resizeAfterLoad)
            return;

        resizeAfterLoad = onLoadPromise.promise.then(function(){
            resizeAfterLoad = false;
            resized();
        });

        return;
    }

	originalRect = false;
	originalRectReadingBody = false;
	originalRect2 = false;
	originalRectReadingBody2 = false;
	contentRightRect = false;

	if((onReading || _onReading) && isLoaded)
	{
		if(!readingIsEbook)
		{
			view.disposeImages();
			view.calculateView();
			zoomScrollHeight();
			view.stayInLine.recalculate(true);
		}

		render.resized(doublePage.active());
		fastUpdateEbookPages(false, true);
		generateEbookPagesDelayed();
		hideMouseInFullscreen();
		setOriginalSize(currentScale);
	}

	// view.stayInLine.getPreviusContentSize();
}

var hiddenContentLeft = false, hiddenBarHeader = false, hiddenTabsBar = false, hideContentDisableTransitionsST = false, hideContentST = false, hideContentRunningST = false, shownContentLeft = false, shownBarHeader = false;

let hideWindowButtonsAnimating = false;

function hideWindowButtons(hide = false, animation = false)
{
	const win = electronRemote.getCurrentWindow();
	const date = Date.now() - (1000 / 120); // Start in prev frame to avoid delay

	const fullHide = hiddenBarHeader && hiddenTabsBar;
	hide = fullHide && hide;

	// const computedStyle = getComputedStyle(document.querySelector('.app'));
	// const symbolColor = computedStyle.getPropertyValue('--md-sys-color-on-surface-variant').trim() || '#7F7F7F';
	const symbolColor = titleBar.colors.symbolColor;
	const color = app.hexToRgb(symbolColor);

	const _animate = function() {

		const duration = 200;
		const elapsed = Date.now() - date;
		const progress = Math.min(elapsed / duration, 1);

		const value = animate.value({
			progress,
			from: 0,
			to: 1,
			bezier: 'ease',
		});

		setWindowButtons(win, hide ? (1 - value) : value, color);

		if(elapsed < duration)
		{
			window.requestAnimationFrame(_animate);
		}
		else
		{
			setWindowButtons(win, hide ? 0 : 1, color);
			hideWindowButtonsAnimating = false;
		}
	}

	if(animation && fullHide)
	{
		if(hideWindowButtonsAnimating) return;
		hideWindowButtonsAnimating = true;
		_animate();
	}
	else
	{
		setWindowButtons(win, hide ? 0 : 1, color);
	}
}

function setWindowButtons(win, progress = 0, color = {r: 0, g: 0, b: 0})
{
	const calculate = function(from, to) {

		const value = Math.round(from + ((to - from) * progress));
		return Math.max(from, Math.min(to, value));

	}

	if(process.platform == 'darwin')
	{
		win.setWindowButtonPosition({
			x: 13,
			y: calculate(-92, 13),
		});
	}
	else
	{
		const min = process.platform == 'win32' ? 24 : -65;

		const overlay = {
			height: calculate(min, 40) || -1, // Avoid 0 because shows the buttons in Linux
		};

		if(process.platform == 'win32')
			overlay.symbolColor = `rgba(${color.r}, ${color.g}, ${color.b}, ${calculate(0, 1)})`;

		win.setTitleBarOverlay(overlay);
	}
}

function getHideContent(fullScreen = undefined)
{
	fullScreen = fullScreen ?? isFullScreen;

	let _hideContentLeft = false;
	let _hideBarHeader = false;
	let _hideTabsBar = false;

	if(onReading && fullScreen)
	{
		_hideContentLeft = config.readingHideContentLeftFullScreen;
		_hideBarHeader = config.readingHideBarHeaderFullScreen;
		_hideTabsBar = config.readingHideTabsBarFullScreen;
	}
	else if(onReading)
	{
		_hideContentLeft = config.readingHideContentLeft;
		_hideBarHeader = config.readingHideBarHeader;
		_hideTabsBar = config.readingHideTabsBar;
	}

	return {
		hideContentLeft: _hideContentLeft,
		hideBarHeader: _hideBarHeader,
		hideTabsBar: _hideTabsBar && (_hideBarHeader || fullScreen),
	};
}

function hideContent(fullScreen = false, first = false)
{
	const {hideContentLeft: _hideContentLeft, hideBarHeader: _hideBarHeader, hideTabsBar: _hideTabsBar} = getHideContent(fullScreen);

	clearTimeout(hideContentDisableTransitionsST);

	const bars = dom.queryAll('.bar-header, .content-left, .tabs-bar');
	bars.css({transition: '0s'});

	hideContentDisableTransitionsST = setTimeout(function() {

		bars.css({transition: ''});

	}, 10);

	const changed = (hiddenContentLeft != _hideContentLeft || hiddenBarHeader != _hideBarHeader || hiddenTabsBar != _hideTabsBar);

	const app = document.querySelector('.app');

	if(_hideContentLeft)
	{
		app.classList.add('hide-content-left');
		hiddenContentLeft = true;
	}
	else
	{
		app.classList.remove('hide-content-left');
		dom.query('.content-left').removeClass('show');
		hiddenContentLeft = false;
	}

	if(_hideBarHeader)
	{
		app.classList.add('hide-bar-header');
		hiddenBarHeader = true;
	}
	else
	{
		app.classList.remove('hide-bar-header');
		hiddenBarHeader = false;
	}

	if(_hideTabsBar)
	{
		app.classList.add('hide-tabs-bar');
		hiddenTabsBar = true;
	}
	else
	{
		app.classList.remove('hide-tabs-bar');
		hiddenTabsBar = false;
	}

	showHideHeader();
	dom.this(template._contentRight()).find('.reading-progress').class(fullScreen ? config.readingShowPageNumberFullScreen : config.readingShowPageNumber, 'active');

	if(changed && !first && onReading)
		resized();
}

function hideBarHeader(value = null)
{
	if(value === null) value = !(isFullScreen ? config.readingHideBarHeaderFullScreen : config.readingHideBarHeader);

	dom.query('.menu-simple-hide-tabs-bar').class((!value && !isFullScreen), 'disable-pointer');

	if(isFullScreen)
		storage.setKey('config', 'readingHideBarHeaderFullScreen', value);
	else
		storage.setKey('config', 'readingHideBarHeader', value);

	hideContent(isFullScreen);
}

function hideTabsBar(value = null)
{
	if(value === null) value = !(isFullScreen ? config.readingHideTabsBarFullScreen : config.readingHideTabsBar);

	if(isFullScreen)
		storage.setKey('config', 'readingHideTabsBarFullScreen', value);
	else
		storage.setKey('config', 'readingHideTabsBar', value);

	hideContent(isFullScreen);
}

function hideContentLeft(value = null)
{
	if(value === null) value = !(isFullScreen ? config.readingHideContentLeftFullScreen : config.readingHideContentLeft);

	if(isFullScreen)
		storage.setKey('config', 'readingHideContentLeftFullScreen', value);
	else
		storage.setKey('config', 'readingHideContentLeft', value);

	hideContent(isFullScreen);
}

function setIncognito(value)
{
	storage.setKey('config', 'readingIncognito', value);
	updateIncognitoIndicator();
}

function isIncognito()
{
	return Boolean(config.readingIncognito || tabIncognito);
}

function updateIncognitoIndicator()
{
	const indicator = document.querySelector('.button-reading-incognito');
	const separator = document.querySelector('.separator-incognito');
	const display = isIncognito() ? '' : 'none';

	if(indicator)
		indicator.style.display = display;

	if(separator)
		separator.style.display = display;
}

let clockTimer = null;

function clockText()
{
	return new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
}

function updateClock()
{
	const clock = document.querySelector('.bar-header .bar-clock');
	if(!clock) return;

	const visible = Boolean(isFullScreen && config.readingShowClockFullScreen);
	clock.classList.toggle('hidden', !visible);
	clock.textContent = visible ? clockText() : '';

	if(visible && !clockTimer)
		clockTimer = setInterval(updateClock, 1000);
	else if(!visible && clockTimer)
	{
		clearInterval(clockTimer);
		clockTimer = null;
	}
}

function showClock(value = null)
{
	if(value === null) value = !config.readingShowClockFullScreen;

	storage.setKey('config', 'readingShowClockFullScreen', value);
	updateClock();
}

function showPageNumber(value = null)
{
	if(value === null) value = !(isFullScreen ? config.readingShowPageNumberFullScreen : config.readingShowPageNumber);

	if(isFullScreen)
		storage.setKey('config', 'readingShowPageNumberFullScreen', value);
	else
		storage.setKey('config', 'readingShowPageNumber', value);

	hideContent(isFullScreen);
}

function loadReadingMoreOptions()
{
	handlebarsContext.hideContent = {
		barHeader: isFullScreen ? config.readingHideBarHeaderFullScreen : config.readingHideBarHeader,
		tabsBar: isFullScreen ? config.readingHideTabsBarFullScreen : config.readingHideTabsBar,
		contentLeft: isFullScreen ? config.readingHideContentLeftFullScreen : config.readingHideContentLeft,
		showPageNumber: isFullScreen ? config.readingShowPageNumberFullScreen : config.readingShowPageNumber,
		showClock: config.readingShowClockFullScreen,
		incognito: config.readingIncognito,
		isFullScreen: isFullScreen,
	};

	$('#reading-more-options .menu-simple').html(template.load('reading.elements.menus.more.options.html'));

	events.events();
}

function readingViewIs(value)
{
	if(value == 'scroll' && (_config.readingWebtoon || _config.readingView == 'panels'))
		return true;

	if((_config.readingView == value || (value == 'compact' && _config.readingView != 'scroll' && _config.readingView != 'slide' && _config.readingView != 'panels')) && !_config.readingWebtoon)
		return true;

	return false;
}

function readingView()
{
	if(_config.readingWebtoon)
		return 'scroll';

	return _config.readingView;
}

function readingManga()
{
	return (_config.readingManga && _config.readingMangaReverseNavigation && !readingViewIs('scroll'));
}

function readingGlobalZoom()
{
	return config.readingGlobalZoom || readingViewIs('panels');
}

function readingGlobalZoomSlide()
{
	return config.readingGlobalZoomSlide;
}

var activeOnScroll = true;

function disableOnScroll(disable = true)
{
	activeOnScroll = !disable;
	if(!disable) view.stayInLine.getPreviusContentSize();
}

function setReadingDragScroll(dragScroll)
{
	if(readingDragScroll && readingDragScroll.start)
		readingDragScroll.endResolve();

	readingDragScroll = dragScroll;
}

function updateReadingPagesConfig(key, value)
{
	_config[key] = value; 

	if(currentReadingConfigKey === false)
	{
		var readingPagesConfig = storage.getKey('readingPagesConfig', dom.history.mainPath);
		if(!readingPagesConfig || readingPagesConfig.configKey > 0)
		{
			if(readingPagesConfig && readingPagesConfig.configKey > 0)
			{
				var readingShortcutPagesConfig = storage.getKey('readingShortcutPagesConfig', readingPagesConfig.configKey);

				if(readingShortcutPagesConfig)
					readingPagesConfig = app.copy(readingShortcutPagesConfig);
				else
					readingPagesConfig = app.copy(config);
			}
			else
			{
				readingPagesConfig = app.copy(config);
			}
		}

		template.globalElement('.reading-shortcut-pages-config .menu-simple-element-icon-select').removeClass('active');

		readingPagesConfig.configKey = false;
		readingPagesConfig[key] = value;

		storage.setKey('readingPagesConfig', dom.history.mainPath, readingPagesConfig);
	}
	else if(currentReadingConfigKey > 0)
	{
		var readingShortcutPagesConfig = storage.getKey('readingShortcutPagesConfig', currentReadingConfigKey);

		if(readingShortcutPagesConfig)
		{		
			readingShortcutPagesConfig[key] = value;

			storage.setKey('readingShortcutPagesConfig', currentReadingConfigKey, readingShortcutPagesConfig);
		}
	}
	else if(currentReadingConfigKey == 0)
	{
		storage.setKey('config', key, value);
	}
}

//Controls the page view
function changePagesView(mode, value, save)
{
	// if(currentScale != 1)
	//	reading.resetZoom(true, false);

	const updateView = function(margin = false, size = false) {

		view.disposeImages(margin, size);
		view.calculateView();
		view.stayInLine.recalculate();

	}

	const imageIndex = reloadIndex();

	if(mode == 0)
	{
		let selectTab = document.querySelector('#reading-pages .tabs > div > div.active').dataset.name;
		loadReadingPages(false, false, selectTab);

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 1) // Set the scroll mode
	{
		updateReadingPagesConfig('readingView', value);

		dom.queryAll('.reading-view .chip.active').removeClass('active');
		dom.query('.reading-view-'+value).addClass('active');

		if(value != 'scroll')
			template.globalElement('.reading-ajust-to-width, .reading-force-single-page').addClass('disable-pointer');
		else
			template.globalElement('.reading-ajust-to-width, .reading-force-single-page').removeClass('disable-pointer');

		if(value === 'panels')
			template.globalElement('.reading-reading-manga').removeClass('disable-pointer');
		else if(_config.readingWebtoon)
			template.globalElement('.reading-reading-manga').addClass('disable-pointer');

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 2) // Sets the margin of the pages
	{
		updateView({margin: value});

		if(save) updateReadingPagesConfig('readingMargin', {margin: value, top: value, bottom: value, left: value, right: value});
		updateEbook(save);
	}
	else if(mode == 3) // Set width adjustment
	{
		updateReadingPagesConfig('readingViewAdjustToWidth', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 4) // Set the speed of the animation when changing pages
	{
		if(save) updateReadingPagesConfig('readingViewSpeed', value);
	}
	else if(mode == 5) // Set the delay when skip from comic
	{
		if(save) updateReadingPagesConfig('readingDelayComicSkip', value);
	}
	else if(mode == 6) // Set the reading to double page
	{
		if(value)
			$('.reading-double-page-shadow, .reading-do-not-apply-to-horizontals, .reading-blank-page, .reading-align-with-next-horizontal, .reading-double-page-gap-switch').removeClass('disable-pointer');
		else
			$('.reading-double-page-shadow, .reading-do-not-apply-to-horizontals, .reading-blank-page, .reading-align-with-next-horizontal, .reading-double-page-gap-switch').addClass('disable-pointer');

		if(value && _config.readingDoublePageGapActive)
			template.globalElement('.reading-double-page-gap').removeClass('disable-pointer');
		else
			template.globalElement('.reading-double-page-gap').addClass('disable-pointer');

		updateReadingPagesConfig('readingDoublePage', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 7) // Disables double-page reading in horizontal images
	{
		updateReadingPagesConfig('readingDoNotApplyToHorizontals', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 8) // Manga reading, invert the direction and double pages
	{
		updateReadingPagesConfig('readingManga', value);
		if(value)
			template.globalElement('.reading-manga-reverse-navigation').removeClass('disable-pointer');
		else
			template.globalElement('.reading-manga-reverse-navigation').addClass('disable-pointer');

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 9) // Webtoon reading, scroll reading and adjust to width
	{
		updateReadingPagesConfig('readingWebtoon', value);

		const manga = readingViewIs('panels') ? '' : '.reading-reading-manga, ';

		if(value)
		{
			template.globalElement('.reading-view-slide, .reading-view-fade, .reading-view-rough-page-turn, .reading-view-smooth-page-turn, '+manga+' .reading-double-page-shadow, .reading-do-not-apply-to-horizontals, .reading-blank-page, .reading-align-with-next-horizontal, .reading-ajust-to-width, .reading-margin-vertical, .reading-force-single-page').addClass('disable-pointer');
		
			if(!_config.readingNotEnlargeMoreThanOriginalSize)
			{
				events.swiftClick.call(template._globalElement().querySelector('.reading-not-enlarge-more-than-original-size .switch'));
				updateReadingPagesConfig('readingNotEnlargeMoreThanOriginalSize', true);
			}
		}
		else
		{
			if(_config.readingView == 'scroll')
				template.globalElement('.reading-ajust-to-width, .reading-force-single-page').removeClass('disable-pointer');
			
			if(_config.readingDoublePage)
				template.globalElement('.reading-double-page-shadow, .reading-do-not-apply-to-horizontals, .reading-blank-page, .reading-align-with-next-horizontal').removeClass('disable-pointer');

			template.globalElement('.reading-view-slide, .reading-view-fade, .reading-view-rough-page-turn, .reading-view-smooth-page-turn, .reading-reading-manga, .reading-double-page, .reading-margin-vertical').removeClass('disable-pointer');
		}

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 10) // Set horizontal margin of the pages
	{
		updateView({left: value, right: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingMargin', {margin: _config.readingMargin.margin, top: _config.readingMargin.top, bottom: _config.readingMargin.bottom, left: value, right: value});
		updateEbook(save);

		reading.doublePage.apply({left: value});
	}
	else if(mode == 11) // Set vertical margin of the pages
	{
		updateView({top: value, bottom: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingMargin', {margin: _config.readingMargin.margin, top: value, bottom: value, left: _config.readingMargin.left, right: _config.readingMargin.right});
		updateEbook(save);
	}
	else if(mode == 12) // Add blank page at first
	{
		updateReadingPagesConfig('readingBlankPage', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 13) // Set width adjustment
	{
		updateReadingPagesConfig('readingHorizontalsMarginActive', value);

		if(value)
			template.globalElement('.reading-horizontals-margin').removeClass('disable-pointer');
		else
			template.globalElement('.reading-horizontals-margin').addClass('disable-pointer');

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 14) // Set horizontal margin of the horizontals pages
	{
		updateView({horizontalsLeft: value, horizontalsRight: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingHorizontalsMargin', {margin: _config.readingHorizontalsMargin.margin, top: _config.readingHorizontalsMargin.top, bottom: _config.readingHorizontalsMargin.bottom, left: value, right: value});
		updateEbook(save);
	}
	/*else if(mode == 15) // Set vertical margin of the horizontals pages
	{
		view.disposeImages({horizontalsTop: value, horizontalsBottom: value});
		view.calculateView();
		view.stayInLine.recalculate();

		if(save) updateReadingPagesConfig('readingHorizontalsMargin', {margin: _config.readingHorizontalsMargin.margin, top: value, bottom: value, left: _config.readingHorizontalsMargin.left, right: _config.readingHorizontalsMargin.right});
	}*/
	else if(mode == 16) // Clip horizontal images
	{
		updateReadingPagesConfig('readingImageClip', {top: _config.readingImageClip.top, bottom: _config.readingImageClip.bottom, left: value, right: value});

		if(readingIsEbook) return;

		view.distribution.htmlItems();
		updateView();

		render.resized(doublePage.active());
		filters.cleanIsBlackAndWhiteCurrent();
	}
	else if(mode == 17) // Clip vertical images
	{
		updateReadingPagesConfig('readingImageClip', {top: value, bottom: value, left: _config.readingImageClip.left, right: _config.readingImageClip.right});

		if(readingIsEbook) return;

		view.distribution.htmlItems();
		updateView();

		render.resized(doublePage.active());
		filters.cleanIsBlackAndWhiteCurrent();
	}
	else if(mode == 18) // Do not enlarge images more than its original size
	{
		updateReadingPagesConfig('readingNotEnlargeMoreThanOriginalSize', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 20) // Force show single page in scroll mode
	{
		updateReadingPagesConfig('readingForceSinglePage', value);

		updateView();

		render.resized(doublePage.active());
		// updateEbook(true);
	}
	else if(mode == 21) // Align double pages with the next horizontal image
	{
		updateReadingPagesConfig('readingAlignWithNextHorizontal', value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 19 || mode == 22) // Rotate images
	{
		const globalElement = template._globalElement();

		const key = (mode == 22 ? 'readingRotate' : 'readingRotateHorizontals');
		const element = (mode == 22 ? globalElement.querySelector('.reading-rotate') : globalElement.querySelector('.reading-rotate-horizontals'));

		const css = {
			1: 'reading-rotate-left',
			2: 'reading-rotate-right',
			3: 'reading-rotate-upside-down',
		};

		const current = _config[key];

		if(current == value)
		{
			dom.this(element).find('.chip.active', true).removeClass('active');

			value = 0;
		}
		else
		{
			dom.this(element).find('.chip.active', true).removeClass('active');
			dom.this(element).find('.chip.'+css[value], true).addClass('active');
		}

		updateReadingPagesConfig(key, value);
		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 23) // Extract images from document (PDF / EPUB)
	{
		updateReadingPagesConfig('readingExtractDocumentImages', value);

		if(value)
			template.globalElement('.reading-ebook-options').addClass('disable-pointer');
		else
			template.globalElement('.reading-ebook-options').removeClass('disable-pointer');

		if(value)
			dom.queryAll('.reading-extract-document-images .switch').addClass('a');
		else
			dom.queryAll('.reading-extract-document-images .switch').removeClass('a');

		reading.reloadAnimated(true, imageIndex);
	}
	else if(mode == 24) // Set double page gap active
	{
		updateReadingPagesConfig('readingDoublePageGapActive', value);

		if(value && doublePage.active())
			template.globalElement('.reading-double-page-gap').removeClass('disable-pointer');
		else
			template.globalElement('.reading-double-page-gap').addClass('disable-pointer');

		updateView();
		render.resized(doublePage.active());

		updateEbook(true);
	}
	else if(mode == 25) // Set double page gap value
	{
		updateView({doublePageGap: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingDoublePageGap', value);
		updateEbook(save);
	}
	else if(mode == 26) // Set limitate size
	{
		updateReadingPagesConfig('readingLimitImageSize', value);

		if(value)
			template.globalElement('.reading-max-width, .reading-max-height, .reading-different-size-in-horizontals').removeClass('disable-pointer');
		else
			template.globalElement('.reading-max-width, .reading-max-height, .reading-different-size-in-horizontals').addClass('disable-pointer');

		if(value && _config.readingHorizontalsSizeActive)
			template.globalElement('.reading-horizontal-max-width').removeClass('disable-pointer');
		else
			template.globalElement('.reading-horizontal-max-width').addClass('disable-pointer');

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 27) // Set reading size width
	{
		updateView(false, {width: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingSize', {width: value, height: _config.readingSize.height});
		updateEbook(save);

		// reading.doublePage.apply({left: value});
	}
	else if(mode == 28) // Set reading size height
	{
		updateView(false, {height: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingSize', {width: _config.readingSize.width, height: value});
		updateEbook(save);
	}
	else if(mode == 29) // Set reading horizontals size active
	{
		updateReadingPagesConfig('readingHorizontalsSizeActive', value);

		if(value)
			template.globalElement('.reading-horizontal-max-width').removeClass('disable-pointer');
		else
			template.globalElement('.reading-horizontal-max-width').addClass('disable-pointer');

		reading.reloadAnimated(false, imageIndex);
	}
	else if(mode == 30) // Set reading horizontals max width
	{
		updateView(false, {horizontalsWidth: value});

		render.resized(doublePage.active());

		if(save) updateReadingPagesConfig('readingHorizontalsSize', {width: value, height: _config.readingHorizontalsSize.height});
		updateEbook(save);

		// reading.doublePage.apply({left: value});
	}
	else if(mode == 31) // Set manga page navigation direction
	{
		updateReadingPagesConfig('readingMangaReverseNavigation', value);
		reading.reloadAnimated(false, imageIndex);
	}
}

function reloadIndex()
{
	let imageIndex = false;
	let newIndex = (currentIndex - 1);

	if(readingManga())
		newIndex = (view.distribution.total - newIndex) - 1;

	eachImagesDistribution(newIndex, ['image', 'blank'], function(image) {

		if(!imageIndex && image.index !== false)
			imageIndex = image.index + (image.blank ? 1 : 0);

	});

	if(!imageIndex)
		imageIndex = currentIndex;

	return imageIndex;
}

function reloadAnimated(full = false, imageIndex = false)
{
	app.setThrottle('readingReloadAnimated', function() {

		if(readingIsEbook) handlebarsContext.loading = true;
		template.loadContentRight('reading.content.right.html', true);

		reading.reload(full, imageIndex);

	}, 10, 20);
}

function reload(full = false, imageIndex = false)
{
	imageIndex = imageIndex !== false ? imageIndex : reloadIndex();

	if(full)
	{
		dom.openComic(true, (imagesData[imageIndex]?.path || dom.history.path), dom.history.mainPath, false, false, true);
	}
	else
	{
		read(readingCurrentPath, imageIndex, false, readingIsPdf, readingIsEbook);
	}
}

function change(key, value)
{
	/*switch (key)
	{
		case 'pageSoundEffect':

			_config.readingSoundEffect.page.play = value;
			updateReadingPagesConfig('readingSoundEffect', _config.readingSoundEffect);

			break;
	}*/
}

storage.onChangeFromOtherInstance('bookmarks', function() {

	if(onReading && isLoaded)
	{
		currentPageIsBookmark()
	}

});

//Change the bookmark icon
function activeBookmark(active = false)
{
	if(active)
		template.barHeader('.button-bookmark').addClass('fill').attr('hover-text', language.reading.removeBookmark);
	else
		template.barHeader('.button-bookmark').removeClass('fill').attr('hover-text', language.reading.addBookmark);
}

function getBookmarks()
{
	const bookmarks = relative.get('bookmarks');
	return bookmarks?.[dom.history.mainPath] ?? [];
}

function currentPageIsBookmark()
{
	const images = reading.getImageByPosition(reading.currentImagePosition(), false);

	for(const image of images)
	{
		if(isBookmark(p.normalize(image.path)))
			return true;
	}

	return false;
}

//Check if a path is a bookmarks
function isBookmark(path, _return = false)
{
	path = p.relative(dom.history.mainPath || '', path);
	let i = false;

	const bookmarks = getBookmarks();

	if(readingIsEbook)
	{
		let _path = path.replace(/\?page=[0-9]+$/, '');
		let page = app.extract(/\?page=([0-9]+)$/, path, 1);

		page = _ebook.pages[page];

		let min = page.chapterProgressSize == page.chapterProgress ? 0 : page.chapterProgress - (page.chapterProgressSize / 2);
		let max = page.chapterProgress + (page.chapterProgressSize / 2);

		for(let key in bookmarks)
		{
			let bookmark = bookmarks[key];

			if(bookmark.path === _path && bookmark.chapterProgress >= min && bookmark.chapterProgress < max)
			{
				i = key;
				break;
			}
		}
	}
	else
	{
		for(let key in bookmarks)
		{
			if(bookmarks[key].path === path)
			{
				i = key;
				break;
			}
		}
	}

	if(_return)
		return i;

	if(i !== false)
	{
		activeBookmark(true);
		return true;
	}
	else
	{
		activeBookmark(false);
		return false;
	}
}

//Create and delete bookmarks
function createAndDeleteBookmark(index = false, force = null)
{
	let imageIndex = false;

	if(!index)
	{
		let imageBookmark = false;

		let newIndex = (currentIndex - 1);

		if(readingManga())
			newIndex = (view.distribution.total - newIndex) - 1;

		eachImagesDistribution(newIndex, ['image'], function(image){

			if(!imageIndex)
				imageIndex = image.index;

			if(isBookmark(p.normalize(imagesData[image.index].path)))
			{
				if(imageBookmark)
				{
					createAndDeleteBookmark(image.index);
				}
				else
				{
					imageBookmark = true;
					imageIndex = image.index;
				}	
			}
		});
	}
	else
	{
		imageIndex = index;
	}

	if(currentIndex <= contentNum && currentIndex > 0 && imageIndex)
	{
		const bookmarks = getBookmarks();
		let path = p.normalize(imagesData[imageIndex].path);

		let progress = 0;
		let chapterProgress = 0;

		if(readingIsEbook)
		{
			let page = _ebook.pages[imageIndex - 1];

			progress = page.progress;
			chapterProgress = page.chapterProgress;
		}

		let newBookmark = {
			path: p.relative(dom.history.mainPath, path.replace(/\?page=[0-9]+$/, '')),
			index: imagesPath[path],
			ebook: readingIsEbook,
			progress: progress,
			chapterProgress: chapterProgress,
		};

	
		let i = isBookmark(path, true);

		if(force !== null)
		{
			if(force && i !== false)
				return;
			else if(!force && i === false)
				return;
		}

		if(i !== false)
		{
			bookmarks.splice(i, 1);
			activeBookmark(false);
		}
		else
		{
			bookmarks.push(newBookmark);
			activeBookmark(true);
		}

		storage.setKey('bookmarks', relative.path(dom.history.mainPath), bookmarks);
	}
}

function deleteBookmark(key)
{
	const bookmarks = getBookmarks();
	bookmarks.splice(key, 1);
	storage.setKey('bookmarks', relative.path(dom.history.mainPath), bookmarks);

	loadBookmarks(true);
}

var fromSkip = false;

function setFromSkip()
{
	fromSkip = true;
}

//Load the bookmarks in the current directory
function loadBookmarks(bookmarksChild = false)
{
	const bookmarks = getBookmarks();
	var bookmarksPath = {}, mainPath = dom.history.mainPath;

	let images = [];

	for(let key in bookmarks)
	{
		if(typeof bookmarks[key].path != 'undefined')
		{
			const bookmark = bookmarks[key];
			const path = p.join(mainPath, bookmark.path);

			let bookmarkDirname = p.dirname(path);

			if(typeof bookmarksPath[bookmarkDirname] === 'undefined') bookmarksPath[bookmarkDirname] = [];

			let sha = sha1(path);
			images.push({path: path, sha: sha});

			let name = p.basename(path);
			let chapterIndex = +app.extract(/^([0-9]+)\_sortonly/, name, 1);

			bookmarksPath[bookmarkDirname].push({
				key: key,
				name: dom.translatePageName(decodeURI(p.basename(path).replace(/\.[^\.]*$/, ''))),
				index: (bookmarkDirname !== readingCurrentPath) ? bookmark.index : imagesPath[path],
				sha: sha,
				mainPath: mainPath,
				path: path,
				chapterIndex: chapterIndex,
				ebook: bookmark.ebook,
				progress: bookmark.progress,
				chapterProgress: bookmark.chapterProgress,
			});
		}
	}

	const _bookmarks = [];

	for(let path in bookmarksPath)
	{
		bookmarksPath[path].sort(function (a, b) {

			if (parseInt(a['index']) > parseInt(b['index'])) return 1;

			if (parseInt(a['index']) < parseInt(b['index'])) return -1;

			return 0;
		});

		_bookmarks.push({
			continueReading: false,
			current: (path === readingCurrentPath) ? true : false,
			path: path,
			name: dom.metadataPathName({path: path, name: p.basename(path)}, true),
			bookmarks: bookmarksPath[path],
		});
	}

	let readingProgress = relative.get('readingProgress');
	readingProgress = readingProgress[dom.history.mainPath];

	if(readingProgress)
	{
		let bookmarkDirname = p.dirname(readingProgress.path);

		let sha = sha1(readingProgress.path);
		images.push({path: readingProgress.path, sha: sha});

		_bookmarks.push({
			continueReading: true,
			current: (bookmarkDirname === readingCurrentPath) ? true : false,
			path: bookmarkDirname,
			name: dom.metadataPathName({path: bookmarkDirname, name: p.basename(bookmarkDirname)}, true),
			bookmarks: [{
				name: dom.translatePageName(decodeURI(p.basename(readingProgress.path).replace(/\.[^\.]*$/, ''))),
				index: readingProgress.index,
				sha: sha,
				mainPath: readingProgress.mainPath,
				path: readingProgress.path,
				ebook: readingProgress.ebook,
				progress: readingProgress.progress,
				chapterIndex: readingProgress.chapterIndex,
				chapterProgress: readingProgress.chapterProgress,
			}],
		});
	}

	let thumbnails = cache.returnThumbnailsImages(images, function(data) {

		dom.addImageToDom(data.sha, data.path);

	}, readingFile);

	for(let i = 0, len = _bookmarks.length; i < len; i++)
	{
		for(let i2 = 0, len2 = _bookmarks[i].bookmarks.length; i2 < len2; i2++)
		{
			let thumbnail = thumbnails[_bookmarks[i].bookmarks[i2].sha] || {};
			_bookmarks[i].bookmarks[i2].thumbnail = (thumbnail.cache) ? thumbnail.path : '';
		}
	}

	_bookmarks.sort(function (a, b) {

		if(a.current || a.continueReading) return -1;

		if(b.current && !a.continueReading) return 1;

		return dom.orderBy(a, b, 'simple', 'path');
	});

	handlebarsContext.bookmarks = _bookmarks;
	handlebarsContext.bookmarksChild = bookmarksChild;
	handlebarsContext.bookmarksSaveImages = (reading.isPdf() || reading.isEbook()) ? false : true;

	dom.query(!bookmarksChild ? '#collections-bookmark .menu-simple' : '#collections-bookmark .menu-simple > div').html(template.load('reading.elements.menus.collections.bookmarks.html'));
}

function autodetectWebtoon()
{
	if(/(?:webtoon|web-toon|웹툰|ウェブトゥーン|条漫|條漫|纵漫|縱漫|縦読み(?:マンガ|漫画))/iu.test(dom.history.path || ''))
		return true;

	for(const item of items)
	{
		if(item.aspectRatio && item.aspectRatio < 0.5)
			return true;
	}

	return false;
}

var currentReadingConfigKey = false;

function getConfig(path = false, mainPath = '', key = false, _copy = false, parents = false)
{
	// TODO: Copy just in case
	let configData = _copy ? app.copy(config) : config;

	if(key === false)
	{
		let readingPagesConfig = storage.getKey('readingPagesConfig', mainPath);

		if(!readingPagesConfig && mainPath && parents)
		{
			let pPath = mainPath;

			while(true)
			{
				const parent = p.dirname(pPath);
				if(parent === pPath) break;

				pPath = parent;

				readingPagesConfig = storage.getKey('readingPagesConfig', pPath);
				if(readingPagesConfig) break;
			}
		}

		if(readingPagesConfig)
		{
			if(readingPagesConfig.configKey)
				key = readingPagesConfig.configKey;
			else
				configData = {...configData, ...readingPagesConfig, key: readingPagesConfig.configKey};
		}
		else if(path)
		{
			key = getLabelConfigKey(path);
			configData.key = key;
		}
	}

	if(key > 0)
	{
		const readingShortcutPagesConfig = storage.getKey('readingShortcutPagesConfig', key);

		if(readingShortcutPagesConfig)
			configData = {...configData, ...readingShortcutPagesConfig};

		configData.key = key;
	}
	else if(key === 0)
	{
		configData.key = 0;
	}

	if(!configData.readingWebtoon && config.readingAutodetectWebtoon && key === 0)
	{
		if(autodetectWebtoon())
		{
			configData.readingWebtoon = true;
			configData.key = false;
		}
	}

	return configData;
}

function loadReadingConfig(key = false, mainPath = false, _return = false)
{
	mainPath = mainPath || dom.history.mainPath;
	currentReadingConfigKey = key;

	const __config = getConfig(false, mainPath, key, true);

	if(_return)
		return __config;

	_config = app.copy(__config);
	handlebarsContext._config = _config;
}

function updateConfigLabels()
{
	let globalElement = template._globalElement();

	let empty = globalElement.querySelector('.reading-labels-empty');
	let list = globalElement.querySelector('.reading-labels-list');

	if(!empty || !list)
		return;

	const labels = _config.labels || [];

	if(labels.length)
	{
		empty.style.display = 'none';
		list.style.display = '';
	}
	else
	{
		empty.style.display = '';
		list.style.display = 'none';
	}

	handlebarsContext.readingLabels = labels;
	list.innerHTML = template.load('reading.content.right.labels.list.html');
}

function getLabelConfigKey(path = false)
{
	path = path || dom.history.path;
	const labels = dom.labels.has(path, true);

	if(labels.length)
	{
		const readingShortcutPagesConfig = storage.get('readingShortcutPagesConfig');

		toBreak:
		for(let index in readingShortcutPagesConfig)
		{
			const shortcutConfig = readingShortcutPagesConfig[index];

			for(let i = 0, len = shortcutConfig.labels.length; i < len; i++)
			{
				const label = shortcutConfig.labels[i];

				if(labels.includes(label))
				{
					return shortcutConfig.key;
				}
			}
		}
	}

	return 0;
}

function purgeGlobalReadingPagesConfig()
{
	const readingPagesConfig = storage.get('readingPagesConfig');

	for(let path in readingPagesConfig)
	{
		const configKey = readingPagesConfig[path].configKey;

		if(configKey === 0)
		{
			const labelConfigKey = getLabelConfigKey();

			if(labelConfigKey === 0)
				storage.deleteKey('readingPagesConfig', path);
		}
	}
}

function loadReadingPages(key = false, edit = false, tab = 'page-layout')
{
	loadReadingConfig(key);

	handlebarsContext.readingPagesTab = tab;

	handlebarsContext.readingGlobalConfigName = config.readingPresetName ? config.readingPresetName : language.reading.pages.readingGlobal;

	handlebarsContext.readingShortcutPagesConfig = storage.get('readingShortcutPagesConfig');

	handlebarsContext.editReadingShortcutPagesConfig = edit;

	filters.processContext();
	readingEbook.processContext();
	ai.processContext();

	let menuSimpleContent = document.querySelector('#reading-pages .menu-simple-content');
	menuSimpleContent.innerHTML = template.load('reading.elements.menus.pages.html');

	updateConfigLabels();

	events.events();

	// Fix error in gamepad menus
	(async function(){

		await app.sleep(5);

		events.events();

	})();
}

function setReadingShortcutPagesConfig(key = 0, desactiveMenu = true)
{
	if(key == 0)
	{
		const labelConfigKey = getLabelConfigKey();

		if(labelConfigKey)
			storage.setKey('readingPagesConfig', dom.history.mainPath, {configKey: 0});
		else
			storage.deleteKey('readingPagesConfig', dom.history.mainPath);
	}
	else
	{
		var readingPagesConfig = storage.getKey('readingPagesConfig', dom.history.mainPath);

		if(!readingPagesConfig) readingPagesConfig = {};
		readingPagesConfig.configKey = key;

		storage.setKey('readingPagesConfig', dom.history.mainPath, readingPagesConfig);
	}

	changePagesView(0);

	if(desactiveMenu)
		events.desactiveMenu('#reading-pages', '.bar-right-buttons .button-ebook-layout, .bar-right-buttons .button-page-layout, .bar-right-buttons .button-filters, .bar-right-buttons .button-ai');
}

function editReadingShortcutPagesConfig(event, key = 0)
{
	event.stopPropagation();

	let selectTab = document.querySelector('#reading-pages .tabs > div > div.active').dataset.name;

	loadReadingPages(key, true, selectTab);

	reading.changePagesView(0);

	loadReadingPages(key, true, selectTab);

	filters.apply();
	doublePage.apply();
}

function editReadingShortcutPagesConfigName(key = 0, save = false)
{
	if(save)
	{
		var name = $('.input-config-name').val();

		if(isEmpty(name.trim()))
		{
			events.snackbar({
				key: 'newReadingShortcutPagesConfig',
				text: language.global.valueCannotBeEmpty,
				duration: 6,
				buttons: [
					{
						text: language.buttons.dismiss,
						function: 'events.closeSnackbar();',
					},
				],
			});
		}
		else
		{
			if(key === 0)
			{
				storage.setKey('config', 'readingPresetName', name);
			}
			else
			{			
				var readingShortcutPagesConfig = storage.getKey('readingShortcutPagesConfig', key);

				if(readingShortcutPagesConfig)
				{			
					readingShortcutPagesConfig['readingPresetName'] = name;

					storage.setKey('readingShortcutPagesConfig', key, readingShortcutPagesConfig);

				}
			}

			let selectTab = document.querySelector('#reading-pages .tabs > div > div.active').dataset.name;

			loadReadingPages(key, true, selectTab);
		}
	}
	else
	{
		if(key === 0)
		{
			handlebarsContext.readingShortcutConfigName = config.readingPresetName ? config.readingPresetName : language.reading.pages.readingGlobal;
		}
		else
		{
			var readingShortcutPagesConfig = storage.getKey('readingShortcutPagesConfig', key);

			handlebarsContext.readingShortcutConfigName = readingShortcutPagesConfig ? readingShortcutPagesConfig.readingPresetName : '';
		}

		events.dialog({
			header: language.dialog.pages.readingPresetEditHeader,
			width: 400,
			height: false,
			content: template.load('dialog.pages.reading.config.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'events.closeDialog(); reading.editReadingShortcutPagesConfigName('+key+', true);',
				}
			],
		});

		events.focus('.input-config-name');
		events.eventInput();
	}
}

function newReadingShortcutPagesConfig(save = false)
{
	if(save)
	{
		var name = $('.input-config-name').val();

		if(isEmpty(name.trim()))
		{
			events.snackbar({
				key: 'newReadingShortcutPagesConfig',
				text: language.global.valueCannotBeEmpty,
				duration: 6,
				buttons: [
					{
						text: language.buttons.dismiss,
						function: 'events.closeSnackbar();',
					},
				],
			});
		}
		else
		{
			var readingShortcutPagesConfig = storage.get('readingShortcutPagesConfig');

			var newKey = 0;

			for(let key in readingShortcutPagesConfig)
			{
				if(key > newKey)
					newKey = key;
			}

			newKey++;

			readingShortcutPagesConfig[newKey] = {
				...storage.readingPagesConfig,
				key: newKey,
				readingPresetName: name,
				labels: [],
			};

			storage.set('readingShortcutPagesConfig', readingShortcutPagesConfig);

			reading.setReadingShortcutPagesConfig(newKey, false);

			events.closeDialog();
		}
	}
	else
	{
		handlebarsContext.readingShortcutConfigName = '';

		events.dialog({
			header: language.dialog.pages.readingPresetNewHeader,
			width: 400,
			height: false,
			content: template.load('dialog.pages.reading.config.html'),
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.save,
					function: 'reading.newReadingShortcutPagesConfig(true);',
				}
			],
		});

		events.focus('.input-config-name');
		events.eventInput();
	}
}

function removeReadingShortcutPagesConfig(key, confirm = false)
{
	if(confirm)
	{
		// Remove from shortcut config
		var readingShortcutPagesConfig = storage.get('readingShortcutPagesConfig');

		delete readingShortcutPagesConfig[key];

		storage.set('readingShortcutPagesConfig', readingShortcutPagesConfig);

		// Remove from comic config
		var readingPagesConfig = storage.get('readingPagesConfig');

		for(let path in readingPagesConfig)
		{
			if(readingPagesConfig[path].configKey && readingPagesConfig[path].configKey === key)
				delete readingPagesConfig[path];
		}

		storage.set('readingShortcutPagesConfig', readingShortcutPagesConfig);
		purgeGlobalReadingPagesConfig();

		// Reload
		let selectTab = document.querySelector('#reading-pages .tabs > div > div.active').dataset.name;
		reading.loadReadingPages(false, false, selectTab);
		reading.changePagesView(0);
	}
	else
	{
		handlebarsContext.readingShortcutConfigName = '';

		events.dialog({
			header: language.dialog.pages.readingPresetRemoveHeader,
			width: 400,
			height: false,
			content: language.dialog.pages.readingPresetRemove,
			buttons: [
				{
					text: language.buttons.cancel,
					function: 'events.closeDialog();',
				},
				{
					text: language.buttons.remove,
					function: 'events.closeDialog(); reading.removeReadingShortcutPagesConfig('+key+', true);',
				}
			],
		});
	}
}

// Load supported tracking sites and favorite tracking sites
function loadTrackigSites()
{
	handlebarsContext.trackingProblem = $('.bar-right-buttons .button-tracking-sites').hasClass('tracking-problem') ? true : false;
	handlebarsContext.trackingSites = trackingSites.list(true);
	handlebarsContext.favoriteTrackingSites = trackingSites.listFavorite(true);

	$('#tracking-sites .menu-simple-content').html(template.load('reading.elements.menus.tracking.sites.html'));
}

function trackingSiteToFavorite(site = '')
{
	var siteData = trackingSites.site(site);

	if(siteData)
	{
		if(siteData.config.favorite)
			siteData.config.favorite = false;
		else
			siteData.config.favorite = true;

		var configSites = storage.getKey('config', 'trackingSites');

		configSites[site] = siteData.config;

		storage.setKey('config', 'trackingSites', configSites);

		loadTrackigSites()
	}
}

//Returns an image depending on the type (Image, folder, blank)
function eachImagesDistribution(index, contains, callback, first = false, notFound = false, onlyFirstMeet = false)
{
	var img = false;
	if(contains && contains.indexOf('image') !== -1)
		img = true;

	var folder = false;
	if(contains && contains.indexOf('folder') !== -1)
		folder = true;

	var blank = false;
	if(contains && contains.indexOf('blank') !== -1)
		blank = true;

	const distribution = view.distribution.distribution;

	if(distribution[index])
	{
		each:
		for(const item of distribution[index])
		{
			if(!contains || (img && !item.folder && !item.blank) || (folder && item.folder) || (blank && item.blank))	
			{
				callback(item);

				if(onlyFirstMeet)
					break each;
			}

			if(first)
				break each;
		}
	}
	else if(notFound)
	{
		notFound();
	}
}

function getImage(index = 0, fallback = true)
{
	if(imagesData[index])
		return imagesData[index];

	if(!fallback)
		return false;

	return imagesData[Object.keys(imagesData)[0]];
}

function getImageByPosition(position = 0, subindex = 0)
{
	let image = false;
	let _images = [];
	let _subindex = 0;

	for(let key in imagesData)
	{
		if(position === false || position == imagesData[key].position)
		{
			image = imagesData[key];
			_images.push(image);

			if(_subindex === subindex)
				break;

			_subindex++;
		}
	}

	if(subindex === false)
		return _images.length ? _images : ([image] || [imagesData[Object.keys(images)[0]]]);

	return image || imagesData[Object.keys(imagesData)[0]];
}

function getImageByName(name = '')
{
	for(let key in imagesData)
	{
		if(p.basename(imagesData[key].path) === name)
			return imagesData[key];
	}

	return false;
}

var generateEbookPagesDelayedST = false, generateEbookPagesCancel = false;

function generateEbookPagesDelayed()
{
	if(!readingIsEbook) return;

	clearTimeout(generateEbookPagesDelayedST);
	generateEbookPagesCancel = true;

	ebook.createRenders(_ebook.chaptersPages ? _ebook.chaptersPages.length : 1);

	generateEbookPagesDelayedST = setTimeout(function(){

		generateEbookPagesCancel = false;
		generateEbookPages(false, true);

	}, 300);
}

function clampMargin(viewSize, value, type = 'horizontal')
{
	if(config.readingUsePercentageMargin)
	{
		if(value > 50)
			value = 2;

		if(type === 'horizontal')
			value = Math.round(viewSize.width * value / 100);
		else
			value = Math.round(viewSize.height * value / 100);
	}
	else
	{
		value = Math.round(value);

		if(type === 'horizontal')
		{
			const maxHorizontal = Math.round(viewSize.width * config.readingMaxPercentageMargin / 100);
			value = Math.min(value, maxHorizontal);
		}
		else
		{
			const maxVertical = Math.round(viewSize.height * config.readingMaxPercentageMargin / 100);
			value = Math.min(value, maxVertical);
		}
	}

	value = Math.max(value, 0);
	return value;
}

function readingMargin(data = false)
{
	if(readingIsEbook && _config.readingEbook.integrated)
	{
		return {
			margin: 0,
			top: 0,
			bottom: 0,
			left: 0,
			right: 0,
			doublePageGap: 0,
		};
	}
	else
	{
		const viewSize = view.viewSize();

		const marginConfig = _config.readingMargin;

		const margin = data && data.margin !== undefined ? data.margin : marginConfig.margin;
		const top = data && data.top !== undefined ? data.top : marginConfig.top;
		const bottom = data && data.bottom !== undefined ? data.bottom : marginConfig.bottom;
		const left = data && data.left !== undefined ? data.left : marginConfig.left;
		const right = data && data.right !== undefined ? data.right : marginConfig.right;
		const doublePageGap = data && data.doublePageGap !== undefined ? data.doublePageGap : (_config.readingDoublePageGapActive ? _config.readingDoublePageGap : left);

		return {
			margin: clampMargin(viewSize, margin, 'horizontal'),
			top: clampMargin(viewSize, _config.readingWebtoon ? 0 : top, 'vertical'),
			bottom: clampMargin(viewSize, _config.readingWebtoon ? 0 : bottom, 'vertical'),
			left: clampMargin(viewSize, left, 'horizontal'),
			right: clampMargin(viewSize, right, 'horizontal'),
			doublePageGap: clampMargin(viewSize, doublePageGap, 'horizontal'),
		};
	}
}

function readingHorizontalsMargin(data = false)
{
	if(readingIsEbook && _config.readingEbook.integrated)
	{
		return {
			margin: 0,
			top: 0,
			bottom: 0,
			left: 0,
			right: 0,
			doublePageGap: 0,
		};
	}
	else
	{
		const viewSize = view.viewSize();

		const marginConfig = _config.readingHorizontalsMargin;

		const margin = data && data.horizontalsMargin !== undefined ? data.horizontalsMargin : marginConfig.margin;
		const top = data && data.horizontalsTop !== undefined ? data.horizontalsTop : marginConfig.top;
		const bottom = data && data.horizontalsBottom !== undefined ? data.horizontalsBottom : marginConfig.bottom;
		const left = data && data.horizontalsLeft !== undefined ? data.horizontalsLeft : marginConfig.left;
		const right = data && data.horizontalsRight !== undefined ? data.horizontalsRight : marginConfig.right;
		const doublePageGap = data && data.horizontalsDoublePageGap !== undefined ? data.horizontalsDoublePageGap : (_config.readingDoublePageGapActive ? _config.readingDoublePageGap : left);

		return {
			margin: clampMargin(viewSize, margin, 'horizontal'),
			top: clampMargin(viewSize, _config.readingWebtoon ? 0 : top, 'vertical'),
			bottom: clampMargin(viewSize, _config.readingWebtoon ? 0 : bottom, 'vertical'),
			left: clampMargin(viewSize, left, 'horizontal'),
			right: clampMargin(viewSize, right, 'horizontal'),
			doublePageGap: clampMargin(viewSize, doublePageGap, 'horizontal'),
		};
	}
}

function clampSize(viewSize, value, type = 'width')
{
	if(config.readingUsePercentageSize)
	{
		if(value > 100)
			value = 100;
		else if(value <= 10)
			value = 0;

		if(type === 'width')
			value = Math.round(viewSize.width * value / 100);
		else
			value = Math.round(viewSize.height * value / 100);
	}
	else
	{
		if(value <= 300)
			value = 0;
	}

	value = Math.max(value, 0);
	return value;
}

function readingSize(data = false)
{
	if(readingIsEbook || !_config.readingLimitImageSize)
	{
		return {
			width: Infinity,
			height: Infinity,
		};
	}
	else
	{
		const viewSize = view.viewSize();

		const sizeConfig = _config.readingSize;

		const width = data && data.width !== undefined ? data.width : sizeConfig.width;
		const height = data && data.height !== undefined ? data.height : sizeConfig.height;

		return {
			width: clampSize(viewSize, width, 'width'),
			height: clampSize(viewSize, height, 'height'),
		};
	}
}

function readingHorizontalsSize(data = false)
{
	if(readingIsEbook || !_config.readingLimitImageSize)
	{
		return {
			width: Infinity,
			height: Infinity,
		};
	}
	else
	{
		const viewSize = view.viewSize();

		const sizeConfig = _config.readingHorizontalsSize;

		const width = data && data.horizontalsWidth !== undefined ? data.horizontalsWidth : sizeConfig.width;
		const height = data && data.horizontalsHeight !== undefined ? data.horizontalsHeight : sizeConfig.height;

		return {
			width: clampSize(viewSize, width, 'width'),
			height: clampSize(viewSize, height, 'height'),
		};
	}
}

function readingImageClip()
{
	if(readingIsEbook)
	{
		return {
			top: 0,
			bottom: 0,
			left: 0,
			right: 0
		};
	}
	else
	{
		return _config.readingImageClip;
	}
}

var onLoadCallback = false, onLoadPromise = false, isLoaded = false;

async function isLoad()
{
	let readingHeaderLoading = template._barHeader().querySelector('.reading-header-loading');
	if(readingHeaderLoading) readingHeaderLoading.classList.remove('reading-header-loading');

	if(onLoadCallback) onLoadCallback();
	onLoadCallback = false;

	if(onLoadPromise)
		onLoadPromise.resolve();

	onLoadPromise = false;
	isLoaded = true;
}

function onLoad(callback)
{
	onLoadCallback = callback;
}

var _ebook = false;

async function getEbookConfig(configReadingEbook = false)
{
	configReadingEbook = configReadingEbook || _config.readingEbook;

	let rect = template._contentRight().getBoundingClientRect();

	if(rect.width == 0 || rect.height == 0)
	{
		for(let i = 0; i < 100; i++)
		{
			await app.sleep(20);

			rect = template._contentRight().getBoundingClientRect();

			if(rect.width != 0 && rect.height != 0)
				break;
		}
	}

	let renderZone = {
		width: ((rect.width - (readingMargin().left * (doublePage.active() ? 3 : 2))) / (doublePage.active() ? 2 : 1)) - (readingViewIs('scroll') ? 12 : 0),
		height: (rect.height - (readingMargin().top * 2)),
	};

	let width = 0;
	let height = 0;

	let integratedMode = configReadingEbook.integrated;
	let ratio = configReadingEbook.ratio;

	if(!integratedMode && ratio > 0.4)
	{
		if(renderZone.height / renderZone.width > ratio)
		{
			width = renderZone.width;
			height = renderZone.width * ratio;
		}
		else
		{
			width = renderZone.height / ratio;
			height = renderZone.height;
		}
	}
	else
	{
		width = renderZone.width;
		height = renderZone.height;
	}

	let maxWidth = configReadingEbook.maxWidth;
	let minMargin = configReadingEbook.minMargin;
	let verticalMargin = (readingViewIs('scroll') && !doublePage.active()) ? 0 : configReadingEbook.verticalMargin;

	let horizontalMargin = Math.round((width - maxWidth) / 2);

	if(horizontalMargin < minMargin)
		horizontalMargin = minMargin;

	return {
		width: width,
		height: height,
		colors: readingEbook.getThemeColors(configReadingEbook.colorsTheme),
		fontFamily: configReadingEbook.fontFamily,
		fontSize: configReadingEbook.fontSize,
		fontWeight: configReadingEbook.fontWeight,
		italic: configReadingEbook.italic,
		forceLeftToRight: configReadingEbook.forceLeftToRight,
		textAlign: configReadingEbook.textAlign,
		margin: {
			top: verticalMargin,
			right: horizontalMargin,
			bottom: verticalMargin,
			left: horizontalMargin,
		},
		letterSpacing: configReadingEbook.letterSpacing,
		wordSpacing: configReadingEbook.wordSpacing,
		pSpacing: configReadingEbook.pSpacing,
		pLineHeight: configReadingEbook.pLineHeight,
		lineHeight: configReadingEbook.lineHeight,
	};
}

async function updateEbook(save)
{
	if(save)
		generateEbookPagesDelayed();
}

async function fastUpdateEbookPages(readingEbook = false, resize = false)
{
	if(!readingIsEbook) return;

	let ebookConfig = await getEbookConfig(readingEbook);

	for(let index in imagesData)
	{
		if(imagesData[index].fixedLayout)
			continue;

		imagesData[index].width = ebookConfig.width;
		imagesData[index].height = ebookConfig.height;
		imagesData[index].aspectRatio = ebookConfig.width / ebookConfig.height;
	}

	if(resize)
	{
		view.distribution.calculate();
		view.disposeImages();
		view.calculateView();
		view.stayInLine.recalculate();
	}

	if(_ebook)
	{
		_ebook.updateConfig(ebookConfig);
		render.setEbookConfigChanged(ebookConfig);

		let iframes = template._contentRight().querySelectorAll('oc-img iframe');

		for(let i = 0, len = iframes.length; i < len; i++)
		{
			let iframe = iframes[i];
			await _ebook.applyConfigToHtml(iframe.contentDocument, JSON.parse(iframe.dataset.chapter));
		}
	}
}

var hasGenerateEbookPages = false;

async function generateEbookPages(end = false, reset = false, fast = false, imagePath = false, first = false)
{
	// Avoid running multiple times at the same time
	if(hasGenerateEbookPages)
	{
		hasGenerateEbookPages = 1;

		return;
	}
	else if(!nextOpenChapterProgress && view.distribution?.distribution?.length && !imagePath)
	{
		const _doublePage = view.distribution.distribution[0].length > 1 ? true : false;

		let index = currentIndex;

		if(_doublePage && !doublePage.active())
			index = Math.ceil(index / 2);

		let imageIndex = view.distribution.distribution[index - 1][0].index;
		let page = _ebook.pages[imageIndex - 1];

		let chapterIndex = page.chapterIndex;
		let chapterProgress = page.chapterProgress;

		setNextOpenChapterProgress(chapterIndex, chapterProgress);
	}

	hasGenerateEbookPages = true;

	let ebookConfig = await getEbookConfig();
	let ebookPages = await readingFileC.ebookPages(ebookConfig);

	if(hasGenerateEbookPages === 1) // Priorize last generateEbookPages request
	{
		hasGenerateEbookPages = false;
		generateEbookPages(end, reset, fast);
	}
	else if(!generateEbookPagesCancel && onReading)
	{
		items = [], imagesData = {}, imagesDataClip = {}, imagesPath = {}, imagesNum = 0, contentNum = 0, pageRangeHistory = [];

		let comics = [];

		for(let i = 0, len = ebookPages.pages.length; i < len; i++)
		{
			let page = ebookPages.pages[i];
			let index = i + 1;
			let path = page.path+'?page='+i;

			imagesPath[path] = index;

			const chapter = page.chapter;

			const width = chapter.fixedLayout ? chapter.width : ebookConfig.width;
			const height = chapter.fixedLayout ? chapter.height : ebookConfig.height;

			imagesData[index] = Object.assign(page, {path, index, width, height, aspectRatio: (width / height), name: page.name, fixedLayout: chapter.fixedLayout, pdf: false, ebook: true, folder: false});
			items.push(imagesData[index]);

			comics.push({
				index: i + 1,
				sha: sha1(path),
				name: ''.replace(/\.[^\.]*$/, ''),
				image: '',
				path: path,
				mainPath: '', // mainPath,
				size: false,
				pdf: false,
				ebook: true,
				folder: false,
			});
		}

		_ebook = await readingFileC.ebook();

		if(reset)
			await render.reset();
		else
			await render.setFile(readingFileC, false, 'ebook');

		render.setImagesData(imagesData);
		filters.setImagesPath(imagesPath, readingCurrentPath);

		setCurrentComics(comics);

		imagesNum = contentNum = ebookPages.pages.length;

		view.start(first);
		view.distribution.htmlItems();
		view.disposeImages();
		view.calculateView(first);

		handlebarsContext.ebookLandmarks = ebookPages.landmarks;
		handlebarsContext.ebookToc = ebookPages.toc;
		handlebarsContext.ebookPages = imagesNum;

		template.loadContentLeft('reading.content.left.ebook.html', true);
		template._contentLeft().firstElementChild.style.height = 'calc(100% - 66px)';
		events.eventRange();
		sidebar.setScrollTop(0, false, false);

		// await render.render(currentIndex);

		if(imagePath)
		{
			let imageName = p.basename(imagePath);
			let chapterIndex = +app.extract(/^([0-9]+)\_sortonly/, imageName, 1);

			currentIndex = _ebook.chaptersPagesInfo[chapterIndex].startPage + 1;
		}

		currentIndex = imagesData[currentIndex].position + 1;

		let newIndex = currentIndex;

		if(readingManga())
			newIndex = (view.distribution.total - newIndex) + 1;

		if(nextOpenChapterProgress)
			goToChapterProgress(nextOpenChapterProgress.chapterIndex, nextOpenChapterProgress.chapterProgress, false);
		else
			goToIndex(newIndex, false, end, end);

		if(readingViewIs('scroll'))
			view.stayInLine.getPreviusContentSize();

		setTimeout(function(){onScroll.call(template._contentRight().firstElementChild)}, 500);

		reading.isLoad();
	}

	hasGenerateEbookPages = false;
}

function currentImagePosition()
{
	let index = currentIndex - 1;

	if(readingManga())
		index = (view.distribution.total - index) - 1;

	return index;
}

function currentImagePage()
{
	return view.distribution.distribution?.[currentImagePosition()]?.[0]?.index || 0;
}

function currentImageIndex()
{
	return currentImagePage() - 1;
}

function flattenToc(items)
{
	if(!Array.isArray(items))
		return [];

	return items.flatMap(({subitems, ...item}) => [
		item,
		...flattenToc(subitems)
	]);
}

async function currentToc(index = false)
{
	index = index || currentImagePage();
	let closest = {page: -1};

	if(!readingIsEbook && !readingIsPdf) return closest;

	let toc = readingIsEbook ? _ebook?.toc : (readingFileC ? await readingFileC.readPdfToc() : false);
	if(!toc || !toc.length) return closest;

	toc = flattenToc(toc);
	
	for(let i = 0, len = toc.length; i < len; i++)
	{
		if(toc[i].page <= index && toc[i].page > closest.page)
			closest = toc[i];
	}

	return closest;
}

function applyMoveZoomWithMouse(pageX = false, pageY = false)
{
	pageX = pageX || currentMousePosition.pageX;
	pageY = pageY || currentMousePosition.pageY;

	const withLimits = notCrossZoomLimits(0, 0);

	const widthM = contentRightRect.width / 2;
	const heightM = contentRightRect.height / 2;

	// Calculate multipler (1.5) from withLimits.height and withLimits.width
	const x = -(pageX - zoomMoveData.x) * (withLimits.maxX / widthM * 1.5);
	const y = -(pageY - zoomMoveData.y) * (withLimits.maxY / heightM * 1.5);

	dragZoom(x, y);

	scalePrevData.tranX = zoomMoveData.tranX;
	scalePrevData.tranY = zoomMoveData.tranY;
}

// Events functions
var contentRightRect = false, touchevents = {active: false, start: false, distance: 0, scale: 0, maxTouches: 0, numTouches: 0, touches: [], touchesXY: [], type: 'move'}, pointermoveEvent = false;
var ebookHasSelection = false;

function showHiddenBars(event, onclick = false)
{
	const pageX = app.pageX(event);
	const pageY = app.pageY(event);

	const delay = onclick ? 0 : config.readingShowBarsDelay * 1000;

	let showedSome = false;

	if(hiddenContentLeft || hiddenBarHeader) // Show content left and header bar when they are hidden
	{
		const areas = {
			left: isFullScreen ? 3 : themeVars.sideBarWidth,
			top: isFullScreen ? 3 : themeVars.headerBarHeight + themeVars.tabsBarHeight,
			scrollBar: {
				left: themeVars.sideBarWidth - 12,
				left2: themeVars.sideBarWidth,
				right: window.innerWidth - 12,
			},
		};

		const canShow = !hideContentRunningST && (!config.readingShowBarsOnClick || onclick);
		const inTopArea = pageY < areas.top && pageX < areas.scrollBar.right && (!(pageX >= areas.scrollBar.left && pageX <= areas.scrollBar.left2) || hiddenContentLeft);

		if(inTopArea)
		{
			if(hiddenBarHeader && !shownBarHeader && !shownContentLeft && canShow)
			{
				hideContentST = setTimeout(function(){

					dom.queryAll('.bar-header, .tabs-bar').addClass('show');
					reading.setShownBarHeader(true);
					hideWindowButtons(false, true);

					const tabsBar = document.querySelector('.tabs-bar');
					tabsBar.style.webkitAppRegion = 'none';

					setTimeout(function() {

						// Force reflow
						tabsBar.style.webkitAppRegion = '';

					}, 200);

				}, delay);

				hideContentRunningST = true;

				showedSome = true;
			}
		}
		else if(pageX < areas.left)
		{
			if(hiddenContentLeft && !shownContentLeft && !shownBarHeader && canShow)
			{
				hideContentST = setTimeout(function(){

					dom.query('.content-left').addClass('show');
					reading.setShownContentLeft(true, true);

				}, delay);

				hideContentRunningST = true;

				showedSome = true;
			}
		}
		else
		{
			clearTimeout(hideContentST);
			hideContentRunningST = false;
		}

		if(shownBarHeader && pageY > themeVars.headerBarHeight + themeVars.tabsBarHeight + 48 && !document.querySelector('.menu-simple.a, .title-bar-menu.show'))
		{
			clearTimeout(hideContentST);

			dom.queryAll('.bar-header, .tabs-bar').removeClass('show');
			reading.setShownBarHeader(false);
			hideWindowButtons(true, true);

			hideContentRunningST = false;
		}

		if(shownContentLeft && pageX > view.leftSize().width + 48)
		{
			clearTimeout(hideContentST);

			dom.query('.content-left').removeClass('show');
			reading.setShownContentLeft(false);

			hideContentRunningST = false;
		}
	}

	return showedSome;
}

function pointermove(event)
{
	pointermoveEvent = event;

	let pageX = app.pageX(event);
	let pageY = app.pageY(event);

	currentMousePosition = {
		pageX: pageX,
		pageY: pageY,
	};

	if(haveZoom) // Drag Image zoom
	{
		if(contentRightRect === false)
		{
			contentRightRect = {...getViewportRect(), width: view.rightSize.width};
		}

		if(config.readingMoveZoomWithMouse && (!readingViewIs('scroll') || config.readingScrollWithMouse) && event instanceof PointerEvent)
		{
			if(pageX > contentRightRect.left && pageY > contentRightRect.top)
			{
				event.preventDefault();
				applyMoveZoomWithMouse(pageX, pageY);
			}
		}
		else if(zoomMoveData.active && !(event instanceof TouchEvent))
		{
			if(typeof event.buttons === 'number' && (event.buttons & 1) === 0)
			{
				dragZoomEnd();
				dom.query('body').removeClass('dragging');
				return;
			}

			event.preventDefault();

			let x = pageX - zoomMoveData.x;
			let y = pageY - zoomMoveData.y;

			dragZoom(x, y);

			panels.removeAllMasks(true);
		}
	}

	if(touchevents.active && event instanceof TouchEvent)
	{
		let touches = event.touches;

		// Simulate touch with 2 fingers
		//if(event.ctrlKey)
		//	touches = [event.touches[0], touchevents.touches[1] || touchevents.touches[0]];

		let numTouches = touches.length;

		if(numTouches > touchevents.maxTouches)
			touchevents.maxTouches = numTouches;

		if(!touchevents.start)
		{
			let touchesXY = app.touchesXY(event);
			let maxDiff = Math.max(...app.touchesDiff(touchevents.touchesXY, touchesXY));

			if(maxDiff > 10)
			{
				const rect = getViewportRect();

				touchevents.start = true;
				touchevents.type = numTouches > 1 || haveZoom || readingViewIs('scroll') ? 'zoom' : 'move';
				touchevents.touches = touches;
				touchevents.numTouches = numTouches;
				touchevents.contentRect = rect;
				touchevents.distance = numTouches > 1 ? app.distance(touches[0].pageX, touches[0].pageY, touches[1].pageX, touches[1].pageY) : 0;

				touchevents.speed = [{
					time: performance.now(),
					pageX: app.pageX(event),
				}];

				if(readingViewIs('compact'))
					pageTransitions.touchstart(event, touchevents);
			}
		}

		if(touchevents.start)
		{
			let contentRight = template._contentRight();

			if(touchevents.type == 'move')
			{
				let pageX = app.pageX(event);

				let left = (touchevents.contentRect.width * (currentIndex - 1));
				left = left - (pageX - app.pageX(touchevents));

				if(left < 0)
					left = 0;
				else if(left > (contentNum - 1) * touchevents.contentRect.width)
					left = (contentNum - 1) * touchevents.contentRect.width;

				if(readingViewIs('compact'))
				{
					if(left != 0 && left != (contentNum - 1) * touchevents.contentRect.width)
						pageTransitions.touchmove(event, touchevents);
				}
				else
				{
					dom.this(contentRight).find('.reading-body > div, .reading-lens > div > div', true).css({
						transition: '0s',
						transform: 'translate('+(-left)+'px, 0)',
					});
				}

				if(touchevents.speed.length > 2)
					touchevents.speed.shift();

				touchevents.speed.push({
					time: performance.now(),
					pageX: pageX,
				});
			}
			else if(touchevents.type == 'zoom')
			{
				if(numTouches > 1 && touchevents.numTouches > 1)
				{
					let distance = app.distance(touches[0].pageX, touches[0].pageY, touches[1].pageX, touches[1].pageY);

					let scale = distance / touchevents.distance * currentScale;
					touchevents.scale = scale;

					let pageX = ((touches[0].pageX - touches[1].pageX) / 2) + touches[1].pageX;
					let pageY = ((touches[0].pageY - touches[1].pageY) / 2) + touches[1].pageY;

					currentPageXY.x = pageX;
					currentPageXY.y = pageY;

					//x = pageX - ((touchevents.touches[0].pageX - touchevents.touches[1].pageX) + touchevents.touches[0].pageX);
					//y = pageY - ((touchevents.touches[0].pageY - touchevents.touches[1].pageY) + touchevents.touches[0].pageY);

					//dragZoom(x, y);
					applyScale(false, scale);
				}
				else if(touchevents.numTouches == 1 && haveZoom)
				{
					let x = app.pageX(event) - app.pageX(touchevents);
					let y = app.pageY(event) - app.pageY(touchevents);

					dragZoom(x, y);
				}
			}
		}

		contentRightRect = false;
	}

	if(readingDragScroll) // Drag to scroll
	{
		event.preventDefault();

		if(!readingDragScroll.start)
		{
			if(Math.abs(pageY - readingDragScroll.pageY) > 16 && !ebookHasSelection)
			{
				readingDragScroll.pageY = pageY;
				readingDragScroll.start = true;
				dom.query('body').addClass('dragging');

				panels.removeAllMasks(true);
			}
		}
		else
		{
			if(readingDragScroll.speed.length > 2)
				readingDragScroll.speed.shift();

			readingDragScroll.speed.push({
				time: performance.now(),
				pageY: pageY,
			});

			readingDragScroll.content.scrollTop(readingDragScroll.scrollTop - (pageY - readingDragScroll.pageY));
		}
	}

	showHiddenBars(event, false);
	hideMouseInFullscreen(event);
}

var hideMouseInFullscreenStatus = {
	st: false,
	hidden: false,
	event: false,
	position: false,
};

function hideMouseInFullscreen(event = false, hide = false)
{
	const status = hideMouseInFullscreenStatus;
	const hasEvent = !!event;
	event = event || status.event;
	status.event = event;

	if(hide)
	{
		const contentRight = template._contentRight();
		const validCoords = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY);
		const element = validCoords ? document.elementFromPoint(event.clientX, event.clientY) : false;

		if((!validCoords && !event?.target) || contentRight.contains(element || event.target))
		{
			if(!status.hidden)
			{
				const app = document.querySelector('.app');
				app.classList.add('hide-mouse');
			}

			status.hidden = true;
		}

		status.st = false;
	}
	else
	{
		if(hasEvent && Number.isFinite(event.clientX) && Number.isFinite(event.clientY))
		{
			const position = status.position;

			if(status.hidden && !position)
			{
				status.position = {x: event.clientX, y: event.clientY};
				return;
			}

			if(status.hidden && Math.hypot(event.clientX - position.x, event.clientY - position.y) < 10)
				return;

			status.position = {x: event.clientX, y: event.clientY};
		}

		if(status.hidden)
		{
			const app = document.querySelector('.app');
			app.classList.remove('hide-mouse');
		}

		clearTimeout(status.st);

		if(/*!isFullScreen || */!onReading)
			return;

		status.st = setTimeout(function() {

			hideMouseInFullscreen(event, true);

		}, isFullScreen ? 2000 : 2000);

		status.hidden = false;
	}
}

function showHideHeader()
{
	const show = document.querySelector('.tabs-bar-hover'); // document.querySelector('.menu-simple.a, .title-bar-menu.show, .tabs-bar-hover');
	dom.queryAll('.bar-header, .tabs-bar').class(show, 'show');
	hideWindowButtons(!show);
}

function hideContentLeftAndHeader()
{
	if(hiddenContentLeft || hiddenBarHeader) // Show content left and header bar when they are hidden
	{
		clearTimeout(hideContentST);
		hideContentRunningST = false;

		if(shownBarHeader && !document.querySelector('.menu-simple.a, .title-bar-menu.show'))
		{
			dom.queryAll('.bar-header, .tabs-bar').removeClass('show');
			reading.setShownBarHeader(false);
			hideWindowButtons(true);
		}

		if(shownContentLeft)
		{
			dom.query('.content-left').removeClass('show');
			reading.setShownContentLeft(false);
		}
	}
}

function pointerleave()
{
	if(!onReading || !isLoaded)
		return;

	return; // This have some errors

	hideContentLeftAndHeader();
}

function cursorleave()
{
	if(!onReading || !isLoaded)
		return;

	hideContentLeftAndHeader();
}

electron.ipcRenderer.on('cursorleave', cursorleave);

function mousedown(event)
{
	if(haveZoom)
	{
		if(((!config.readingMoveZoomWithMouse || !(event instanceof MouseEvent)) || (readingViewIs('scroll') && !config.readingScrollWithMouse)) && event.button == 0)
		{
			if(!(event instanceof TouchEvent))
				event.preventDefault();

			zoomMoveData = {
				x: app.pageX(event),
				y: app.pageY(event),
				active: true,
			};

			dom.query('body').addClass('dragging');
		}
	}

	if(event instanceof TouchEvent)
	{
		if(!event.target.closest('.reading-lens'))
		{
			if(!touchevents.active)
			{
				touchevents.active = true;
				touchevents.start = false;
				touchevents.touches = event.touches;
				touchevents.touchesXY = app.touchesXY(event);
				touchevents.maxTouches = event.touches.length;
			}
			else
			{
				let len = event.touches.length;

				if(len > touchevents.maxTouches)
				{
					let touches = [];

					for(let i = 0, _len = touchevents.touches.length; i < _len; i++)
					{
						touches.push(touchevents.touches[i]);
					}

					for(let i = touchevents.touches.length; i < len; i++)
					{
						touches.push(event.touches[i]);
					}

					touchevents.touchesXY = app.touchesXY({touches: touches});
					touchevents.touches = touches;
					touchevents.maxTouches = len;
				}
			}
		}
	}
}

function mouseenter()
{
	isMouseenter.document = true;
}

function _mouseleave()
{
	isMouseenter.document = false;
}

let initialized = false;

function init()
{
	if(initialized)
		return;

	initialized = true;

	app.event(window, 'resize', resized);
}

var touchTimeout, mouseleave = {lens: false, body: false, window: false}, isMouseenter = {document: true}, touchStart = false, magnifyingGlassOffset = false, readingCurrentPath = false, zoomMoveData = {}, magnifyingGlassScroll = {scrollTop: false, time: 0}, readingDragScroll = false, gamepadScroll = false, readingIsPdf = false, readingIsEbook = false, readingFile = false, readingFileC = false, gamepadAxesNow = 0, scrollInStart = false, scrollInEnd = false, trackingCurrent = false;

let renderedFirstPage = false;

//It starts with the reading of a comic, events, argar images, counting images ...
async function read(path, index = 1, end = false, isPdf = false, isEbook = false, imagePath = false)
{
	init();

	resetZoomState();

	let contentRightIndex = template.contentRightIndex();

	items = [], imagesData = {}, imagesDataClip = {}, imagesPath = {}, imagesNum = 0, contentNum = 0, imagesNumLoad = 0, currentIndex = index, scrollInStart = false, scrollInEnd = false, prevChangeHeaderButtons = {}, trackingCurrent = false, pageRangeHistory = [], showComicSkip = false, ebookHasSelection = false;

	isLoaded = false;
	magnifyingGlassPosition.mode = false;

	loadReadingConfig(currentReadingConfigKey);

	if(!fromSkip)
		progress.activeSave(false);

	fromSkip = false;

	readingCurrentPath = path;

	filters.setImagesPath(false);

	$(window).off('keydown touchstart touchend mouseup mousemove touchmove mouseleave click');
	template.contentRight().off('mousewheel');
	$('.reading-body, .reading-lens').off('mousemove');
	$('.reading-lens').off('mousemove');
	$('.reading-body').off('mouseleave mouseenter mousedown touchstart touchmove');
	$('.content-right > div > div').off('scroll');

	events.eventHover();

	onReading = _onReading = true;

	let resolve = false;
	let promise = new Promise(function(_resolve){
		resolve = _resolve;
	});
	onLoadPromise = {promise: promise, resolve: resolve};

	const contentRight = template._contentRight();
	// contentRight.classList.add(`reading-page-view-${_config.readingView}`);
	const readingLens = contentRight.querySelector('.reading-lens');

	app.event(contentRight, 'mousewheel', function(event) {

		if(onReading && isLoaded)
		{
			if(readingViewIs('scroll') && !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey && reading.scrollNextOrPrevComic(event.wheelDelta / 120 > 0, true))
			{
				event.preventDefault();
			}
		}

	});

	app.event(readingLens, 'mousewheel', function(event) {

		if(onReading && isLoaded && (!haveZoom || !event.ctrlKey) && readingViewIs('scroll'))
		{
			event.preventDefault();

			var content = template.contentRight().children();

			if(Date.now() - magnifyingGlassScroll.time < 300)
				var scrollTop = magnifyingGlassScroll.scrollTop;
			else
				var scrollTop = content.scrollTop();

			if(event.wheelDelta / 120 > 0)
				scrollTop -= 120;
			else
				scrollTop += 120;

			magnifyingGlassScroll = {
				scrollTop: scrollTop,
				time: Date.now(),
			};

			content.stop(true).animate({scrollTop: scrollTop+'px'}, 200);
		}

	});

	template.contentRight('.reading-body, .reading-lens').on('pointerdown', function(e) {

		if(onReading && isLoaded && (!haveZoom || readingGlobalZoom()) && !config.readingScrollWithMouse && readingViewIs('scroll'))
		{
			if(e.originalEvent.pointerType != 'touch' && e.originalEvent.button >= 0 && e.originalEvent.button <= 1)
			{
				// e.preventDefault();

				var content = template.contentRight().children();

				var pageY = e.originalEvent.touches ? e.originalEvent.touches[0].pageY : (e.pageY ? e.pageY : e.clientY);

				if(readingDragScroll.endPromise)
					readingDragScroll.endResolve();

				let endResolve = false;
				const endPromise = new Promise(resolve => endResolve = resolve);

				readingDragScroll = {
					start: false,
					pageY: pageY,
					content: content,
					scrollTop: content.scrollTop(),
					speed: [{
						time: performance.now(),
						pageY: pageY,
					}],
					endPromise,
					endResolve,
					endHandled: false,
				};

				content.stop(true);
			}
		}

	});

	let afterZoomingIn = false;

	gamepad.setAxesEvent('reading', function(axes, status, now) {

		if(onReading && isLoaded && !document.querySelector('.menu-simple.a'))
		{
			if(status == 'start')
				gamepadAxesNow = 0;

			if(haveZoom)
			{
				if(!zoomingIn)
				{
					if(status == 'start' || afterZoomingIn)
					{
						zoomMoveData = {
							x: 0,
							y: 0,
							active: true,
						};

						afterZoomingIn = false;
					}

					if(status == 'start' || status == 'move')
					{
						let x = 0;
						let y = 0;

						if(axes[0] || axes[1])
						{
							x = axes[0];
							y = axes[1];
						}
						else if(!config.readingMagnifyingGlass)
						{
							x = axes[2];
							y = axes[3];
						}

						let speed = gamepadAxesNow ? now - gamepadAxesNow : 16;

						x = zoomMoveData.x = zoomMoveData.x + -(x * speed);
						y = zoomMoveData.y = zoomMoveData.y + -(y * speed);

						const diff = dragZoom(x, y);

						zoomMoveData.x -= diff.x;
						zoomMoveData.y -= diff.y;
					}
					else // status == 'end'
					{
						dragZoomEnd();
					}
				}
				else
				{
					afterZoomingIn = true;
				}
			}

			if(config.readingMagnifyingGlass)
			{
				if(axes[2] || axes[3])
				{
					let speed = gamepadAxesNow ? now - gamepadAxesNow : 16;

					if(magnifyingGlassPosition.x === false)
					{
						const rect = getViewportRect();

						magnifyingGlassPosition.x = (rect.width / 2) + rect.left;
						magnifyingGlassPosition.y = (rect.height / 2) + rect.top;
					}

					let x = magnifyingGlassPosition.x + (axes[2] * speed / 2);
					let y = magnifyingGlassPosition.y + (axes[3] * speed / 2);

					reading.magnifyingGlassControl(1, {pageX: x, pageY: y, originalEvent: {touches: false}});
				}
			}
			
			if(readingViewIs('scroll'))
			{
				if(status == 'start')
				{
					let content = template.contentRight().children();

					gamepadScroll = {
						y: 0,
						content: content,
						scrollTop: content.scrollTop(),
						prevNow: 0,
					};

					content.stop(true);
				}

				let y = 0;

				if(axes[1])
					y = axes[1];
				else if(!config.readingMagnifyingGlass)
					y = axes[3];

				if(status == 'start' || status == 'move')
				{
					let speed = (gamepadAxesNow ? now - gamepadAxesNow : 16) * (haveZoom ? 1 : 2);

					y = gamepadScroll.y = gamepadScroll.y + (y * speed);

					gamepadScroll.content.scrollTop(gamepadScroll.scrollTop + y);

					reading.scrollNextOrPrevComic(y < 0 ? true : false, true);
				}
				else // status == 'end'
				{
					gamepadScroll = false;
				}
			}

			gamepadAxesNow = now;
		}
		
	});

	gamepad.setAxesStepsEvent('reading', [0, 1], function(key, axes) {

		if(onReading && isLoaded && !document.querySelector('.menu-simple.a'))
		{
			if(!haveZoom && !readingViewIs('scroll'))
			{
				if(key == 0 && (axes[0] < 0 || (axes[2] < 0 && !config.readingMagnifyingGlass)))
					goPrevious();
				else if(key == 1 && (axes[0] > 0|| (axes[2] > 0 && !config.readingMagnifyingGlass)))
					goNext();
			}
		}
		
	});

	/*gamepad.setButtonEvent('reading', [4, 5, 6, 7, 12, 13, 14, 15], function(key, button) {

		if(onReading)
		{
			if(key == 4 || key == 6 || key ==  14)
			{
				goPrevious();
			}
			else if(key == 12)
			{
				if(!readingViewIs('scroll'))
					goStart();
				else
					goPrevious();
			}
			else if(key == 5 || key == 7 || key ==  15)
			{
				goNext();
			}
			else if(key == 13)
			{
				if(!readingViewIs('scroll'))
					goEnd();
				else
					goNext();
			}
		}
		
	});*/

	app.event(document, 'mouseenter', mouseenter);
	app.event(document, 'mouseleave', _mouseleave);

	$(window).on('touchstart', function(e) {

		if(onReading && isLoaded && config.readingMagnifyingGlass)
		{
			touchStart = e;

			magnifyingGlassOffset = template.contentRight('.reading-lens').offset();

			clearTimeout(touchTimeout);
			readingTouchEvent = true;
			touchTimeout = setTimeout('readingTouchEvent = false;', 500);
		}

	});

	template.contentRight(/*window*/'.reading-body, .reading-lens').on('mousemove', function(e) {

		var x = e.originalEvent.touches ? e.originalEvent.touches[0].pageX : (e.pageX ? e.pageX : e.clientX);
		var y = e.originalEvent.touches ? e.originalEvent.touches[0].pageY : (e.pageY ? e.pageY : e.clientY);

		currentPageXY = {
			x: x,
			y: y,
		};

		if(onReading && isLoaded && config.readingMagnifyingGlass && !readingTouchEvent)
		{
			var readingBody = template.contentRight('.reading-body');

			var rbHeight = readingBody.height();
			var rbWidth = readingBody.width();
			var offset = readingBody.offset();
			var rbOffsetTop = offset.top;
			var rbOffsetLeft = offset.left;

			if(x > rbOffsetLeft && y > rbOffsetTop && x < (rbWidth + rbOffsetLeft) && y < (rbHeight + rbOffsetTop))
			{
				magnifyingGlassControl(1, e);
			}
			else
			{
				magnifyingGlassControl(0, e);
			}
		}

	});

	template.contentRight('.reading-body').on('mouseleave', function(event) {

		if(onReading && isLoaded && config.readingMagnifyingGlass && !readingTouchEvent)
		{
			mouseleave.body = true;

			if(mouseleave.lens) magnifyingGlassControl(0, event);
		}

	});

	template.contentRight('.reading-body').on('mouseenter', function(event) {

		if(onReading && isLoaded && config.readingMagnifyingGlass && !readingTouchEvent)
		{
			mouseleave.body = false;
		}

	});

	$(window).on('mouseleave', function(event) {

		if(onReading && isLoaded && config.readingMagnifyingGlass && !readingTouchEvent)
		{
			mouseleave.lens = true;

			var x = event.originalEvent.touches ? event.originalEvent.touches[0].pageX : (event.pageX ? event.pageX : event.clientX);
			var y = event.originalEvent.touches ? event.originalEvent.touches[0].pageY : (event.pageY ? event.pageY : event.clientY);

			var rbHeight = template.contentRight('.reading-body').height();
			var rbWidth = template.contentRight('.reading-body').width();
			var rbOffsetTop = template.contentRight('.reading-body').offset().top;
			var rbOffsetLeft = template.contentRight('.reading-body').offset().left;

			if(!(x > rbOffsetLeft && y > rbOffsetTop && x < (rbWidth + rbOffsetLeft) && y < (rbHeight + rbOffsetTop)))
			{
				magnifyingGlassControl(0, event);
			}
		}

	});

	app.event(readingLens, 'mouseenter', function() {

		if(onReading && isLoaded && config.readingMagnifyingGlass && !readingTouchEvent)
		{
			mouseleave.lens = false;
		}

	})

	app.event(readingLens, 'touchmove', function(event) {

		let pageX = event.touches[0].pageX;
		let pageY = event.touches[0].pageY;

		let x = touchStart.originalEvent.touches[0].pageX;
		let y = touchStart.originalEvent.touches[0].pageY;

		currentPageXY = {
			x: pageX,
			y: pageY,
		};

		if(onReading && isLoaded && config.readingMagnifyingGlass && !haveZoom)
		{
			let readingLens = template.contentRight('.reading-lens');

			let xLess = x - (magnifyingGlassOffset.left + (readingLens.width() / 2));
			let yLess = y - (magnifyingGlassOffset.top + (readingLens.height() / 2));

			pageX = pageX - xLess;
			pageY = pageY - yLess;

			magnifyingGlassControl(1, {pageX: pageX, pageY: pageY, originalEvent: {touches: false}});
		}

	});

	app.event('.reading-body, .reading-lens', 'mousedown touchstart', mousedown);
	app.event(window, 'pointermove touchmove', pointermove);
	app.event(document, 'pointerleave', pointerleave);

	$(window).on('mouseup pointerup pointercancel blur touchend', function(e) {

		if(e.originalEvent instanceof TouchEvent)
		{
			if(e.originalEvent.touches.length == 0)
			{
				if(touchevents.active)
				{
					if(touchevents.start)
					{
						if(touchevents.type == 'move')
						{
							let first = touchevents.speed[0];
							let last = touchevents.speed[touchevents.speed.length-1];

							let dragSpeed = (first.pageX - last.pageX) / ((performance.now() - first.time) / 1000);

							if(Math.abs(dragSpeed) > 120)
							{
								if(dragSpeed > 0)
									reading.goNext();
								else
									reading.goPrev();
							}
							else
							{
								let diff = app.pageX(touchevents) - last.pageX;

								if(Math.abs(diff) > touchevents.contentRect.width / 2)
								{
									if(diff > 0)
										reading.goNext();
									else
										reading.goPrev();
								}
								else
								{
									goToIndex(currentIndex, true);
								}
							}
						}
						else if(touchevents.type == 'zoom')
						{
							if(touchevents.numTouches > 1)
							{
								if(touchevents.scale)
									currentScale = touchevents.scale;
							}
							else if(haveZoom)
							{
								dragZoomEnd(true);
							}
						}
					}
					else if(touchevents.maxTouches > 1)
					{
						let pageX = ((touchevents.touches[0].pageX - touchevents.touches[1].pageX) / 2) + touchevents.touches[1].pageX;
						let pageY = ((touchevents.touches[0].pageY - touchevents.touches[1].pageY) / 2) + touchevents.touches[1].pageY;

						currentPageXY.x = pageX;
						currentPageXY.y = pageY;

						reading.resetZoom(true, true, false);
					}
				}

				touchevents.start = false;
				touchevents.active = false;
				touchevents.scale = 0;
			}
		}

		if(haveZoom && zoomMoveData.active)
			dragZoomEnd();
		
		if(readingDragScroll && !readingDragScroll.endHandled)
		{
			if(readingDragScroll.start)
			{
				readingDragScroll.endHandled = true;

				var first = readingDragScroll.speed[0];
				var last = readingDragScroll.speed[readingDragScroll.speed.length-1];

				var dragSpeed = (first.pageY - last.pageY) / ((performance.now() - first.time) / 1000);

				if(Math.abs(dragSpeed) > 120)
				{
					var duration = Math.abs(dragSpeed) / 1000;

					if(duration > 2)
						duration = 2;
					else if(duration < 0.4)
						duration = 0.4;

					var moreScroll = Math.round((dragSpeed * duration) * 0.366);

					readingDragScroll.content.stop(true).animate({scrollTop: (readingDragScroll.content.scrollTop() + moreScroll)+'px'}, duration * 1000, $.bez([0.22, 0.6, 0.3, 1]));
				}
			}

			setTimeout(function(){reading.setReadingDragScroll(false)}, 10);
		}

		let dragging = document.querySelector('body.dragging');

		if(dragging)
			dragging.classList.remove('dragging');

	});

	$(window).on('click', function(e) {

		if(onReading && isLoaded && config.readingMagnifyingGlass && readingTouchEvent)
		{
			var x = e.originalEvent.touches ? e.originalEvent.touches[0].pageX : (e.pageX ? e.pageX : e.clientX);
			var y = e.originalEvent.touches ? e.originalEvent.touches[0].pageY : (e.pageY ? e.pageY : e.clientY);

			var rbHeight = template.contentRight('.reading-body').height();
			var rbWidth = template.contentRight('.reading-body').width();
			var rbOffsetTop = template.contentRight('.reading-body').offset().top;
			var rbOffsetLeft = template.contentRight('.reading-body').offset().left;

			if(x > rbOffsetLeft && y > rbOffsetTop && x < (rbWidth + rbOffsetLeft) && y < (rbHeight + rbOffsetTop))
			{
				if(!magnifyingGlassView)
				{
					magnifyingGlassControl(1, e);
				}
				else
				{
					magnifyingGlassControl(0, e);
				}
			}
			else
			{
				magnifyingGlassControl(0, e);
			}
		}

	})

	$(window).on('mousewheel touchstart', function(e) {

		if(!zoomingIn)
			disableOnScroll(false);

	});

	template.contentRight().children('div').on('scroll', onScroll);

	const _images = handlebarsContext.comics;
	const len = _images.length;
	contentNum = len;

	imagesNum = 0;

	for(let i = 0; i < len; i++)
	{
		if(!_images[i].folder)
			imagesNum++;
	}

	readingIsPdf = isPdf;
	readingIsEbook = isEbook;

	if(readingFile) readingFile.destroy();
	if(readingFileC) readingFileC.destroy();

	readingFile = fileManager.file();
	readingFileC = false;

	const {promise: renderedFirstPagePromise, resolve: renderedFirstPageResolve} = Promise.withResolvers();
	renderedFirstPage = renderedFirstPagePromise;

	render.setOnRender((doublePage.active() && imagesNum > 1 ? 2 : 1), function() {

		renderedFirstPageResolve();

		const contentRight = template._contentRight();

		dom.this(contentRight).find('.loading').remove();
		dom.this(contentRight).find('.reading-body').css({opacity: 1});

		if(!isPdf && !isEbook)
		{
			setTimeout(function(){
				view.getAllSizes(template.contentRightIndex());
			}, 20);	
		}

	});

	if(isPdf)
	{
		readingFileC = fileManager.fileCompressed(path);
		await render.setFile(readingFileC, (config.readingMagnifyingGlass ? config.readingMagnifyingGlassZoom : false), 'pdf');

		// Avoid continue if another comic has been opened
		if(contentRightIndex != template.contentRightIndex())
			return;

		for(let i = 0; i < len; i++)
		{
			let image = _images[i];
			let index = +image.index;
			let width = +image.size.width;
			let height = +image.size.height;
			let path = image.path;

			imagesPath[path] = index;

			const rotated = (width > height) ? _config.readingRotateHorizontals : _config.readingRotate;

			if(rotated == 1 || rotated == 2)
				imagesData[index] = Object.assign(image, {width: height, height: width, aspectRatio: (height / width), rotated: rotated, name: image.name});
			else
				imagesData[index] = Object.assign(image, {width: width, height: height, aspectRatio: (width / height), rotated: rotated, name: image.name});

			items.push(imagesData[index]);
		}

		sidebar.sizes(imagesData, currentComics);

		render.setImagesData(imagesData);
		filters.setImagesPath(imagesPath, readingCurrentPath);

		if(config.readingAutodetectWebtoon)
			loadReadingConfig(currentReadingConfigKey);

		view.start();
		view.distribution.htmlItems();
		view.disposeImages();
		view.calculateView(true);

		currentIndex = imagesData[currentIndex].position + 1;
		let newIndex = currentIndex;

		if(readingManga())
			newIndex = (view.distribution.total - newIndex) + 1;

		goToIndex(newIndex, false, end, end);

		if(readingViewIs('scroll'))
			view.stayInLine.getPreviusContentSize();

		setTimeout(function(){onScroll.call(template._contentRight().firstElementChild)}, 500);

		reading.isLoad();
	}
	else if(isEbook)
	{
		readingFileC = fileManager.fileCompressed(path);
		await generateEbookPages(end, false, false, imagePath, true);
	}
	else
	{
		render.setFile(false, (config.readingMagnifyingGlass ? config.readingMagnifyingGlassZoom : false), 'images');

		const sizes = await view.getRequiredSizes(currentIndex, _images);

		// Avoid continue if another comic has been opened
		if(contentRightIndex != template.contentRightIndex())
			return;

		for(let i = 0; i < len; i++)
		{
			const image = _images[i];
			const size = sizes[i] || {width: 1, height: 1};

			if(!image.folder)
			{
				const rotated = (size.width > size.height) ? _config.readingRotateHorizontals : _config.readingRotate;

				if(rotated == 1 || rotated == 2)
					imagesData[image.index] = Object.assign(image, {width: size.height, height: size.width, aspectRatio: (size.height / size.width), rotated: rotated});
				else
					imagesData[image.index] = Object.assign(image, {width: size.width, height: size.height, aspectRatio: (size.width / size.height), rotated: rotated});

				imagesPath[image.path] = image.index;
				items.push(imagesData[image.index]);
			}
			else
			{
				const _image = Object.assign(image, {width: 1, height: 1, aspectRatio: 1, rotated: false});
				items.push(_image);
			}
		}

		sidebar.sizes(imagesData, currentComics);

		render.setImagesData(imagesData);
		filters.setImagesPath(imagesPath, readingCurrentPath);

		if(config.readingAutodetectWebtoon)
			loadReadingConfig(currentReadingConfigKey);

		view.start();
		view.distribution.htmlItems();
		view.disposeImages();
		view.calculateView(true);

		currentIndex = imagesData[currentIndex] ? (imagesData[currentIndex].position + 1) : currentIndex;
		let newIndex = currentIndex;

		if(readingManga())
			newIndex = (view.distribution.total - newIndex) + 1;

		goToIndex(newIndex, false, end, end);

		if(readingViewIs('scroll'))
			view.stayInLine.getPreviusContentSize();

		setTimeout(function(){onScroll.call(template._contentRight().firstElementChild)}, 500);

		reading.isLoad();
	}

	template.contentRight().children('div').css({scrollbarGutter: readingViewIs('scroll') ? '' : 'initial'});

	tracking.autoPrompt();
	tracking.getImagesChapter();
	
	if(!config.readingTrackingAtTheEnd)
	{
		trackingCurrent = true;
		tracking.track();
	}

	startScrollWithMouse();
	hideMouseInFullscreen();

	filters.apply();
	doublePage.apply();
	progress.setInterval();

	startWithPrevZoom();

	tabs.update(true); // Ensure activeTab are up-to-date
}

module.exports = {
	read: read,
	reload: reload,
	reloadAnimated: reloadAnimated,
	reloadIndex: reloadIndex,
	imagesNum: function(){return imagesNum},
	indexNum: function(){return view.distribution.total},
	contentNum: function(){return contentNum},
	imagesNumLoad: imagesNumLoad,
	get items(){return items},
	imagesData: function(){return imagesData},
	imagesDataClip: function(){return imagesDataClip},
	imageClip: readingImageClip,
	scalePrevData: function(){return scalePrevData},
	goToPage: goToPage,
	goToImage: goToImage,
	goToImageCL: goToImageCL,
	goToFolder: goToFolder,
	goToEbookId: goToEbookId,
	goToIndex: function(v1, v2, v3, v4){readingDirection = true; calculateRealReadingDirection(v1); goToIndex(v1, v2, v3, v4)},
	goScrollPercent: goScrollPercent,
	goToChapterProgress: goToChapterProgress,
	openFolder: openFolder,
	setNextOpenChapterProgress: setNextOpenChapterProgress,
	goStart: goStart,
	goPrevious: goPrevious,
	goPrev: goPrevious,
	goPrevComic: goPrevComic,
	goNext: goNext,
	goEnd: goEnd,
	goNextComic: goNextComic,
	showPreviousComic: showPreviousComic,
	showNextComic: showNextComic,
	pageRange: pageRange,
	goBackPageRangeHistory: goBackPageRangeHistory,
	goPageDialog: goPageDialog,
	abortClick: abortClick,
	leftClick: leftClick,
	rightClick: rightClick,
	zoomIn: zoomIn,
	zoomOut: zoomOut,
	zoomUp: zoomUp,
	zoomDown: zoomDown,
	zoomLeft: zoomLeft,
	zoomRight: zoomRight,
	resetZoom: resetZoom,
	resetZoomOrOriginalSize: resetZoomOrOriginalSize,
	resetZoomOrPrevZoom: resetZoomOrPrevZoom,
	resetZoomOrButtonConfig: resetZoomOrButtonConfig,
	dragZoom: dragZoom,
	fixBlurOnZoom: fixBlurOnZoom,
	applyScale: applyScale,
	goToZoom: goToZoom,
	applyZoom: applyZoom,
	activeMagnifyingGlass: activeMagnifyingGlass,
	changeMagnifyingGlass: changeMagnifyingGlass,
	changePagesView: changePagesView,
	change: change,
	magnifyingGlassControl: magnifyingGlassControl,
	setCurrentComics: setCurrentComics,
	currentComics: function(){return currentComics},
	readingView: readingView,
	readingViewIs: readingViewIs,
	viewIs: readingViewIs,
	readingDirection: function(){return readingDirection},
	realReadingDirection: function(){return realReadingDirection},
	disableOnScroll: disableOnScroll,
	activeOnScroll: function(){return activeOnScroll},
	setFromSkip: setFromSkip,
	createAndDeleteBookmark: createAndDeleteBookmark,
	currentPageIsBookmark: currentPageIsBookmark,
	deleteBookmark: deleteBookmark,
	showHiddenBars: showHiddenBars,
	hideMouseInFullscreen: hideMouseInFullscreen,
	currentIndex: function(){return currentIndex},
	currentImagePosition: currentImagePosition,
	currentImagePage: currentImagePage,
	currentImageIndex: currentImageIndex,
	currentPageVisibility: function(){return currentPageVisibility},
	currentToc: currentToc,
	totalPages: function(){return imagesNum},
	currentPage: function(){return currentPage},
	currentPageIndex: function(){return currentPage - 1},
	getImage: getImage,
	getImageByPosition: getImageByPosition,
	getImageByName: getImageByName,
	loadBookmarks: loadBookmarks,
	loadTrackigSites: loadTrackigSites,
	loadReadingPages: loadReadingPages,
	trackingSiteToFavorite: trackingSiteToFavorite,
	setReadingShortcutPagesConfig: setReadingShortcutPagesConfig,
	editReadingShortcutPagesConfig: editReadingShortcutPagesConfig,
	editReadingShortcutPagesConfigName: editReadingShortcutPagesConfigName,
	newReadingShortcutPagesConfig: newReadingShortcutPagesConfig,
	removeReadingShortcutPagesConfig: removeReadingShortcutPagesConfig,
	currentReadingConfigKey: function(){return currentReadingConfigKey},
	loadReadingConfig: loadReadingConfig,
	purgeGlobalReadingPagesConfig: purgeGlobalReadingPagesConfig,
	updateConfigLabels: updateConfigLabels,
	onReading: function(){return onReading},
	imagesDistribution: function(){return view.distribution.distribution},
	haveZoom: function(){return haveZoom},
	getTabState: getTabState,
	setTabState: setTabState,
	setTabStateFirst: setTabStateFirst,
	isIncognito: isIncognito,
	updateIncognitoIndicator: updateIncognitoIndicator,
	imagesPosition: function(){return view.imagesPosition},
	imagesFullPosition: function(){return view.imagesFullPosition},
	readingCurrentPath: function () {return readingCurrentPath},
	setReadingDragScroll: setReadingDragScroll,
	get readingDragScroll(){return readingDragScroll},
	scrollNextOrPrevComic: scrollNextOrPrevComic,
	getHideContent: getHideContent,
	hideContent: hideContent,
	hideContentLeft: hideContentLeft,
	hideBarHeader: hideBarHeader,
	hideTabsBar: hideTabsBar,
	showPageNumber: showPageNumber,
	showClock: showClock,
	updateClock: updateClock,
	setIncognito: setIncognito,
	setShownContentLeft: function(value){shownContentLeft = value},
	setShownBarHeader: function(value){shownBarHeader = value},
	loadReadingMoreOptions: loadReadingMoreOptions,
	get currentScale(){return currentScale},
	set currentScale(value){currentScale = value},
	rightSize: function(){return view.rightSize},
	zoomingIn: function(){return zoomingIn},
	updateReadingPagesConfig: updateReadingPagesConfig,
	readingFile: function(){return readingFile},
	fastUpdateEbookPages: fastUpdateEbookPages,
	generateEbookPagesDelayed: generateEbookPagesDelayed,
	set ebookHasSelection(value){ebookHasSelection = value},
	get ebookHasSelection(){return ebookHasSelection},
	getConfig: getConfig,
	isEbook: function(){return readingIsEbook},
	isPdf: function(){return readingIsPdf},
	rotateImage: rotateImage,
	setIsLoaded: function(value){isLoaded=value},
	isLoaded: function(value){return isLoaded},
	renderedFirstPage(){return renderedFirstPage},
	manga: readingManga,
	margin: readingMargin,
	globalZoom: readingGlobalZoom,
	globalZoomSlide: readingGlobalZoomSlide,
	horizontalsMargin: readingHorizontalsMargin,
	size: readingSize,
	horizontalsSize: readingHorizontalsSize,
	isLoad: isLoad,
	onLoad: onLoad,
	ebook: readingEbook,
	get _ebook() {return _ebook},
	filters: filters,
	music: music,
	contextMenu: contextMenu,
	pageTransitions: pageTransitions,
	panels: panels,
	render: render,
	sidebar: sidebar,
	discord: discord,
	progress: progress,
	doublePage: doublePage,
	view: view,
	ai: ai,
};
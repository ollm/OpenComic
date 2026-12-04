import view, {viewSize} from '../view.mjs';
import {Item} from './distribution.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const app: any;
declare const _config: any;
declare const reading: any;
declare const template: any;
/* eslint-enable @typescript-eslint/no-explicit-any */

interface Margin {
	margin: number;
	left: number;
	right: number;
	top: number;
	bottom: number;
	horizontalsLeft: number;
	horizontalsRight: number;
	doublePageGap: number;
};

interface SizeLimit {
	width: number;
	height: number;
	horizontalsWidth: number;
};

interface Clip {
	top: number;
	bottom: number;
	left: number;
	right: number;
	vertical: number;
	horizontal: number;
	invert: {
		top: number;
		bottom: number;
		left: number;
		right: number;
		vertical: number;
		horizontal: number;
	};
}

interface CalcSizes {
	width: number;
	height: number;
	aspectRatio: number;
	horizontal: number;
	vertical: number;
	doublePageGap: number;
	sizeLimit: {
		width: number;
		height: number;
	};
	horizontals: {
		width: number;
		height: number;
		aspectRatio: number;
		horizontal: number;
		vertical: number;
		doublePageGap: number;
		sizeLimit: {
			width: number;
			height: number;
		};
	};
}

interface Sizes {
	estimated: boolean;
	width: number;
	height: number;
	left: number;
	top: number;
	originalSize: boolean;
	offset: {
		top: number;
		left: number;
	};
	size: {
		width: number;
		height: number;
		rotated: number;
	};
	img: {
		width: number;
		height: number;
	};
	clipMargin: {
		top: number;
		left: number;
	};
}

interface Join {
	width: number;
	margin: number;
	sum: number;
	length: number;
}

// Calculates the size and position of the images
function calcAspectRatio(first: Item, second?: Item)
{
	if(first.folder)
		first.calcAspectRatio = 1;
	else if(second && first.blank)
		first.calcAspectRatio = second.folder || second.blank ? (first.aspectRatio || 1) : (second?.clip?.aspectRatio || first.aspectRatio || 1);
	else
		first.calcAspectRatio = first.clip?.aspectRatio || first.aspectRatio || 1;
}

function calcSizes(item: Item, cSizes: CalcSizes, clip: Clip, join: Join, isScroll: boolean, prevSize: Sizes | null): Sizes
{
	const dpr = window.devicePixelRatio;
	const type = item.groupType;
	const index = item.key2 as number;

	const itemAspectRatio = item.calcAspectRatio ?? item.aspectRatio;

	const isDouble = type === 'double';
	const isHorizontalMargin = !isDouble && _config.readingHorizontalsMarginActive && itemAspectRatio > 1;
	const isHorizontalSize = !isDouble && _config.readingHorizontalsSizeActive && itemAspectRatio > 1;
	const forceSinglePage = _config.readingForceSinglePage && !_config.readingWebtoon;

	const cSize = isHorizontalMargin ? cSizes.horizontals : cSizes;
	const sizeLimit = isHorizontalSize ? cSizes.horizontals.sizeLimit : cSizes.sizeLimit;

	const aspectRatio = cSize.aspectRatio;
	const marginHorizontal = cSize.horizontal;

	const fitHeight = (((isDouble && join.sum < cSize.width) || (!isDouble && aspectRatio > itemAspectRatio)) && !(isScroll && (_config.readingViewAdjustToWidth || _config.readingWebtoon)));

	const calcWidth = () => {

		if(fitHeight)
			return cSize.height * itemAspectRatio;

		if(isDouble)
		{
			const width = cSize.height * itemAspectRatio;
			const restAspectRatio = (join.width - width) / cSize.height;

			return (itemAspectRatio / (itemAspectRatio + restAspectRatio)) * (cSize.width - cSize.doublePageGap);
		}

		return cSize.width;

	};

	const calcHeight = () => {

		return width / itemAspectRatio;

	};

	const calcLeft = () => {

		if(fitHeight)
		{
			if(isDouble)
			{
				if(index === 0)
					return cSize.horizontal + (cSize.width / 2 - join.sum / 2);
				else
					return cSize.doublePageGap;
			}

			return cSize.horizontal + (cSize.width / 2 - width / 2);
		}

		if(isDouble && index !== 0)
			return cSize.doublePageGap;

		return marginHorizontal;

	};

	const calcTop = () => {

		if(fitHeight)
			return cSize.vertical;

		return cSize.vertical + (cSize.height / 2 - height / 2);

	};

	let width = calcWidth();
	let height = calcHeight();
	let left = calcLeft() + (prevSize?.offset.left || 0);
	let top = calcTop();

	if(isScroll && !forceSinglePage)
		top = cSize.vertical;

	const img = {
		height: height / clip.invert.vertical,
		width: width / clip.invert.horizontal,
	};

	let originalSize = false;
	let size = {width: 0, height: 0, rotated: 0};

	const offset = {
		top: 0,
		left: 0,
	};

	if(item.image)
	{
		size = reading.ai.size(item);

		let maxWidth = sizeLimit.width;
		let maxHeight = sizeLimit.height;

		const limitImageSize = _config.readingNotEnlargeMoreThanOriginalSize || maxWidth > 0 || maxHeight > 0;

		if(limitImageSize)
		{
			if(maxWidth > 0 || maxHeight > 0)
			{
				const aspectRatio = size.width / size.height;
				const limitAspectRatio = maxWidth / maxHeight;

				if((aspectRatio > limitAspectRatio || maxHeight === 0) && maxWidth !== 0)
					maxHeight = maxWidth / aspectRatio;
				else
					maxWidth = maxHeight * aspectRatio;
			}

			const finalSize = {
				width: maxWidth > 0 ? Math.min((_config.readingNotEnlargeMoreThanOriginalSize ? size.width : Infinity), maxWidth) : size.width,
				height: maxHeight > 0 ? Math.min((_config.readingNotEnlargeMoreThanOriginalSize ? size.height : Infinity), maxHeight) : size.height,
			};

			if(size && (img.width * dpr > finalSize.width || img.height * dpr > finalSize.height))
			{
				offset.left = ((img.width - finalSize.width / dpr) * clip.invert.horizontal) / 2;
				offset.top = ((img.height - finalSize.height / dpr) * clip.invert.vertical) / 2;

				if(!isDouble || index === 0) left += offset.left;
				if(!isScroll) top += offset.top;

				img.width = finalSize.width / dpr;
				img.height = finalSize.height / dpr;

				width = (finalSize.width * clip.invert.horizontal) / dpr;
				height = (finalSize.height * clip.invert.vertical) / dpr;

				originalSize = finalSize.width === size.width && finalSize.height === size.height;
			}
		}
	}

	return {
		estimated: item.estimated,
		width,
		height,
		left,
		top,
		originalSize,
		offset,
		size,
		img,
		clipMargin: {
			top: img.height * clip.top,
			left: img.width * clip.left,
		},
	};
}

function applySizes(item: Item, cSizes: CalcSizes, sizes: Sizes, last: boolean, isScroll: boolean)
{
	const round = app.roundDPR;

	const size = sizes.size;
	const imgSize = sizes.img;

	const height = round(sizes.height);
	const width = round(sizes.width);
	const top = round(sizes.top);
	const left = round(sizes.left);

	const marginBottom = round((isScroll && last) ? cSizes.vertical : 0);

	const rotated90 = size?.rotated == 1 || size?.rotated == 2;

	const imgMarginTop = -round(sizes.clipMargin.top);
	const imgMarginLeft = -round(sizes.clipMargin.left);
	const imgHeight = round(rotated90 ? imgSize.width : imgSize.height);
	const imgWidth = round(rotated90 ? imgSize.height : imgSize.width);

	const transform = size?.rotated ? reading.rotateImage(size.rotated) : '';

	const originalSize = sizes.originalSize;

	const apply = (image: HTMLDivElement) => {

		const style = `height: ${height}px; width: ${width}px; margin: ${top}px 0px ${marginBottom}px ${left}px;`;

		image.setAttribute('style', style);

		const dataset = image.dataset;

		const heightValue = String(imgSize.height);
		const widthValue = String(imgSize.width);
		const leftValue = String(left);
		const topValue = String(top);

		const changed = dataset.height !== heightValue
			|| dataset.width !== widthValue
			|| dataset.left !== leftValue
			|| dataset.top !== topValue;

		dataset.estimated = sizes.estimated ? '1' : '0';
		dataset.height = heightValue;
		dataset.width = widthValue;
		dataset.left = leftValue;
		dataset.top = topValue;

		const img = image.firstElementChild as HTMLImageElement;
		const imgStyle = `margin-top: ${imgMarginTop}px; margin-left: ${imgMarginLeft}px; height: ${imgHeight}px; width: ${imgWidth}px;${transform ? ` transform: ${transform};` : ''}`;

		if(img && (changed || img.getAttribute('style') !== imgStyle || img.classList.contains('originalSize') !== originalSize))
		{
			img.setAttribute('style', imgStyle);
			img.classList.toggle('originalSize', originalSize);
		}

	};

	item.rendered = {
		height,
		width,
		top,
		bottom: marginBottom,
		left,
		right: 0,
	};

	if(item.element?.firstElementChild) apply(item.element.firstElementChild as HTMLDivElement);
	if(item.elementLens?.firstElementChild) apply(item.elementLens.firstElementChild as HTMLDivElement);

}

export default function disposeImages(margin: Margin | false = false, size: SizeLimit | false = false)
{
	const _margin = reading.margin(margin) as Margin;
	const _size = reading.size(size) as SizeLimit;

	const marginHorizontal = _margin.left;
	const marginVertical = _margin.top;
	const marginHorizontalsHorizontal = reading.horizontalsMargin(margin).left;

	const contentRight = template._contentRight() as HTMLDivElement;

	const isScroll = reading.viewIs('scroll') as boolean;
	const {width: contentWidth, height: contentHeight} = viewSize(isScroll);

	const width = contentWidth - (marginHorizontal * 2);
	const widthHorizontal = contentWidth - (marginHorizontalsHorizontal * 2);
	const height = contentHeight - (marginVertical * 2);

	const cSizes: CalcSizes = {
		width,
		height,
		aspectRatio: width / height,
		horizontal: marginHorizontal,
		vertical: marginVertical,
		doublePageGap: _margin.doublePageGap,
		horizontals: {
			width: widthHorizontal,
			height: height,
			aspectRatio: widthHorizontal / height,
			horizontal: marginHorizontalsHorizontal,
			vertical: marginVertical,
			doublePageGap: _margin.doublePageGap,
			sizeLimit: {
				width: reading.horizontalsSize(size).width,
				height: _size.height,
			},
		},
		sizeLimit: {
			width: _size.width,
			height: _size.height,
		},
	};

	const distribution = view.distribution!.currentDistribution;
	const imageClip = reading.imageClip();

	const clip: Partial<Clip> = {
		top: imageClip.top / 100,
		bottom: imageClip.bottom / 100,
		left: imageClip.left / 100,
		right: imageClip.right / 100,
		vertical: (imageClip.top + imageClip.bottom) / 100,
		horizontal: (imageClip.left + imageClip.right) / 100,
	};

	clip.invert = {
		top: 1 - clip.top!,
		bottom: 1 - clip.bottom!,
		left: 1 - clip.left!,
		right: 1 - clip.right!,
		vertical: 1 - clip.vertical!,
		horizontal: 1 - clip.horizontal!,
	};

	for(let i = 0, len = distribution.length; i < len; i++)
	{
		const group = distribution[i];
		const last = i === len - 1;

		const joinLen = group.length;
		const joinWidth = group.reduce((total, item) => total + (cSizes.height * item.aspectRatio), 0);
		const joinMargin = (joinLen - 1) * cSizes.doublePageGap;

		const join: Join = {
			width: joinWidth,
			margin: joinMargin,
			sum: joinWidth + joinMargin,
			length: joinLen,
		};

		let prevSize: Sizes | null = null;
		const sizes: Sizes[] = new Array(joinLen);
		let maxHeight = 0;

		for(let i = joinLen - 1; i >= 0; i--)
		{
			const item = group[i];
			const referenceItem = i === 0 ? group[1] : group[0];

			calcAspectRatio(item, referenceItem);

			const size = calcSizes(item, cSizes, clip as Clip, join, isScroll, prevSize);

			sizes[i] = size;
			prevSize = size;

			if(isScroll && size.height > maxHeight)
				maxHeight = size.height;
		}

		for(let i = joinLen - 1; i >= 0; i--)
		{
			const item = group[i];
			const size = sizes[i];

			if(isScroll)
				size.top += (maxHeight - size.height) / 2;

			applySizes(item, cSizes, size, last, isScroll);
		}
	}

	const rFlex = contentRight.querySelectorAll('.r-flex');

	for(let i = 0, len = rFlex.length; i < len; i++)
	{
		const flex = rFlex[i] as HTMLDivElement;

		flex.style.width = `${contentWidth}px`;
		flex.style.height = !isScroll ? `${contentHeight}px` : '';
	}
}

import {Bezier} from 'bezier-js';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const app: any;
/* eslint-enable @typescript-eslint/no-explicit-any */

const beziers = {
	easeInBezier: new Bezier(0, 0, 0.4, 0, 1, 1, 1, 1),
	bounce: new Bezier(0, 0, 0.3, 0.75, 0.8, 1, 1, 1),
};

interface SimpleEventOptions {
	type?: string;
	drag?: boolean;
	offset?: number;
	touchAction?: string;
	min?: number | false;
	max?: number | false;
	bounce?: boolean;
	size?: number | (() => number);
	multiple?: boolean;
	speed?: boolean;
	listener?: Listener;
	callbackStart?: SimpleEventCallbackStart;
}

interface Listener {
	start: string;
	move: string;
	end: string;
}

interface SpeedData {
	time: number;
	x: number;
	y: number;
}

interface CurrentState {
	id?: number;
	first?: boolean;
	start?: {x: number; y: number};
	speed?: SpeedData[];
	active?: boolean;
}

export interface CallbackData {
	type: string;
	diffX: number;
	diffY: number;
	speedX: number;
	speedY: number;
	goToX?: number;
	goToY?: number;
}

type SimpleEventCallback = (event: PointerEvent, data: CallbackData) => void;
type SimpleEventCallbackStart = (event: PointerEvent) => void;

export default class SimpleEvent {

	element: HTMLElement | false = false;
	lastEvent: PointerEvent | null = null;

	// https://stackoverflow.com/questions/50391422/detect-that-given-element-has-been-removed-from-the-dom-without-sacrificing-perf
	constructor(element: HTMLElement | string) {

		if(typeof element === 'string')
			element = document.querySelector(element) as HTMLElement;

		this.element = element;

		// Bing event functions
		this.down = this.down.bind(this);
		this.move = this.move.bind(this);
		this.up = this.up.bind(this);

	}

	options: SimpleEventOptions = {};
	callback: SimpleEventCallback | false = false;
	callbackStart: SimpleEventCallbackStart | false = false;

	listener: Listener = {
		start: 'pointerdown',
		move: 'pointermove',
		end: 'pointerup',
	};

	horizontal(options: SimpleEventOptions = {}, callback: SimpleEventCallback | false = false) {

		this.on({
			type: 'middleHorizontal',
			touchAction: 'pan-y pinch-zoom',
			speed: true,
			...options,
		}, callback);

	}

	all(options: SimpleEventOptions = {}, callback: SimpleEventCallback | false = false) {

		this.on({
			type: 'all',
			touchAction: 'pan-y pan-x pinch-zoom',
			speed: true,
			...options,
		}, callback);

	}

	on(options: SimpleEventOptions = {}, callback: SimpleEventCallback | false = false) {

		this.listener.start = options.listener?.start || 'pointerdown';
		this.listener.move = options.listener?.move || 'pointermove';
		this.listener.end = options.listener?.end || 'pointerup';

		app.event(this.element, this.listener.start, this.down, {passive: true});
		app.event(this.element, this.listener.end, this.up, {passive: true});

		this.options = {
			drag: true,
			offset: 16,
			touchAction: '',
			min: false,
			max: false,
			bounce: true,
			...options,
		};

		this.callback = callback;
		this.callbackStart = options.callbackStart || false;

		(this.element as HTMLElement).style.touchAction = options.touchAction || '';

	}

	#current: CurrentState = {

	};

	initStartX: number | null = null;
	initStartY: number | null = null;

	set startX(x) {

		if(this.#current.start && this.#current.start.x !== undefined)
			this.#current.start.x = x;

	}

	set startY(y) {

		if(this.#current.start && this.#current.start.y !== undefined)
			this.#current.start.y = y;

	}

	x = 0;
	y = 0;

	down(event: PointerEvent) {

		this.lastEvent = event;

		if(this.#current.active) return;

		const x = this.initStartX ?? app.clientX(event);
		const y = this.initStartY ?? app.clientY(event);

		this.x = x;
		this.y = y;

		this.#current = {
			id: event.pointerId,
			first: true,
			start: {
				x: x,
				y: y,
			},
			speed: [],
		};

		// this.element.onpointermove = this.move;
		app.event(this.element, this.listener.move, this.move, {passive: false});
		// this.element.setPointerCapture(event.pointerId);

		if(this.callbackStart) this.callbackStart(event);
	}

	move(event: PointerEvent) {

		this.lastEvent = event;

		if(event.pointerId === this.#current.id)
		{
			// Check if is horizontal
			if(this.#current.first)
			{
				const options = this.options;
				const start = this.#current.start!;

				const x = app.clientX(event);
				const y = app.clientY(event);

				const diffX = Math.abs(x - start.x);
				const diffY = Math.abs(y - start.y);

				if(diffX > options.offset! || diffY > options.offset!)
				{
					const deg = app.returnDeg(start.y, start.x, y, x);

					if(app.degIs(options.type, deg))
						this.#current.active = true;

					this.#current.first = false;

					if(!this.#current.active)
					{
						app.eventOff(this.element, this.listener.move, this.move, {passive: false});
						if(event.pointerId !== undefined) (this.element as HTMLElement).releasePointerCapture(event.pointerId);
					}
					else
					{
						this.#current.start = {
							x: x,
							y: y,
						};

						if(this.callback) this.callback(event, {type: 'start', diffX: 0, diffY: 0, speedX: 0, speedY: 0});
						if(options.drag) (this.element as HTMLElement).style.cursor = 'grabbing';
						if(event.pointerId !== undefined) (this.element as HTMLElement).setPointerCapture(event.pointerId);
					}
				}
			}

			// Run callback
			if(this.#current.active)
			{
				event.preventDefault();

				const x = app.clientX(event);
				const y = app.clientY(event);

				// if(x === 0 && y === 0)
				// 	return;

				this.x = x;
				this.y = y;

				if(this.#current.speed!.length > 2)
					this.#current.speed!.shift();

				this.#current.speed!.push({
					time: performance.now(),
					x: x,
					y: y,
				});

				const data: CallbackData = {
					type: 'move',
					diffX: this.diff((x - this.#current.start!.x) + this.diffX),
					diffY: this.diff((y - this.#current.start!.y) + this.diffY),
					speedX: this.speedX(),
					speedY: this.speedY(),
				};

				data.goToX = this.goTo(data, 'diffX');
				data.goToY = this.goTo(data, 'diffY');

				if(this.callback) this.callback(event, data);
			}
		}

	}

	up(event: PointerEvent) {

		this.lastEvent = event;

		if(event.pointerId === this.#current.id || event.pointerType == 'mouse')
		{
			if(this.#current.active)
			{
				const x = app.clientX(event) ?? this.x;
				const y = app.clientY(event) ?? this.y;

				(this.element as HTMLElement).style.cursor = '';

				const data: CallbackData = {
					type: 'end',
					diffX: this.diff((x - this.#current.start!.x) + this.diffX),
					diffY: this.diff((y - this.#current.start!.y) + this.diffY),
					speedX: this.speedX(),
					speedY: this.speedY(),
				};

				data.goToX = this.goTo(data, 'diffX');
				data.goToY = this.goTo(data, 'diffY');

				if(this.callback) this.callback(event, data);
			}

			app.eventOff(this.element, this.listener.move, this.move, {passive: false});
			if(event.pointerId !== undefined) (this.element as HTMLElement).releasePointerCapture(event.pointerId);
			this.#current = {};
		}

	}

	calculate(event: PointerEvent): CallbackData {

		const x = app.clientX(event);
		const y = app.clientY(event);

		// if(x === 0 && y === 0)
		// 	return;

		this.x = x;
		this.y = y;

		if(this.#current.speed!.length > 2)
			this.#current.speed!.shift();

		this.#current.speed!.push({
			time: performance.now(),
			x: x,
			y: y,
		});

		const data: CallbackData = {
			type: 'move',
			diffX: this.diff((x - this.#current.start!.x) + this.diffX),
			diffY: this.diff((y - this.#current.start!.y) + this.diffY),
			speedX: this.speedX(),
			speedY: this.speedY(),
		};

		data.goToX = this.goTo(data, 'diffX');
		data.goToY = this.goTo(data, 'diffY');

		return data;

	}

	goTo(data: CallbackData, key: 'diffX' | 'diffY') {

		const speed = key === 'diffY' ? data.speedY : data.speedX;

		if(Math.abs(speed) > 120 && this.options.speed)
		{
			if(speed < 0)
				return 1;
			else
				return -1;
		}
		else
		{
			let size = this.options.size ?? 1;
			if(typeof size === 'function') size = size();

			const diff = data[key] - this[key === 'diffX' ? 'diffX' : 'diffY'];
			const half = size / 2;
			const abs = Math.abs(diff);

			const multiple = this.options.multiple;

			if(abs > half)
			{
				const sign = diff > 0 ? -1 : 1;

				if(!multiple)
					return sign;

				return sign * Math.ceil((abs - half) / size);
			}
		}

		return 0;
	}

	bezier(value: number) {

		if(value < 0)
			value = 0;
		else if(value > 1000)
			value = 1000;

		return beziers.bounce.get(value / 1000).y * 100;
	}

	diffX: number = 0;
	diffY: number = 0;

	diff(diff: number) {

		const min = this.options.min;
		const max = this.options.max;

		if(min !== false && min !== undefined && min > diff)
		{
			if(this.options.bounce)
				return min - this.bezier(min - diff);

			return min;
		}
		else if(max !== false && max !== undefined && max < diff)
		{
			if(this.options.bounce)
				return max + this.bezier(diff - max);

			return max;
		}

		return diff;

	}

	speedX() {

		const speed = this.#current.speed!;

		const first = speed[0];
		const last = speed[speed.length - 1];

		if(first === last) return 0;

		const dragSpeed = (last.x - first.x) / ((performance.now() - first.time) / 1000);

		return dragSpeed;

	}

	speedY() {

		const speed = this.#current.speed!;

		const first = speed[0];
		const last = speed[speed.length - 1];

		if(first === last) return 0;

		const dragSpeed = (last.y - first.y) / ((performance.now() - first.time) / 1000);

		return dragSpeed;

	}

	off() {

		this.destroy();

	}

	destroy() {

		if(!this.element) return;

		app.eventOff(this.element, this.listener.start, this.down, {passive: true});
		app.eventOff(this.element, this.listener.move, this.move, {passive: false});
		app.eventOff(this.element, this.listener.end, this.up, {passive: true});

		(this.element as HTMLElement).style.touchAction = '';
		this.element = false;
		this.#current = {};

	}

}

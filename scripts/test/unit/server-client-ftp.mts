import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import fs from 'node:fs';
import p from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const g = globalThis as Record<string, unknown>;
const directory = fs.mkdtempSync(p.join(os.tmpdir(), 'opencomic-ftp-'));
let serverPath = '';
const errors: unknown[] = [];

Object.assign(g, {
	fs,
	p,
	tempFolder: directory,
	config: {serverTimeoutMultiplier: 1},
	sha1: () => 'ftp-test',
	storage: {
		get: () => [{path: serverPath, user: 'user', pass: 'pass'}],
		safe: {decrypt: async(value: string) => value},
	},
	fileManager: {
		realPath: (value: string) => value,
		fileCompressed: () => ({destroy() {}, setProgress() {}}),
		isCompressed: () => false,
	},
	cache: {writeJsonSync() {}},
	app: {
		extract: (pattern: RegExp, value: string, index: number) => {
			const match = value.match(pattern);
			return match ? match[index] : '';
		},
		time: () => Date.now(),
	},
	events: {
		INFINITY: -1,
		snackbar: (options: unknown) => errors.push(options),
	},
	language: {buttons: {dismiss: 'Dismiss'}, servers: {error: {connection: 'Connection', folder_not_found: 'Folder'}}},
});

const {default: serverClient} = await import('../../server-client.js');
g.serverClient = serverClient;

describe('FTP server client', function() {

	it('lists files with browser and Node timers and clears transfer timers', async function() {

		const sockets = new Set<net.Socket>();
		const servers = new Set<net.Server>();

		function track(socket: net.Socket)
		{
			sockets.add(socket);
			socket.on('error', () => {});
			socket.on('close', () => sockets.delete(socket));
		}

		const server = net.createServer(function(control) {

			track(control);
			control.write('220 Ready\r\n');
			let buffer = '';
			let data: net.Socket | undefined;
			let dataReady: Promise<void> = Promise.resolve();

			control.on('data', async function(chunk) {

				buffer += chunk.toString();
				let end: number;

				while((end = buffer.indexOf('\r\n')) !== -1)
				{
					const line = buffer.slice(0, end);
					buffer = buffer.slice(end + 2);
					const command = line.split(' ')[0].toUpperCase();

					if(command === 'USER')
						control.write('331 Password required\r\n');
					else if(command === 'PASS')
						control.write('230 Logged in\r\n');
					else if(command === 'FEAT')
						control.write('211-Features\r\n MLST type*;size*;modify*;\r\n UTF8\r\n211 End\r\n');
					else if(command === 'PWD')
						control.write('257 "/"\r\n');
					else if(command === 'EPSV')
					{
						const passive = net.createServer(function(socket) {
							track(socket);
							data = socket;
						});
						servers.add(passive);
						dataReady = new Promise(resolve => passive.once('connection', () => resolve()));
						passive.listen(0, '127.0.0.1', function() {
							const address = passive.address() as net.AddressInfo;
							control.write('229 Entering Extended Passive Mode (|||' + address.port + '|)\r\n');
						});
					}
					else if(command === 'MLSD' || command === 'LIST')
					{
						control.write('150 Opening data connection\r\n');
						await dataReady;
						data!.end('type=dir;size=0;modify=20261231000000; comics\r\n');
						data!.on('close', () => control.write('226 Transfer complete\r\n'));
					}
					else if(command === 'QUIT')
					{
						control.end('221 Bye\r\n');
					}
					else if(command === 'OPTS' || command === 'TYPE' || command === 'STRU')
						control.write('200 OK\r\n');
					else
						control.write('502 Not implemented\r\n');
				}

			});

		});

		await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
		const port = (server.address() as net.AddressInfo).port;
		serverPath = 'ftp://127.0.0.1:' + port + '/comics';

		const originalSetInterval = globalThis.setInterval;
		const originalClearInterval = globalThis.clearInterval;
		const originalSetTimeout = globalThis.setTimeout;
		const originalConsoleError = console.error;
		const active = new Map<number, NodeJS.Timeout>();
		let nextId = 1;
		let created = 0;

		try
		{
			globalThis.setInterval = ((callback: () => void, delay: number) => {
				const id = nextId++;
				created++;
				active.set(id, originalSetInterval(callback, delay));
				return id;
			}) as unknown as typeof setInterval;
			globalThis.clearInterval = ((id: number) => {
				const timer = active.get(id);
				if(timer)
				{
					originalClearInterval(timer);
					active.delete(id);
				}
				else if(typeof id !== 'number')
					originalClearInterval(id);
			}) as unknown as typeof clearInterval;

			// The client keeps a ten-minute timer for closing idle servers.
			globalThis.setTimeout = ((callback: (...args: unknown[]) => void, delay: number, ...args: unknown[]) => {
				const timer = originalSetTimeout(callback, delay, ...args);
				if(delay >= 60 * 10 * 1000)
					timer.unref();
				return timer;
			}) as unknown as typeof setTimeout;

			console.error = (...args: unknown[]) => {
				errors.push(args);
			};

			const browserInterval = globalThis.setInterval;
			const first = await serverClient.read(serverPath + '/');
			assert.deepEqual(errors, []);
			assert.equal(first.length, 1);
			assert.equal(p.basename(first[0].path), 'comics');
			assert.ok(created > 0);
			assert.equal(active.size, 0);
			assert.equal(globalThis.setInterval, browserInterval);

			const {TransferWatchdog} = require('basic-ftp/dist/TransferWatchdog');
			const timerCheck = new TransferWatchdog();
			let stalled = 0;
			timerCheck.start({bytesRead: 0, bytesWritten: 0, isPaused: () => false}, 'download', 40, () => {
				stalled++;
			});
			await new Promise(resolve => originalSetTimeout(resolve, 200));
			timerCheck.stop();
			assert.equal(stalled, 1);
			assert.equal(active.size, 0);

			globalThis.setInterval = originalSetInterval;
			globalThis.clearInterval = originalClearInterval;

			const second = await serverClient.read(serverPath + '/');
			assert.deepEqual(errors, []);
			assert.equal(second.length, 1);
			assert.equal(p.basename(second[0].path), 'comics');
			assert.equal(globalThis.setInterval, originalSetInterval);
		}
		finally
		{
			globalThis.setInterval = originalSetInterval;
			globalThis.clearInterval = originalClearInterval;
			globalThis.setTimeout = originalSetTimeout;
			console.error = originalConsoleError;

			for(const timer of active.values())
				originalClearInterval(timer);

			const clients = serverClient.servers();
			for(const key of Object.keys(clients))
			{
				await clients[key].destroy();
				delete clients[key];
			}

			for(const socket of sockets)
				socket.destroy();
			for(const passive of servers)
				passive.close();
			await new Promise<void>(resolve => server.close(() => resolve()));
			fs.rmSync(directory, {recursive: true, force: true});
		}

	});

});

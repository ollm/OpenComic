import fs from 'fs';
import p from 'path';

const errors: {message: string; error: unknown}[] = [];

export function exists(base: string, path: string, permissions: number | null = null, fix: string | undefined = undefined)
{
	path = p.join(base, path);

	if(!fs.existsSync(path))
	{
		// throw new Error('Not exists! ' + path + (fix ? '\n\nTry: ' + fix : '') + '\n');
		errors.push({message: '\nNot exists! ' + path + (fix ? '\nTry: ' + fix : '') + '\n', error: new Error('Not exists! ' + path)});
		return;
	}

	if(permissions !== null)
	{
		try
		{
			fs.accessSync(path, permissions);
		}
		catch (error)
		{
			const errorMessage = error instanceof Error ? error.message : String(error);
			// throw new Error('No access! ' + path + ', ' + errorMessage, {cause: error});
			errors.push({message: 'No access! ' + path + ', ' + errorMessage, error: error});
		}
	}
}

export function existsRegex(base: string, path: string, regex, permissions: number | null = null, fix: string | undefined = undefined)
{
	path = p.join(base, path);

	if(!fs.existsSync(path))
	{
		// throw new Error('Not exists! ' + path + (fix ? '\n\nTry: ' + fix : '') + '\n');
		errors.push({message: '\nNot exists! ' + path + (fix ? '\nTry: ' + fix : '') + '\n', error: new Error('Not exists! ' + path)});
		return;
	}

	const exists = fs.readdirSync(path).find(file => regex.test(file));

	if(!exists)
	{
		// throw new Error('Not exists! ' + path + regex + (fix ? '\n\nTry: ' + fix : '') + '\n');
		errors.push({message: '\nNot exists! ' + path + regex + (fix ? '\nTry: ' + fix : '') + '\n', error: new Error('Not exists! ' + path)});
		return;
	}

	path = p.join(path, exists);

	if(permissions !== null)
	{
		try
		{
			fs.accessSync(path, permissions);
		}
		catch (error)
		{
			const errorMessage = error instanceof Error ? error.message : String(error);
			// throw new Error('No access! ' + path + ', ' + errorMessage, {cause: error});
			errors.push({message: 'No access! ' + path + ', ' + errorMessage, error: error});
		}
	}
}

export function change(base: string, path: string, search: string, replacement: string, fix: string | undefined = undefined)
{
	path = p.join(base, path);

	if(!fs.existsSync(path))
	{
		// throw new Error('Not exists! ' + path + (fix ? '\n\nTry: ' + fix : '') + '\n');
		errors.push({message: '\nNot exists! ' + path + (fix ? '\nTry: ' + fix : '') + '\n', error: new Error('Not exists! ' + path)});
		return;
	}

	const buffer = fs.readFileSync(path);

	const searchBuffer = Buffer.from(search, 'utf8');
	const replacementBuffer = Buffer.from(replacement, 'utf8');

	let offset = 0;

	while((offset = buffer.indexOf(searchBuffer, offset)) !== -1)
	{
		replacementBuffer.copy(buffer, offset);
		offset += searchBuffer.length;
	}

	fs.writeFileSync(path, buffer);
}

export function printErrors()
{
	if(errors.length > 0)
	{
		console.error('Build tests encountered errors:');

		for(const error of errors)
		{
			console.error(error.message);
		}

		throw new Error('Build tests failed');
	}
}

const script = 'node scripts/sharp-copy-custom.js && node scripts/zstd-copy-native.js';

const sharpWin = '@img-custom/sharp-win32-x64 @img-custom/sharp-libvips-win32-x64 @img-custom/sharp-win32-arm64 @img-custom/sharp-libvips-win32-arm64';
const sharpLinux = '@img-custom/sharp-libvips-linux-arm64 @img-custom/sharp-linux-arm64 @img-custom/sharp-libvips-linux-x64 @img-custom/sharp-linux-x64';
const sharpMac = '@img-custom/sharp-darwin-x64 @img-custom/sharp-libvips-darwin-x64 @img-custom/sharp-darwin-arm64 @img-custom/sharp-libvips-darwin-arm64';

export const fix = {
	ZSTD: 'npm install --no-save --force --prefix ./build/node-zstd-native-dependencies && node scripts/zstd-copy-native.js',
	NATIVE_7ZIP: 'npm install --no-save --force 7zip-native && npm run postinstall',
	sharp: {
		LINUX_X64: `npm install --no-save ${sharpLinux} --force && ${script}`,
		LINUX_ARM64: `npm install --no-save ${sharpLinux} --force && ${script}`,
		LINUX_WASM: `npm install --no-save @img-custom/sharp-wasm32 @img-custom/sharp-libvips-dev-wasm32 --force && ${script}`,
		MACOSS_X64: `npm install --no-save ${sharpMac} --force && ${script}`,
		MACOSS_ARM64: `npm install --no-save ${sharpMac} --force && ${script}`,
		WIN32_X64: `npm install --no-save ${sharpWin} --force && ${script}`,
		WIN32_ARM64: `npm install --no-save ${sharpWin} --force && ${script}`,
	},
};

export const versions = {
	libvips: '8.18.8',
};

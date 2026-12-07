import fs from 'fs';
// import p from 'path';

import {exists, existsRegex, fix, versions, printErrors} from './build/exists.mjs';

const darwin = './dist/mac/OpenComic.app/Contents/Resources/app.asar.unpacked/node_modules';
const darwinArm = './dist/mac-arm64/OpenComic.app/Contents/Resources/app.asar.unpacked/node_modules';
const darwinMas = './dist/mas-universal/OpenComic.app/Contents/Resources/app-x64.asar.unpacked/node_modules';
const darwinMasArm = './dist/mas-universal/OpenComic.app/Contents/Resources/app-arm64.asar.unpacked/node_modules';
const linux = './dist/linux-unpacked/resources/app.asar.unpacked/node_modules';
const linuxArm = './dist/linux-arm64-unpacked/resources/app.asar.unpacked/node_modules';
const windows = './dist/win-unpacked/resources/app.asar.unpacked/node_modules';
const windowsArm = './dist/win-arm64-unpacked/resources/app.asar.unpacked/node_modules';

let checkSome = false;

function native7zip(base: string, platform: string, arch: string)
{
	const engine = platform === 'win32' ? '7z.dll' : platform === 'darwin' ? 'lib7z.dylib' : '7z.so';

	exists(base, '7zip-native/package.json', fs.constants.R_OK, fix.NATIVE_7ZIP);
	exists(base, '7zip-native/dist/index.mjs', fs.constants.R_OK, fix.NATIVE_7ZIP);
	exists(base, `7zip-native/prebuilds/${platform}-${arch}/7zip_native.node`, fs.constants.R_OK, fix.NATIVE_7ZIP);
	exists(base, `7zip-native/prebuilds/${platform}-${arch}/${engine}`, fs.constants.R_OK, fix.NATIVE_7ZIP);
}

function nativeKoffi(base: string, arch: 'x64' | 'arm64')
{
	const koffiPackage = `@koromix/koffi-linux-${arch}/`;

	exists(base, 'koffi/package.json', fs.constants.R_OK, fix.KOFFI);
	exists(base, 'koffi/index.cjs', fs.constants.R_OK, fix.KOFFI);
	exists(base, `${koffiPackage}package.json`, fs.constants.R_OK, fix.KOFFI);
	exists(base, `${koffiPackage}linux_${arch}/koffi.node`, fs.constants.R_OK, fix.KOFFI);
	exists(base, `${koffiPackage}musl_${arch}/koffi.node`, fs.constants.R_OK, fix.KOFFI);
}

/*
function noKoffi(base: string)
{
	const koffiScope = p.join(base, '@koromix');
	const hasKoffiPackage = fs.existsSync(p.join(base, 'koffi'))
		|| (fs.existsSync(koffiScope) && fs.readdirSync(koffiScope).some(packageName => packageName.startsWith('koffi-')));

	if(hasKoffiPackage)
		throw new Error(`Koffi should not be packaged for this platform: ${base}`);
}
*/

if(process.platform == 'darwin')
{
	if(fs.existsSync(darwin))
	{
		// Node ZSTD All
		exists(darwin, '@toondepauw/node-zstd/index.js', fs.constants.R_OK, fix.ZSTD);
		exists(darwin, '@toondepauw/node-zstd-darwin-x64/node-zstd.darwin-x64.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp x64
		exists(darwin, `@img/sharp-libvips-darwin-x64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_X64);
		existsRegex(darwin, '@img/sharp-darwin-x64/lib', /^sharp-darwin-x64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_X64);

		// 7zip-native
		native7zip(darwin, 'darwin', 'x64');

		// OpenComicAI
		exists(darwin, 'opencomic-ai-bin/mac/x64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);

		// noKoffi(darwin);
		checkSome = true;
	}

	if(fs.existsSync(darwinArm))
	{
		// Node ZSTD All
		exists(darwinArm, '@toondepauw/node-zstd/index.js', fs.constants.R_OK, fix.ZSTD);
		exists(darwinArm, '@toondepauw/node-zstd-darwin-arm64/node-zstd.darwin-arm64.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp arm64
		exists(darwinArm, `@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);
		existsRegex(darwinArm, '@img/sharp-darwin-arm64/lib', /^sharp-darwin-arm64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);

		// 7zip-native
		native7zip(darwinArm, 'darwin', 'arm64');

		// OpenComicAI
		exists(darwinArm, 'opencomic-ai-bin/mac/arm64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);

		// noKoffi(darwinArm);
		checkSome = true;
	}

	const paths = [
		darwinMas,
		darwinMasArm,
	];

	for(const path of paths)
	{
		if(fs.existsSync(path))
		{
			// Node ZSTD All
			exists(path, '@toondepauw/node-zstd/index.js', fs.constants.R_OK, fix.ZSTD);
			exists(path, '@toondepauw/node-zstd-darwin-x64/node-zstd.darwin-x64.node', fs.constants.R_OK, fix.ZSTD);
			exists(path, '@toondepauw/node-zstd-darwin-arm64/node-zstd.darwin-arm64.node', fs.constants.R_OK, fix.ZSTD);

			// Sharp x64
			exists(path, `@img/sharp-libvips-darwin-x64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_X64);
			existsRegex(path, '@img/sharp-darwin-x64/lib', /^sharp-darwin-x64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_X64);

			// Sharp arm64
			exists(path, `@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);
			existsRegex(path, '@img/sharp-darwin-arm64/lib', /^sharp-darwin-arm64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);

			// 7zip-native
			native7zip(path, 'darwin', 'arm64');
			native7zip(path, 'darwin', 'x64');

			// OpenComicAI
			exists(path, 'opencomic-ai-bin/mac/arm64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);
			exists(path, 'opencomic-ai-bin/mac/x64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);

			// noKoffi(darwinMas);
			checkSome = true;
		}
	}
}
else if(process.platform == 'linux')
{
	if(fs.existsSync(linux))
	{
		// Node ZSTD All
		exists(linux, '@toondepauw/node-zstd/index.js', fs.constants.R_OK, fix.ZSTD);
		exists(linux, '@toondepauw/node-zstd-linux-x64-gnu/node-zstd.linux-x64-gnu.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp x64
		exists(linux, `@img/sharp-libvips-linux-x64/lib/libvips-cpp.so.${versions.libvips}`, fs.constants.R_OK);
		existsRegex(linux, '@img/sharp-linux-x64/lib', /^sharp-linux-x64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK);

		// 7zip-native
		native7zip(linux, 'linux', 'x64');

		// Koffi
		nativeKoffi(linux, 'x64');

		// OpenComicAI
		exists(linux, 'opencomic-ai-bin/linux/x64/upscayl/upscayl-bin', fs.constants.X_OK | fs.constants.R_OK);

		checkSome = true;
	}

	if(fs.existsSync(linuxArm))
	{
		// Node ZSTD All
		exists(linuxArm, '@toondepauw/node-zstd/index.js', fs.constants.R_OK, fix.ZSTD);
		exists(linuxArm, '@toondepauw/node-zstd-linux-arm64-gnu/node-zstd.linux-arm64-gnu.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp arm64
		exists(linuxArm, `@img/sharp-libvips-linux-arm64/lib/libvips-cpp.so.${versions.libvips}`, fs.constants.R_OK);
		existsRegex(linuxArm, '@img/sharp-linux-arm64/lib', /^sharp-linux-arm64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK);

		// 7zip-native
		native7zip(linuxArm, 'linux', 'arm64');

		// Koffi
		nativeKoffi(linuxArm, 'arm64');

		// OpenComicAI
		exists(linuxArm, 'opencomic-ai-bin/linux/arm64/upscayl/upscayl-bin', fs.constants.X_OK | fs.constants.R_OK);

		checkSome = true;
	}
}
else if(process.platform == 'win32')
{
	if(fs.existsSync(windows))
	{
		// Node ZSTD All
		exists(windows, '@toondepauw/node-zstd-win32-x64-msvc/node-zstd.win32-x64-msvc.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp x64
		exists(windows, '@img/sharp-win32-x64/lib/libvips-42.dll', fs.constants.R_OK);
		exists(windows, `@img/sharp-win32-x64/lib/libvips-cpp-${versions.libvips}.dll`, fs.constants.R_OK);
		existsRegex(windows, '@img/sharp-win32-x64/lib', /^sharp-win32-x64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK);

		// 7zip-native
		native7zip(windows, 'win32', 'x64');

		// OpenComicAI
		exists(windows, 'opencomic-ai-bin/win/x64/upscayl/upscayl-bin.exe', fs.constants.X_OK | fs.constants.R_OK);

		// noKoffi(windows);
		checkSome = true;
	}

	if(fs.existsSync(windowsArm))
	{
		// Node ZSTD All
		// exists(windowsArm, '@toondepauw/node-zstd-win32-x64-msvc/node-zstd.win32-x64-msvc.node', fs.constants.R_OK, fix.ZSTD);

		// Sharp arm64
		exists(windowsArm, '@img/sharp-win32-arm64/lib/libvips-42.dll', fs.constants.R_OK);
		exists(windowsArm, `@img/sharp-win32-arm64/lib/libvips-cpp-${versions.libvips}.dll`, fs.constants.R_OK);
		existsRegex(windowsArm, '@img/sharp-win32-arm64/lib', /^sharp-win32-arm64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK);

		// 7zip-native
		native7zip(windowsArm, 'win32', 'arm64');

		// OpenComicAI
		exists(windowsArm, 'opencomic-ai-bin/win/arm64/upscayl/upscayl-bin.exe', fs.constants.X_OK | fs.constants.R_OK);

		// noKoffi(windowsArm);
		checkSome = true;
	}
}

if(!checkSome)
	throw new Error('No folders have been checked');

printErrors();

console.log('Runed postbuild tests: Ok');

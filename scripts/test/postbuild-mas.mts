import fs from 'fs';

import {exists, existsRegex, fix, versions, printErrors} from './build/exists.mjs';

const darwin = '/Applications/OpenComic.app/Contents/Resources/app-x64.asar.unpacked/node_modules';
const darwinArm = '/Applications/OpenComic.app/Contents/Resources/app-arm64.asar.unpacked/node_modules';

const paths = [
	darwin,
	darwinArm,
];

if(process.platform == 'darwin')
{
	for(const path of paths)
	{
		// Node ZSTD All
		exists(path, '@toondepauw/node-zstd-darwin-x64/node-zstd.darwin-x64.node', fs.constants.R_OK);
		exists(path, '@toondepauw/node-zstd-darwin-arm64/node-zstd.darwin-arm64.node', fs.constants.R_OK);

		// Sharp x64
		exists(path, `@img/sharp-libvips-darwin-x64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_X64);
		existsRegex(path, '@img/sharp-darwin-x64/lib', /^sharp-darwin-x64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_X64);

		// Sharp arm64
		exists(path, `@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.${versions.libvips}.dylib`, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);
		existsRegex(path, '@img/sharp-darwin-arm64/lib', /^sharp-darwin-arm64(?:-[0-9.a-z-]+)?\.node$/, fs.constants.R_OK, fix.sharp.MACOSS_ARM64);

		// 7zip
		exists(path, '7zip-native/package.json', fs.constants.R_OK);
		exists(path, '7zip-native/dist/index.mjs', fs.constants.R_OK);
		exists(path, '7zip-native/prebuilds/darwin-arm64/7zip_native.node', fs.constants.R_OK);
		exists(path, '7zip-native/prebuilds/darwin-arm64/lib7z.dylib', fs.constants.R_OK);
		exists(path, '7zip-native/prebuilds/darwin-x64/7zip_native.node', fs.constants.R_OK);
		exists(path, '7zip-native/prebuilds/darwin-x64/lib7z.dylib', fs.constants.R_OK);
		// OpenComicAI
		exists(path, 'opencomic-ai-bin/mac/arm64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);
		exists(path, 'opencomic-ai-bin/mac/x64/upscayl/upscayl-bin.app', fs.constants.X_OK | fs.constants.R_OK);
	}

	console.log('Runed postbuild mas tests: Ok');
}

printErrors();

#!/usr/bin/env node
// expo-device-release: Release builds of an Expo app, installed on a phone connected to this computer (cable or Wi-Fi).
import { readFileSync } from 'node:fs';
import { runAndroid } from '../lib/android.mjs';
import { runInit } from '../lib/init.mjs';
import { runIos } from '../lib/ios.mjs';

const [command, ...args] = process.argv.slice(2);
const version = () => JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

const HELP = `expo-device-release ${version()}

Usage (in your Expo project folder):
  npx expo-device-release init      Name your usual phone and add the npm commands
  npx expo-device-release ios       Release build on the connected iPhone (cable or Wi-Fi)
  npx expo-device-release android   Release build on the connected Android phone (cable or Wi-Fi)

After init:  npm run ios:release  /  npm run android:release
Extra options go to Expo:  npm run ios:release -- --no-bundler
One run with another phone:  RELEASE_DEVICE=Pixel npm run android:release`;

switch (command) {
  case 'ios': process.exit(await runIos(args)); break;
  case 'android': process.exit(await runAndroid(args)); break;
  case 'init': process.exit(await runInit()); break;
  case '-v': case '--version': console.log(version()); break;
  case undefined: case '-h': case '--help': case 'help': console.log(HELP); break;
  default:
    console.error(`Unknown command "${command}".\n\n${HELP}`);
    process.exit(1);
}

#!/usr/bin/env node
// Builds a release Android app and installs it on the plugged-in phone, without the device picker.
// With several devices connected, asks which one (choose-device.mjs).
// Usage: npm run android:release        (extra args are passed to `expo run:android`)
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { chooseDevice } from './choose-device.mjs';

// Find adb: ANDROID_HOME / ANDROID_SDK_ROOT, the default Android Studio SDK location, then PATH.
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? join(homedir(), 'Library/Android/sdk');
const adbPath = join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const adb = existsSync(adbPath) ? adbPath : 'adb';

let lines = [];
try {
  lines = execFileSync(adb, ['devices', '-l'], { encoding: 'utf8' }).split('\n').slice(1).filter((l) => l.trim());
} catch {
  console.error('Could not run adb. Install Android Studio (SDK Platform-Tools) or set ANDROID_HOME.');
  process.exit(1);
}

// Each line: "<serial>  <state>  usb:1-1 product:... model:Pixel_8 device:..."
const devices = lines.map((l) => {
  const [serial, state] = l.trim().split(/\s+/);
  return {
    serial, state,
    model: l.match(/model:(\S+)/)?.[1]?.replace(/_/g, ' '),
    usb: /\busb:/.test(l),
    emulator: serial.startsWith('emulator-'),
  };
});

const unauthorized = devices.find((d) => d.state === 'unauthorized');
// A phone on a cable first, then wireless debugging, then an emulator.
const rank = (d) => (d.emulator ? 2 : d.usb ? 0 : 1);
const ready = devices.filter((d) => d.state === 'device').sort((a, b) => rank(a) - rank(b));

if (ready.length === 0) {
  console.error(unauthorized
    ? 'Phone found but not authorised. Unlock it and accept the "Allow USB debugging?" prompt.'
    : 'No Android device found. Plug it in and turn on USB debugging (Settings > Developer options).');
  process.exit(1);
}
const pick = await chooseDevice(ready.map((d) => ({
  id: d.serial, name: d.model ?? d.serial, detail: ['cable', 'wireless', 'emulator'][rank(d)],
})));
console.log(`Building release for ${pick.name} (${pick.id})`);
const r = spawnSync('npx', ['expo', 'run:android', '--variant', 'release', '--device', pick.id, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);

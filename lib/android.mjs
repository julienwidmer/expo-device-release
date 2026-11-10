// Android phones adb can see: on a cable, over wireless debugging, or an emulator.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chooseDevice } from './choose-device.mjs';

/** adb: ANDROID_HOME / ANDROID_SDK_ROOT, the default Android Studio SDK location, then PATH. */
function adbPath() {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? join(homedir(), 'Library/Android/sdk');
  const p = join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  return existsSync(p) ? p : 'adb';
}

/** { devices, unauthorized, noAdb }: ready devices, a phone still waiting for "Allow USB debugging?", adb missing. */
export function listAndroidDevices() {
  let lines;
  try {
    lines = execFileSync(adbPath(), ['devices', '-l'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n').slice(1).filter((l) => l.trim());
  } catch {
    return { devices: [], unauthorized: false, noAdb: true };
  }
  // Each line: "<serial>  <state>  usb:1-1 product:... model:Pixel_8 device:..."
  const all = lines.map((l) => {
    const [serial, state] = l.trim().split(/\s+/);
    return { serial, state, model: l.match(/model:(\S+)/)?.[1]?.replace(/_/g, ' '), usb: /\busb:/.test(l), emulator: serial.startsWith('emulator-') };
  });
  // A phone on a cable first, then wireless debugging, then an emulator.
  const rank = (d) => (d.emulator ? 2 : d.usb ? 0 : 1);
  const devices = all.filter((d) => d.state === 'device').sort((a, b) => rank(a) - rank(b))
    .map((d) => ({ id: d.serial, name: d.model ?? d.serial, detail: ['cable', 'wireless', 'emulator'][rank(d)] }));
  return { devices, unauthorized: all.some((d) => d.state === 'unauthorized'), noAdb: false };
}

/** Builds a release app and installs it on the chosen phone. Extra args go to `expo run:android`. */
export async function runAndroid(args) {
  const { devices, unauthorized, noAdb } = listAndroidDevices();
  if (noAdb) {
    console.error('Could not run adb. Install Android Studio (SDK Platform-Tools) or set ANDROID_HOME.');
    return 1;
  }
  if (devices.length === 0) {
    console.error(unauthorized
      ? 'Phone found but not authorised. Unlock it and accept the "Allow USB debugging?" prompt.'
      : 'No Android device found. Connect it by cable with USB debugging on, or pair it with wireless debugging (Settings > Developer options).');
    return 1;
  }
  const pick = await chooseDevice(devices);
  console.log(`Building release for ${pick.name} (${pick.id})`);
  const r = spawnSync('npx', ['expo', 'run:android', '--variant', 'release', '--device', pick.id, ...args], { stdio: 'inherit' });
  return r.status ?? 1;
}

#!/usr/bin/env node
// Builds a Release iOS app and installs it on the plugged-in iPhone, without the device picker.
// With several iPhones connected, asks which one (choose-device.mjs).
// Usage: npm run ios:release            (extra args are passed to `expo run:ios`)
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chooseDevice } from './choose-device.mjs';

function fromDevicectl() {
  // Xcode 15+: structured JSON with the connection type.
  const dir = mkdtempSync(join(tmpdir(), 'devicectl-'));
  const out = join(dir, 'devices.json');
  try {
    execFileSync('xcrun', ['devicectl', 'list', 'devices', '--json-output', out], { stdio: 'ignore' });
    const devices = JSON.parse(readFileSync(out, 'utf8')).result?.devices ?? [];
    const wired = (d) => d.connectionProperties?.transportType === 'wired';
    return devices
      .filter((d) =>
        d.hardwareProperties?.reality === 'physical' &&
        ['iOS', 'iPadOS'].includes(d.hardwareProperties?.platform) &&
        d.connectionProperties?.pairingState === 'paired' &&
        (wired(d) || d.connectionProperties?.tunnelState !== 'unavailable'))
      // The ones on a cable first, then any reachable one.
      .sort((a, b) => Number(wired(b)) - Number(wired(a)))
      .map((d) => ({ id: d.hardwareProperties.udid, name: d.deviceProperties?.name ?? 'iPhone', detail: wired(d) ? 'cable' : 'network' }));
  } catch {
    return [];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function fromXctrace() {
  // Fallback for older Xcode: "iPhone Name (18.1) (00008110-...)" lines under "== Devices ==".
  try {
    const text = execFileSync('xcrun', ['xctrace', 'list', 'devices'], { encoding: 'utf8' });
    const section = text.split('== Devices ==')[1]?.split('==')[0] ?? '';
    return section.split('\n')
      .map((l) => l.match(/^(.*?)\s*\((\d+(?:\.\d+)*)\)\s*\(([0-9A-F-]{20,})\)/i))
      .filter(Boolean)
      .map((m) => ({ id: m[3], name: m[1], detail: `iOS ${m[2]}` }));
  } catch {
    return [];
  }
}

const found = fromDevicectl();
const devices = found.length > 0 ? found : fromXctrace();
if (devices.length === 0) {
  console.error('No iPhone found. Plug it in, unlock it, tap "Trust", and make sure Developer Mode is on.');
  process.exit(1);
}
const device = await chooseDevice(devices);
console.log(`Building Release for ${device.name} (${device.id})`);
const r = spawnSync('npx', ['expo', 'run:ios', '--configuration', 'Release', '--device', device.id, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);

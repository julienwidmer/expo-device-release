// iPhones and iPads Xcode can install on: paired, and on a cable or reachable over the network.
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
    const text = execFileSync('xcrun', ['xctrace', 'list', 'devices'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const section = text.split('== Devices ==')[1]?.split('==')[0] ?? '';
    return section.split('\n')
      .map((l) => l.match(/^(.*?)\s*\((\d+(?:\.\d+)*)\)\s*\(([0-9A-F-]{20,})\)/i))
      .filter(Boolean)
      .map((m) => ({ id: m[3], name: m[1], detail: `iOS ${m[2]}` }));
  } catch {
    return [];
  }
}

export function listIosDevices() {
  if (process.platform !== 'darwin') return [];
  const found = fromDevicectl();
  return found.length > 0 ? found : fromXctrace();
}

/** Builds a Release app and installs it on the chosen iPhone. Extra args go to `expo run:ios`. */
export async function runIos(args) {
  if (process.platform !== 'darwin') {
    console.error('iPhone builds need a Mac with Xcode.');
    return 1;
  }
  const devices = listIosDevices();
  if (devices.length === 0) {
    console.error('No iPhone found. Connect it by cable (or on the same Wi-Fi, once paired), unlock it, tap "Trust", and make sure Developer Mode is on.');
    return 1;
  }
  const device = await chooseDevice(devices);
  console.log(`Building Release for ${device.name} (${device.id})`);
  const r = spawnSync('npx', ['expo', 'run:ios', '--configuration', 'Release', '--device', device.id, ...args], { stdio: 'inherit' });
  return r.status ?? 1;
}

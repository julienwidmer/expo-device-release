// Shared by the release scripts: with several devices, asks which one to build for.
// Each device: { id, name, detail }, the preferred one first.
//
// A project can name the phone it usually builds for: any device whose name contains that text (any case,
// accents ignored) moves to the top, so Enter picks it. "James" matches "James' phone", "Android of James",
// "iphone of James" and "james iphone". Set it in package.json:  "config": { "releaseDevice": "James" }
// or for one run:  RELEASE_DEVICE=James npm run ios:release
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

/** The preferred device text: RELEASE_DEVICE, else package.json "config.releaseDevice" (npm passes it on, or read it here). */
export function preferredName() {
  const fromEnv = process.env.RELEASE_DEVICE ?? process.env.npm_package_config_releaseDevice;
  if (fromEnv?.trim()) return fromEnv.trim();
  try {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    return String(pkg.config?.releaseDevice ?? '').trim();
  } catch {
    return '';
  }
}

/** Lower case without accents, and curly apostrophes made straight, so names compare loosely. */
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").toLowerCase();
export const matchesName = (name, wanted) => !!wanted && fold(name).includes(fold(wanted));

export async function chooseDevice(devices) {
  const wanted = preferredName();
  // Matching devices first, each group keeping its order (a cable before the network).
  const matches = devices.filter((d) => matchesName(d.name, wanted));
  const list = [...matches, ...devices.filter((d) => !matches.includes(d))];

  if (list.length <= 1) return list[0];
  if (wanted) {
    console.log(matches.length
      ? `Preferred: devices with "${wanted}" in the name.`
      : `No device name contains "${wanted}" (package.json config.releaseDevice).`);
  }
  // Not in a terminal (CI, a pipe): no one to ask, take the preferred one.
  if (!process.stdin.isTTY) {
    console.log(`${list.length} devices found, using the first: ${list[0].name}`);
    return list[0];
  }
  console.log(`${list.length} devices found:`);
  list.forEach((d, i) => console.log(`  ${i + 1}. ${d.name}${d.detail ? ` (${d.detail})` : ''}${matches.includes(d) ? '  ★' : ''}`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = (await rl.question(`Build for which one? [1-${list.length}, Enter = 1] `)).trim();
      if (answer === '') return list[0];
      const n = Number(answer);
      if (Number.isInteger(n) && n >= 1 && n <= list.length) return list[n - 1];
      console.log(`Type a number from 1 to ${list.length}.`);
    }
  } catch (error) {
    // Ctrl+C or Ctrl+D at the question: stop without building.
    if (error?.code === 'ABORT_ERR') {
      console.log('\nCancelled.');
      process.exit(1);
    }
    throw error;
  } finally {
    rl.close();
  }
}

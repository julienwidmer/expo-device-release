// With several devices, asks which one to build for. Each device: { id, name, detail }, the preferred one first.
//
// A project can name the phone it usually builds for: any device whose name contains that text (any case,
// accents ignored) moves to the top, so Enter picks it. "James" matches "James' phone", "Android of James",
// "iphone of James" and "james iphone". Set by `expo-device-release init`, or in package.json:
// "config": { "releaseDevice": "James" }. For one run: RELEASE_DEVICE=James npm run ios:release
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { hasPkg, pkgPath, savePreferred } from './config.mjs';

/** The preferred device text: RELEASE_DEVICE, else package.json "config.releaseDevice" (npm passes it on, or read it here). */
export function preferredName() {
  const fromEnv = process.env.RELEASE_DEVICE ?? process.env.npm_package_config_releaseDevice;
  if (fromEnv?.trim()) return fromEnv.trim();
  try {
    return String(JSON.parse(readFileSync(pkgPath(), 'utf8')).config?.releaseDevice ?? '').trim();
  } catch {
    return '';
  }
}

/** Lower case without accents, and curly apostrophes made straight, so names compare loosely. */
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").toLowerCase();
export const matchesName = (name, wanted) => !!wanted && fold(name).includes(fold(wanted));

/**
 * Asks questions on the terminal. Answers are queued, so none is lost when they arrive before the question
 * (typed ahead, or piped in). In a terminal, Ctrl+C or Ctrl+D stops without building; when piped input ends,
 * the remaining questions take their default (as if Enter).
 */
export async function withQuestions(fn) {
  const tty = !!process.stdin.isTTY;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: tty });
  const lines = [];
  const waiting = [];
  let closed = false;
  let done = false;
  const cancel = () => { console.log('\nCancelled.'); process.exit(1); };
  rl.on('line', (l) => { const w = waiting.shift(); if (w) w(l); else lines.push(l); });
  rl.on('SIGINT', cancel);
  rl.on('close', () => {
    if (!done && tty) cancel();
    closed = true;
    while (waiting.length) waiting.shift()(null);
  });
  const ask = (q) => {
    rl.setPrompt(q);
    rl.prompt();
    const echo = (l) => { if (!tty) process.stdout.write(`${l ?? ''}\n`); return l ?? ''; };
    if (lines.length) return Promise.resolve(echo(lines.shift()));
    if (closed) return Promise.resolve(echo(null));
    return new Promise((resolve) => waiting.push((l) => resolve(echo(l))));
  };
  try {
    return await fn(ask);
  } finally {
    done = true;
    rl.close();
  }
}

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
  return withQuestions(async (ask) => {
    let pick;
    while (!pick) {
      const answer = (await ask(`Build for which one? [1-${list.length}, Enter = 1] `)).trim();
      const n = answer === '' ? 1 : Number(answer);
      if (Number.isInteger(n) && n >= 1 && n <= list.length) pick = list[n - 1];
      else console.log(`Type a number from 1 to ${list.length}.`);
    }
    // No preferred phone yet: offer to remember this one, so next time Enter picks it.
    if (!wanted && hasPkg()) {
      const keep = (await ask(`Always put "${pick.name}" first in this project? [y/N] `)).trim().toLowerCase();
      if (keep === 'y' || keep === 'yes') {
        savePreferred(pick.name);
        console.log('Saved in package.json (config.releaseDevice). Change it with: npx expo-device-release init');
      }
    }
    return pick;
  });
}

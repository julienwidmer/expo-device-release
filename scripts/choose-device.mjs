// Shared by the release scripts: with several devices, asks which one to build for.
// Each device: { id, name, detail }, the preferred one first.
import { createInterface } from 'node:readline/promises';

export async function chooseDevice(devices) {
  if (devices.length <= 1) return devices[0];
  // Not in a terminal (CI, a pipe): no one to ask, take the preferred one.
  if (!process.stdin.isTTY) {
    console.log(`${devices.length} devices found, using the first: ${devices[0].name}`);
    return devices[0];
  }
  console.log(`${devices.length} devices found:`);
  devices.forEach((d, i) => console.log(`  ${i + 1}. ${d.name}${d.detail ? ` (${d.detail})` : ''}`));
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = (await rl.question(`Build for which one? [1-${devices.length}, Enter = 1] `)).trim();
      if (answer === '') return devices[0];
      const n = Number(answer);
      if (Number.isInteger(n) && n >= 1 && n <= devices.length) return devices[n - 1];
      console.log(`Type a number from 1 to ${devices.length}.`);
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

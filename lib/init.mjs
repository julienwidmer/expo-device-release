// `expo-device-release init`: names your usual phone and adds the two npm commands, in the project's package.json.
import { listAndroidDevices } from './android.mjs';
import { preferredName, withQuestions } from './choose-device.mjs';
import { hasPkg, readPkg, writePkg } from './config.mjs';
import { listIosDevices } from './ios.mjs';

const COMMANDS = { 'ios:release': 'expo-device-release ios', 'android:release': 'expo-device-release android' };

export async function runInit() {
  if (!hasPkg()) {
    console.error('No package.json here. Run this in your Expo project folder.');
    return 1;
  }
  const phones = [
    ...listIosDevices().map((d) => ({ ...d, kind: 'iPhone' })),
    ...listAndroidDevices().devices.map((d) => ({ ...d, kind: 'Android' })),
  ];
  const current = preferredName();

  await withQuestions(async (ask) => {
    // 1. Your usual phone: pick a connected one, or type part of its name.
    console.log('Which phone do you usually build for? With several connected (cable or Wi-Fi), it will come first.');
    if (phones.length) phones.forEach((d, i) => console.log(`  ${i + 1}. ${d.name} (${d.kind}, ${d.detail})`));
    else console.log('  (No phone connected right now: type part of its name instead.)');
    const keep = current ? `Enter = keep "${current}"` : 'Enter = skip';
    const answer = (await ask(phones.length ? `Number, or part of its name [${keep}]: ` : `Part of its name, e.g. James [${keep}]: `)).trim();
    const n = Number(answer);
    const name = answer === '' ? current : Number.isInteger(n) && n >= 1 && n <= phones.length ? phones[n - 1].name : answer;

    // 2. The two commands, added where missing or still pointing at the old copied scripts
    //    (scripts/ios-release-device.mjs); any other command of yours is left alone.
    const pkg = readPkg();
    const scripts = pkg.json.scripts ?? {};
    const old = (v) => /release-device\.mjs/.test(v ?? '');
    const missing = Object.keys(COMMANDS).filter((k) => !scripts[k] || old(scripts[k]));
    const own = Object.keys(COMMANDS).filter((k) => scripts[k] && scripts[k] !== COMMANDS[k] && !old(scripts[k]));
    let add = false;
    if (missing.length) {
      const verb = missing.some((k) => old(scripts[k])) ? 'Set' : 'Add';
      const yes = (await ask(`${verb} ${missing.map((k) => `"${k}"`).join(' and ')} in package.json scripts? [Y/n] `)).trim().toLowerCase();
      add = yes === '' || yes === 'y' || yes === 'yes';
    }

    if (name) pkg.json.config = { ...(pkg.json.config ?? {}), releaseDevice: name };
    if (add) pkg.json.scripts = { ...scripts, ...Object.fromEntries(missing.map((k) => [k, COMMANDS[k]])) };
    if (name !== current || add) writePkg(pkg);

    console.log('');
    console.log(name ? `Preferred phone: devices with "${name}" in the name.` : 'No preferred phone set.');
    if (add) console.log(`Added: ${missing.join(', ')}.`);
    for (const k of own) console.log(`Kept your own "${k}": ${scripts[k]}`);
    console.log('Next: connect the phone (cable or Wi-Fi) and run  npm run ios:release  (or android:release).');
  });
  return 0;
}

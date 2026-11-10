# expo-device-release

One command builds a **Release** version of an Expo app and installs it on the phone plugged into your Mac. No device picker: it finds the phone itself, and only asks which one when several are connected.

| Command | Does |
|---|---|
| `npm run ios:release` | Release build on the plugged-in iPhone |
| `npm run android:release` | Release build on the plugged-in Android phone |

## How to set up

**1. What you need**
- An Expo project that builds locally (`npx expo run:ios` / `npx expo run:android` work).
- **iPhone:** Xcode 15 or newer. The iPhone plugged in, unlocked, "Trust This Computer" accepted, and Developer Mode on (Settings → Privacy & Security → Developer Mode).
- **Android:** Android Studio (it installs `adb`), and USB debugging on (Settings → Developer options).

**2. Copy the scripts into your project**, from this folder:
```zsh
cp -R scripts/ /path/to/your-app/scripts/
```
All three files are needed: `choose-device.mjs` is the "which phone?" question both others use.

**3. Add the two commands to your project's `package.json`**, under `"scripts"`:
```json
"ios:release": "node scripts/ios-release-device.mjs",
"android:release": "node scripts/android-release-device.mjs"
```

**4. Run it** from your project folder, with the phone plugged in:
```zsh
npm run ios:release
```

**5. Optional: name your usual phone.** With several phones connected, the script lists them and Enter picks number 1. To make your own phone number 1, add a `config` entry to the project's `package.json`, with any part of its name:
```json
"config": {
  "releaseDevice": "James"
}
```
Any device whose name **contains** that text goes to the top, marked ★, whatever the case or accents: "James" matches "James' phone", "Android of James", "iphone of James" and "james iphone". For one run only: `RELEASE_DEVICE=James npm run ios:release`.

## Good to know
- **Extra options go to Expo:** `npm run ios:release -- --no-bundler`.
- **Which phone it picks:** your named phone first (step 5), then a phone on a cable, then one over the network (Wi-Fi debugging), then, on Android, an emulator. With one phone connected it doesn't ask.
- **`adb` not found:** set `ANDROID_HOME` to your Android SDK folder. The default `~/Library/Android/sdk` is found without it.
- **"No iPhone found":** unlock the phone, accept "Trust", and check Developer Mode. The error message says the same.

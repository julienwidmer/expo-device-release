# expo-device-release

One command builds a **Release** version of your Expo app and installs it on a phone connected to your computer, **by cable or over Wi-Fi**. No device picker: it finds the phone itself. With several connected, your usual phone comes first and Enter picks it.

| Command | Does |
|---|---|
| `npm run ios:release` | Release build on the connected iPhone |
| `npm run android:release` | Release build on the connected Android phone |

## How to set up

**1. What you need**
- An Expo project that builds locally (`npx expo run:ios` / `npx expo run:android` work).
- **iPhone:** a Mac with Xcode 15 or newer, and Developer Mode on (Settings → Privacy & Security → Developer Mode). Plug it in once to pair it (unlock it, accept "Trust This Computer"). After that it also works over Wi-Fi, on the same network as the Mac: in Xcode, `Window` → `Devices and Simulators`, tick "Connect via network".
- **Android:** Android Studio (it installs `adb`). Either a cable with USB debugging on, or Wi-Fi with wireless debugging (Android 11 or newer): Settings → Developer options → Wireless debugging → "Pair device with pairing code", then `adb pair` and `adb connect` with the address it shows.

**2. Install it in your project:**
```zsh
npm install --save-dev expo-device-release
```

**3. Set it up once**, with your phone connected:
```zsh
npx expo-device-release init
```
It lists the connected phones and asks which one is yours (a number, or part of its name such as "James"). Then it offers to add the two commands to your `package.json`.

**4. Run it:**
```zsh
npm run ios:release
```

## Good to know
- **Your usual phone** is saved in `package.json` as `"config": { "releaseDevice": "James" }`. Any device whose name **contains** that text comes first, marked ★, whatever the case or accents: "James" matches "James' phone", "Android of James", "iphone of James" and "james iphone". Run `init` again to change it.
- **Skipped `init`?** The first time you pick a phone from the list, it offers to remember it.
- **Another phone for one run:** `RELEASE_DEVICE=Pixel npm run android:release`.
- **Extra options go to Expo:** `npm run ios:release -- --no-bundler`.
- **Order of the list:** your usual phone, then a phone on a cable, then one on Wi-Fi, then, on Android, an emulator. With one phone connected, it doesn't ask.
- **`adb` not found:** set `ANDROID_HOME` to your Android SDK folder. The default `~/Library/Android/sdk` is found without it.
- **"No iPhone found":** unlock the phone and check Developer Mode. On Wi-Fi: same network as the Mac, and "Connect via network" ticked in Xcode (it needs one cable pairing first).

## License
MIT

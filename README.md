# My Recipes

An Android app for planning what to cook each morning and evening, and what to buy for it.

- **Today**: the dishes for the morning and evening of any day.
- **Week**: the whole week at a glance. An empty week can copy the one before.
- **Recipes**: a photo, ingredients with amounts, and numbered steps. Amounts change with the number of servings.
- **Shopping**: the ingredients of every planned meal, added up and grouped by where you find them in the shop. The list can be shared as text.
- **Settings**: installing the app, and backups.

It is a website that a phone can install as an app, and also an Android app file (APK).

Everything is stored on the phone and works offline. **Settings > Backup** saves everything, photos included, to one file.

## Website

GitHub Pages serves the website at <https://samymity.github.io/recipies/>, built from this repository on every push to the default branch. In Chrome on Android, **Install app** puts it on the home screen. The app offers this when the website opens, and again under **Settings**, which also explains how to do it on an iPhone.

Recipes belong to the address they were typed at, so moving the website to a new address needs a backup and restore.

## Development

```sh
npm install
npm run dev      # open in a browser
npm test
npm run build:preview   # one HTML file to try the app in any browser
```

The app is React inside [Capacitor](https://capacitorjs.com). `npm run android` builds the web part and copies it into `android/`. After that, `./gradlew assembleDebug` in `android/` makes an app file (this needs Node 24, Java 21 and the Android SDK).

GitHub Actions builds an unsigned release on every push, tries it on an emulator, and keeps it in a draft release. To install over an existing copy, a release must be signed with the same key each time:

```sh
zipalign -p -f 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks my-recipes.keystore --out my-recipes.apk aligned.apk
```

The key is not in this repository. Raise `versionCode` in `android/app/build.gradle` for each new release.

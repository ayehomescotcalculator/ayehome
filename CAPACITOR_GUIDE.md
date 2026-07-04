# Optional: Capacitor (Native Shell) Setup

You already have the **TWA** path documented in `PLAY_STORE_GUIDE.md` — that's the recommended route. Use **this** guide only if you later want true native features (camera, push notifications, biometric auth, offline support).

---

## Differences vs TWA

| | TWA (recommended) | Capacitor |
|---|---|---|
| Updates | Automatic when site updates | Must rebuild + resubmit each time |
| Native features | ❌ | ✅ Camera, push, biometrics, etc. |
| Setup time | ~2 hours | ~4–6 hours |
| Requires Mac for iOS | No (Android only anyway) | Yes for iOS |
| App size | ~2 MB | ~10 MB+ |

---

## Setup steps

You'll do this **on your own computer** (not in Lovable), after exporting your project to GitHub.

### 1. Export & clone

In Lovable: **GitHub → Connect → Create Repository**. Then on your computer:

```bash
git clone https://github.com/YOUR-USERNAME/ayehome.git
cd ayehome
npm install
```

### 2. Install Capacitor

```bash
npm install @capacitor/core @capacitor/ios @capacitor/android
npm install -D @capacitor/cli
npx cap init
```

When prompted:
- **App name**: `AyeHome`
- **App ID**: `app.lovable.71bc0f3f13b541d68b7a7af4e3fad8b0`
- **Web dir**: `dist`

### 3. Edit `capacitor.config.ts` (created in root)

```ts
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.71bc0f3f13b541d68b7a7af4e3fad8b0',
  appName: 'AyeHome',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
```

### 4. Add the Android platform & build

```bash
npm run build
npx cap add android
npx cap sync android
```

### 5. Open in Android Studio

```bash
npx cap open android
```

Install **Android Studio** first if you don't have it: https://developer.android.com/studio

### 6. Generate signed AAB

In Android Studio: **Build → Generate Signed Bundle → Android App Bundle**.
- Create a new keystore (save passwords AND the .jks file — backup!)
- Build variant: `release`

Output: `android/app/release/app-release.aab` → upload to Play Console.

### 7. Update flow (every time you change code)

```bash
git pull
npm install
npm run build
npx cap sync
# rebuild signed AAB in Android Studio, upload new version to Play Console
```

---

## Honest recommendation

For a content + calculator site like AyeHome, **stick with TWA**. Capacitor only pays off if you add features that need native APIs (e.g. push notifications for "your saved quote needs updating", camera to scan a Home Report PDF, biometric login).

If you need any of those later, come back to this guide.

# Publishing AyeHome to the Google Play Store

Your site (`https://ayehome.app`) is now ready to be wrapped as an Android app using a **Trusted Web Activity (TWA)**. This is the same technology Google uses for many official apps — your live site loads inside a real Android app, full-screen, no browser bar.

**Why TWA (vs Capacitor)?** Your app updates automatically when you update the site — no resubmitting to the Play Store every time. Perfect for a content + calculator site.

---

## What's already done for you

I've added everything the wrapper needs:

| File | Purpose |
|---|---|
| `public/manifest.webmanifest` | PWA manifest (app name, icon, theme colour) |
| `public/icon-512.png` | App icon (512×512) |
| `public/.well-known/assetlinks.json` | Tells Android "this app is allowed to open this domain full-screen" |
| `index.html` | Now links the manifest + theme colour |

You need to do **one edit** to `assetlinks.json` later (paste your signing fingerprint). Instructions below.

---

## Step 1 — Publish your site

In Lovable, click **Publish → Update**. Make sure your custom domain `https://ayehome.app` is live and serves:

- `https://ayehome.app/manifest.webmanifest` ✅
- `https://ayehome.app/.well-known/assetlinks.json` ✅
- `https://ayehome.app/icon-512.png` ✅

Open each URL in a browser to confirm they load.

---

## Step 2 — Install Bubblewrap (Google's official TWA builder)

On your computer (Mac, Windows, or Linux), install Node.js 18+ then:

```bash
npm install -g @bubblewrap/cli
```

You'll also need the Java JDK 17. Bubblewrap will offer to install Android SDK tools the first time you run it — say yes.

---

## Step 3 — Generate your Android project

```bash
mkdir ayehome-android && cd ayehome-android
bubblewrap init --manifest=https://ayehome.app/manifest.webmanifest
```

When prompted, accept the defaults except:

- **Application ID**: `app.ayehome.twa`
- **Display mode**: `standalone`
- **Orientation**: `portrait`
- **Signing key**: let it generate a new one. **SAVE THE PASSWORDS** — you'll need them every time you update.

It creates `android.keystore` in the folder. **Back this up.** If you lose it you cannot update your app on the Play Store ever again.

---

## Step 4 — Get your SHA-256 fingerprint and update assetlinks.json

```bash
bubblewrap fingerprint
```

Copy the SHA-256 value (looks like `AB:CD:EF:12:34:...`).

Open `public/.well-known/assetlinks.json` in Lovable and replace `REPLACE_WITH_YOUR_SHA256_FINGERPRINT_FROM_BUBBLEWRAP` with that value. Then **Publish → Update** again.

Verify it's live:
```
https://ayehome.app/.well-known/assetlinks.json
```

You should see your fingerprint inside the JSON.

---

## Step 5 — Build the app bundle

```bash
bubblewrap build
```

This produces:

- `app-release-bundle.aab` ← upload this to Play Store
- `app-release-signed.apk` ← test this on your phone first

Sideload the APK on your Android phone to confirm:
- It opens full-screen (no browser bar)
- Navigation works
- Ads load (give it 30 seconds)

If you see a browser bar, your `assetlinks.json` isn't matching — re-check Step 4.

---

## Step 6 — Create your Play Console account

1. Go to https://play.google.com/console
2. Pay the **one-time $25 USD** developer fee
3. Verify your identity (takes a few days)

---

## Step 7 — Create the listing

In Play Console, click **Create app**. You'll need:

**Required text** (copy-paste ready):

- **App name**: `AyeHome – Scottish Mortgage Calculator`
- **Short description** (80 chars):
  `Scottish mortgage affordability calculator with LBTT, deposit & overbid cash.`
- **Full description**: paste your homepage intro + the 3 main feature bullets

**Required graphics** (you'll need to create these — Canva works fine):

| Asset | Size | Notes |
|---|---|---|
| App icon | 512×512 PNG | Use `/icon-512.png` |
| Feature graphic | 1024×500 PNG | Banner for Play Store header |
| Phone screenshots | At least 2, 1080×1920 | Open the live site on your phone, screenshot the homepage + calculator results |

**Other required**:
- Privacy policy URL: `https://ayehome.app/privacy` ✅ (you have one)
- Content rating: walk through the questionnaire (it's a finance utility — no mature content)
- Target audience: 18+
- Data safety: declare contact form collects name + email only

---

## Step 8 — Upload the bundle

In Play Console → **Production → Create new release** → upload `app-release-bundle.aab`.

Submit for review. Approval typically takes **1–7 days** for a new developer account.

---

## Updating the app later

**For content/UI changes**: just `Publish → Update` in Lovable. The app loads the live site, so users see changes instantly. **No Play Store resubmission needed.**

**For app-level changes** (icon, name, permissions): bump the version in your Bubblewrap project, run `bubblewrap update && bubblewrap build`, and upload the new `.aab` to Play Console.

---

## Troubleshooting

- **App shows browser bar** → assetlinks.json fingerprint doesn't match. Re-run `bubblewrap fingerprint` and update the file.
- **Play Store rejects for "broken functionality"** → make sure `https://ayehome.app` loads cleanly with no console errors.
- **Ads don't show in the app** → AdSense can take a few days to start serving in TWA contexts. Make sure your AdSense account is approved first.
- **Lost your keystore** → you'll need to publish as a new app with a different package ID. Always back up `android.keystore`.

---

## If you'd rather use Capacitor (true native shell)

Tell me and I'll set it up — but for a content + calculator site, TWA is the right call. Capacitor only makes sense if you later want camera, push notifications, or offline support.

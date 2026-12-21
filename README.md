# Glide · PC Remote

Control your own Windows PC from your phone. Open the web app to use a live screen, trackpad, keyboard and media controls. Anyone can open the site. Each session needs someone at the computer to approve it.

**[Launch Glide](https://jilani2010.github.io/Glide/)** · [Install on your phone](https://jilani2010.github.io/Glide/?install=phone) · [Windows helper ZIP](https://jilani2010.github.io/Glide/Glide-Windows.zip) · [Alternate web address](https://glide-pc-remote-v84.victoriouspine128.chatgpt.site)

![Glide on a monitor and phone](public/devices.webp)

## Connect your devices

1. Connect the PC and phone to the same trusted Wi-Fi with internet access. Open Glide in Chrome or Edge on the PC and choose **This PC**.
2. For mouse and keyboard control, download the Windows helper on the PC, inspect the included source, extract all files and open **Start Glide.cmd** as a standard user. Keep the window open. Screen-only sharing works without the helper.
3. On your phone, scan the QR code or open Glide and enter the six digits shown on the PC. Check that the new four digits match on both devices. Decline unexpected requests.
4. On the PC choose **Approve & share screen** and select the main screen. You can also pair without video.
5. Choose **Enable controls** in the PC browser. If prompted, allow local access only on an official Glide page. Confirm the matching digits in the Windows app.
6. To end the session, choose **Disconnect** on the PC or **End** on the phone. The Windows app can also revoke input immediately. Then close the helper.

Use **Try demo** to practice without sharing anything. Hindi is available under Settings. For setup and troubleshooting see [the bilingual Windows guide](companion/README.txt).

## What is shared

- The pairing service exchanges short-lived session descriptions. Each device uses a separate random key, and each invitation accepts one phone. A code expires after five minutes. The service limits repeated pairing attempts and clears expired rows on subsequent requests.
- WebRTC sends screen and input between the two browsers. There is no TURN relay. Guest Wi-Fi, network isolation, VPN settings or restricted browsers may prevent a direct connection.
- The Windows helper accepts input over loopback on port 43473. It checks the origin and session key and requires separate local approval. Input can affect the whole desktop even if you share a single window. Never share codes or use Glide for sensitive work.
- The Windows helper is unsigned. It does not run at startup and should never be run as administrator. Use it only with a trusted phone. There is no unattended control or lock-screen access.

## Build and test

Use Node.js 24 and npm. The source includes the React app, the signaling API, database migrations, Windows helper and the generated GitHub Pages build.

```sh
npm ci
npm run build:pages
npm test
npm run build
```

GitHub Pages publishes the **main** branch's **/docs** folder. The Pages build uses the hosted pairing endpoint in [lib/hosting.js](lib/hosting.js). Run the Pages build and commit the regenerated docs after changing frontend files. Opening files directly from disk will not establish a session.

The standard build emits **dist** for a shared-origin deployment. [server/worker.js](server/worker.js) serves this bundle and passes API requests to [lib/transport.mjs](lib/transport.mjs). The hosted web version uses the same handler via [app/api/pair/route.ts](app/api/pair/route.ts). The two SQL migrations are under [drizzle](drizzle). To host independently, provision a Cloudflare D1 database, configure a local copy of [wrangler.example.jsonc](wrangler.example.jsonc) as wrangler.jsonc, apply both SQL migrations in order, and deploy the Worker with the static assets. Keep credentials outside the repository.

For a different address, update the exact origins in the web client and Windows helper, the Pages base path in the build script, and the related tests. Use only HTTPS domains you control. Repackage the helper after any changes.

```sh
(cd companion && zip -X ../public/Glide-Windows.zip Glide.cs README.txt 'Start Glide.cmd')
npm run build:pages
```

**Verification limits** — automated tests exercise rendering, installation, rate limits and a simulated two-peer session. A physical Windows and phone trial is still needed.

DM Sans is distributed under its [font license](public/DMSans-license.txt). See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for React, Lucide and the QR encoder.

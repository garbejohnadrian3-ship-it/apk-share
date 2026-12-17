# APK SHARE

A small website for sharing one Android APK at a time. Uploading a new APK replaces the previous upload. Each generated link is a random, hard-to-guess URL and expires 24 hours after upload.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder, run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Put it online
Deploy this folder to a Node.js hosting service that supports persistent disk storage. Set the start command to `npm start` and use Node 18+. **Important:** the `data/` folder must be on persistent storage; temporary/ephemeral hosting storage can lose uploads when the app restarts or redeploys. For production use, add an admin login before making the upload page public.

## Behavior and limits
- One current APK file, maximum 300 MB.
- New upload deletes the previous APK.
- Link is available to anyone who has it; there is no recipient identity check.
- Link expires 24 hours after upload. Expired file is removed when the server next checks status or receives a download request.
- This starter app does not scan APKs for malware. Only share apps you have the right to distribute and trust.
- For a public deployment, protect the upload page with authentication so strangers cannot replace your file.

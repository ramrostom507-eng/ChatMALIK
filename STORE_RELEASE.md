# ChatMALIK — Store release readiness

Status: **release candidate preparation in progress — not yet approved for public submission**

## Android identity and build

- Application ID: \`com.wowmarket.chatmalik\` (keep this stable once registered in Play Console).
- Display name: ChatMALIK / شات الملك.
- Capacitor Android: 8.6.2.
- New Play submissions must target Android 16 / API 36 as of 31 August 2026. The release workflow pins target API 36.
- Google Play upload artifact: signed Android App Bundle (\`.aab\`).
- Direct distribution / other Android stores: signed APK can be added to the same workflow after the Play bundle is verified.

## Signing setup — owner controlled

Create and retain the upload keystore securely. Never commit it or paste its password into chat.

Add these GitHub Actions repository secrets:

- \`ANDROID_UPLOAD_KEYSTORE_BASE64\`: base64-encoded upload keystore file.
- \`ANDROID_UPLOAD_STORE_PASSWORD\`: keystore password.
- \`ANDROID_UPLOAD_KEY_ALIAS\`: key alias.
- \`ANDROID_UPLOAD_KEY_PASSWORD\`: key password.

Linux encoding example: \`base64 -w0 chatmalik-upload.jks\`. Store the original keystore and passwords in a secure password manager and keep an offline backup. If the upload key is lost, Play App Signing recovery may be required.

Run the **Build ChatMALIK Android Store Bundle** workflow manually and set a new version name and monotonically increasing version code for every submission. The workflow fails before signing if any required secret is absent.

## Required owner actions before Play submission

1. Create or confirm the Google Play developer account and register package name \`com.wowmarket.chatmalik\`.
2. Add the signed AAB to Internal testing first; test installation, login, password reset, chat, voice, camera, PDF/DOCX/XLSX upload, attachment retrieval, logout and account deletion on real devices.
3. If this is a personal developer account created after 13 November 2023, Google Play currently requires a closed test with at least 12 opted-in testers continuously for 14 days before applying for production access.
4. Complete the Play Console Data safety, App access, content rating, target audience, ads declaration, developer contact, app category and store listing accurately.
5. Provide an active reviewer/demo account if the app requires login.
6. Confirm the developer contact email shown in the store listing. The privacy policy refers users to this contact for non-deletion privacy inquiries.
7. Review AI provider data-processing terms and retention settings for every provider enabled in production. The privacy policy discloses Supabase and the configured AI/gateway routes; verify the exact active provider configuration before submitting.
8. Verify the privacy policy and external account-deletion page are publicly reachable over HTTPS after this branch is merged and deployed.

## Data Safety inventory to verify in Play Console

- Personal information: email address and account identifier.
- User content: chat messages, files, images and documents the user submits.
- App activity: app opens, sign-ins and messages sent.
- Device/other identifiers: random visitor and session identifiers and platform label.
- Audio: microphone access is used only for voice features; verify the speech-recognition provider's handling and declare it accurately.
- Data recipients: Supabase and the AI model provider / processing gateway selected for a request (potentially Groq, Gemini, Cloudflare and OCTOPUS).
- No advertising SDK is intentionally integrated in the current app. Re-check the final dependency and SDK inventory before declaration.
- Account deletion: in-app settings and an external web deletion page; verify both end-to-end before submission.

## Other stores

- Apple App Store: this repository does not yet contain a verified signed iOS archive. A macOS build, Apple Developer account, signing assets, App Store Connect metadata, privacy declarations and device review are still required. Apple also requires in-app account deletion when account creation is supported. Digital feature unlocks/subscriptions must follow the store's applicable in-app purchase rules.
- Samsung Galaxy Store / Amazon Appstore / Huawei AppGallery: check each store's current package format, signing, target API, privacy and content requirements before uploading. Do not reuse the Play listing or assume an AAB is accepted everywhere.

## Release blockers

- Commit a reviewed npm lockfile. The current repository does not yet include package-lock.json, so builds currently resolve compatible dependency versions at build time.
- Owner-controlled Android upload keystore and four GitHub secrets.
- Enable Supabase leaked-password protection in Auth settings before public launch; the current security advisor reports it is disabled.
- Public deployment of the privacy and deletion pages and the account-delete Edge Function after review/merge.
- Successful end-to-end account deletion test using a dedicated test account.
- Real-device QA and Play Console declarations/listing assets.
- Developer support email and reviewer/demo account.
- iOS archive and Apple signing/review setup for App Store distribution.

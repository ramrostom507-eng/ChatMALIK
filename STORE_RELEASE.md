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

Create and retain the upload keystore securely. Never commit it or paste its password into chat. Example: `keytool -genkeypair -v -keystore chatmalik-upload.jks -alias chatmalik-upload -keyalg RSA -keysize 2048 -validity 10000`. Choose strong passwords, retain the original `.jks` and an offline backup, and encode it with `base64 -w0 chatmalik-upload.jks` for the GitHub secret.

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
6. Confirm the developer contact email shown in the store listing and use support.html as the public support URL. The privacy policy refers users to this contact for non-deletion privacy inquiries.
7. Review AI provider data-processing terms and retention settings for every provider enabled in production. The privacy policy discloses Supabase and the configured AI/gateway routes; verify the exact active provider configuration before submitting.
8. Verify the privacy policy and external account-deletion page are publicly reachable over HTTPS after this branch is merged and deployed.

## Data Safety inventory to verify in Play Console

- Personal information: email address and account identifier.
- User content: chat messages, files, images and documents the user submits.
- App activity: optional app-open, sign-in and message-sent events, collected only after the user opts in; the event payload does not contain message text.
- Device/other identifiers: random visitor and session identifiers and platform label, created only after analytics consent; signed-in events also carry the account ID.
- Audio: microphone access is used only for voice features; verify the speech-recognition provider's handling and declare it accurately.
- Data recipients: Supabase and the AI model provider / processing gateway selected for a request (potentially Groq, Gemini, Cloudflare and OCTOPUS).
- No advertising SDK is intentionally integrated in the current app. Re-check the final dependency and SDK inventory before declaration.
- Analytics consent: explicit opt-in prompt, decline option and a settings control to withdraw consent.
- Account deletion: in-app settings and an external web deletion page; verify both end-to-end before submission.

## iOS / Apple App Store

- A macOS 26 / Xcode 26 simulator validation workflow is provided at `.github/workflows/ios-validation.yml`; it generates the iOS project, app icon, privacy permission strings and compiles an unsigned simulator app. The latest simulator build completed successfully.
- A signed IPA workflow is provided at `.github/workflows/ios-store-release.yml`. It requires an Apple Developer Program account, an Apple Distribution `.p12` certificate and App Store provisioning profile for `com.wowmarket.chatmalik`.
- Add these GitHub repository secrets: `IOS_DISTRIBUTION_CERTIFICATE_BASE64`, `IOS_DISTRIBUTION_CERTIFICATE_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`, and `IOS_TEAM_ID`. Keep the `.p12` private and never commit certificates or profiles.
- After the workflow produces the signed IPA, upload it to App Store Connect with Transporter or Xcode Organizer; App Store Connect API credentials are not required by the build workflow because upload is manual.
- Apple also requires in-app account deletion when account creation is supported. Digital feature unlocks/subscriptions must follow the store's applicable in-app purchase rules. Review privacy labels, microphone/camera purpose strings, age rating, support URL and App Store screenshots before submission.
- Samsung Galaxy Store / Amazon Appstore / Huawei AppGallery: check each store's current package format, signing, target API, privacy and content requirements before uploading. Do not reuse the Play listing or assume an AAB is accepted everywhere.

## Release blockers

- Review and resolve any high-severity npm audit findings before the public store build; CI now audits the committed package lock.
- Owner-controlled Android upload keystore and four GitHub secrets.
- Enable Supabase leaked-password protection in Auth settings before public launch; the current security advisor reports it is disabled.
- Review and apply `supabase/migrations/20261206000100_optimize_user_memory_rls.sql` after database change approval; it optimizes RLS evaluation for user memories and the admin-record read policy. It has not been applied to production.
- Production deployment of the privacy, deletion and support pages via Cloudflare Pages, plus deployment of the account-delete Edge Function after review/merge.
- Successful end-to-end account deletion test using a dedicated test account.
- Real-device QA and Play Console declarations/listing assets.
- Developer support email and reviewer/demo account.
- Apple Developer account, distribution certificate, provisioning profile and App Store review setup for iOS distribution.

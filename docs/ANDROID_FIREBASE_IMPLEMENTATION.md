# Android Firebase and Google Sign-In implementation

## Firebase project
- Project ID: `azal-training-needs-assessment`
- Android application ID: `org.abdulqawiqaid.trainingneedsassessment`
- Firebase Android app ID: `1:271242418731:android:f68b249a415a134aba686e`
- Firebase Web app ID: `1:271242418731:web:4dd48c1d9ae6aba7ba686e`

The web SDK configuration is stored in `firebase-applet-config.json`. The Android client configuration is stored in `google-services.json`. These files contain client identifiers and public Firebase client configuration, not service-account credentials. Never add a service-account key or Admin SDK credential to this repository or APK.

## Google sign-in
The Android build uses `@capacitor-firebase/authentication` 9.x with Capacitor 9. The plugin uses native Google sign-in on Android and requests the Google Forms API scopes required by the admin interface. The returned OAuth access token is exchanged with Firebase JS Auth using `signInWithCredential`, preserving the existing JavaScript Firebase session and Google Forms API integration. The token remains in memory only.

The web build continues to use Firebase JS `signInWithPopup`.

## Android setup
1. Enable Google as a sign-in provider in Firebase Authentication.
2. Confirm the Android package name matches the registered Firebase Android app.
3. Register the SHA-1 fingerprint for the certificate used to sign the APK. For Google Play distribution, also register the Play App Signing SHA-1 and download a refreshed `google-services.json`.
4. Generate the Android project with `bunx cap add android`.
5. Run `bash scripts/prepare-android-firebase.sh` to copy `google-services.json` into `android/app` and enable the Google provider dependency variable.
6. Run `bunx cap sync android`, then build with `bun run android:debug`.

The CI workflow performs these steps in order. A successful CI compile does not prove sign-in on a physical device; complete device validation is still required.

## Security and release constraints
- OAuth access tokens must remain in memory and must not be written to localStorage, sessionStorage, logs, or analytics.
- Do not add Firebase Admin SDK keys or service-account credentials to the client.
- Firestore rules must be tested with the Firebase Emulator before deployment.
- No Firebase production configuration, Firestore rules, repository visibility, or production release is changed by this implementation.
- Do not merge or publish the branch without explicit owner approval.

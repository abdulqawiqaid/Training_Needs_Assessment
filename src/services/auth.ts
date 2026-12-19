import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.responses.readonly',
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

let isSigningIn = false;
// OAuth access tokens remain in memory only.
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => onAuthStateChanged(auth, (user: User | null) => {
  if (user && cachedAccessToken) {
    onAuthSuccess?.(user, cachedAccessToken);
  } else {
    cachedAccessToken = null;
    onAuthFailure?.();
  }
});

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    if (Capacitor.isNativePlatform()) {
      // Use the native Google account chooser; Firebase JS SDK retains the web session.
      const nativeResult = await FirebaseAuthentication.signInWithGoogle({
        scopes: SCOPES,
        skipNativeAuth: true,
      });
      const idToken = nativeResult.credential?.idToken;
      const accessToken = nativeResult.credential?.accessToken;
      if (!idToken || !accessToken) {
        throw new Error(
          'لم يُرجع تسجيل الدخول الأصلي رمزَي ID وAccess المطلوبين. تحقق من إعداد OAuth وبصمة شهادة Android في Firebase.'
        );
      }

      // Firebase Authentication requires the Google ID token.
      // Keep the separate OAuth access token for Google Forms REST API calls.
      const credential = GoogleAuthProvider.credential(idToken, accessToken);
      const result = await signInWithCredential(auth, credential);
      cachedAccessToken = accessToken;
      return { user: result.user, accessToken };
    }

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('تعذر الحصول على رمز الوصول من Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => cachedAccessToken;

export const clearCachedToken = () => {
  cachedAccessToken = null;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

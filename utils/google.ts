import {
  GoogleAuthProvider,
  reauthenticateWithCredential,
  signInWithCredential,
  type User,
} from 'firebase/auth';
import Constants from 'expo-constants';
import {
  GoogleSignin,
  isSuccessResponse,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { auth } from '../firebaseconfig';
export async function google(user?: User) {
  const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
  if (!webClientId) throw Error('Google unavailable');
  GoogleSignin.configure({ webClientId });
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn();
    if (!isSuccessResponse(result)) return false;
    if (!result.data.idToken) throw Error('Missing ID token');
    const credential = GoogleAuthProvider.credential(result.data.idToken);
    if (user) await reauthenticateWithCredential(user, credential);
    else await signInWithCredential(auth, credential);
    return true;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED)
      return false;
    throw e;
  }
}

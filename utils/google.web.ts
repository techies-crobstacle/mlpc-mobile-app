import {
  GoogleAuthProvider,
  signInWithPopup,
  reauthenticateWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from '../firebaseconfig';
export async function google(user?: User) {
  const provider = new GoogleAuthProvider();
  if (user) await reauthenticateWithPopup(user, provider);
  else await signInWithPopup(auth, provider);
  return true;
}

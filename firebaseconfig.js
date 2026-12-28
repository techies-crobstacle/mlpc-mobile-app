import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: 'AIzaSyDLcOeC85cNvGWif-74A_zj3GPX73MYOao',
  authDomain: 'mlpc-d24cd.firebaseapp.com',
  projectId: 'mlpc-d24cd',
  storageBucket: 'mlpc-d24cd.firebasestorage.app',
  messagingSenderId: '1066822821873',
  appId: '1:1066822821873:web:182be2f3dab0be40a08650',
  measurementId: 'G-TSTX00J941',
};
const existing = getApps()[0];
const app = existing || initializeApp(firebaseConfig);
export const auth =
  existing || Platform.OS === 'web'
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });

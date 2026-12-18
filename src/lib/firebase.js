import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCDs0xRU7Evh1gkTELFZX2QNtCqEmz-uu0",
  authDomain: "apptesting-e7975.firebaseapp.com",
  projectId: "apptesting-e7975",
  storageBucket: "apptesting-e7975.firebasestorage.app",
  messagingSenderId: "838610971862",
  appId: "1:838610971862:web:0a35e756815fe9fdfced77",
  measurementId: "G-WP8X4PT47X",
};

const app = initializeApp(firebaseConfig);

// Firestore needs long polling to work reliably in React Native / Expo Go.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const storage = getStorage(app);

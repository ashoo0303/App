import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyAAJmfSbbqw4G817VufwQVeTEi3gV8JHoM',
  authDomain: 'suzairapp.firebaseapp.com',
  projectId: 'suzairapp',
  storageBucket: 'suzairapp.firebasestorage.app',
  messagingSenderId: '21917484742',
  appId: '1:21917484742:web:4d3f41b0c5cf235653f9c7',
  measurementId: 'G-9EYJDFYM9X',
};

const app = initializeApp(firebaseConfig);

// Firestore needs long polling to work reliably in React Native / Expo Go.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const storage = getStorage(app);

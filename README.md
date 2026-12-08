# Product Manager (Expo + Firestore)

A simple React Native (Expo) app to add and browse products stored in Cloud Firestore.

## Features

- **Home screen**: lists all products from the Firestore `products` collection in real time.
- **Add Product screen**: form to create a product (name, price, description).

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Firebase project at https://console.firebase.google.com and add a **Web app**.

3. Copy your Firebase web config into `src/lib/firebase.ts` (replace the `YOUR_*` placeholders).

4. In the Firebase Console, create a **Firestore Database** (production mode is fine).

5. For development, set Firestore rules to allow reads/writes (Firebase Console > Firestore > Rules):

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /products/{product} {
         allow read, write: if true;
       }
     }
   }
   ```

   > This is open access — restrict it with Firebase Auth before shipping to production.

## Run

```bash
npx expo start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS), or press `a` / `i` for an emulator.
# App

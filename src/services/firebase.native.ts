import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
// Metro resolves this import to Firebase Auth's React Native entry point.
// @ts-expect-error TypeScript resolves Firebase's browser declarations instead.
import { getAuth, getReactNativePersistence, initializeAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFunctions } from "firebase/functions";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
	apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
	authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
	projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
	storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
	appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
	databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
};

export const firebaseConfigured = Boolean(
	firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);
const app = firebaseConfigured
	? getApps().length
		? getApp()
		: initializeApp(firebaseConfig)
	: null;

export const firebaseAuth = app
	? (() => {
			try {
				return initializeAuth(app, {
					persistence: getReactNativePersistence(AsyncStorage),
				});
			} catch (error) {
				if (
					error instanceof Error &&
					!error.message.includes("already-initialized")
				) {
					throw error;
				}
				return getAuth(app);
			}
	  })()
	: null;
export const firebaseDatabase =
	app && firebaseConfig.databaseURL ? getDatabase(app) : null;
export const firebaseStorage = app ? getStorage(app) : null;
export const firebaseFunctions = app ? getFunctions(app, "us-central1") : null;

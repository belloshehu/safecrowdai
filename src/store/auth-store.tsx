import {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";
import type { User } from "firebase/auth";
import {
	createUserWithEmailAndPassword,
	EmailAuthProvider,
	linkWithCredential,
	onAuthStateChanged,
	signInAnonymously,
	signInWithEmailAndPassword,
	signOut as firebaseSignOut,
	updateProfile,
} from "firebase/auth";
import { firebaseAuth, firebaseConfigured } from "@/services/firebase";
import { Redirect, router } from "expo-router";

type AuthStore = {
	user: User | null;
	loading: boolean;
	configured: boolean;
	isAnonymous: boolean;
	isSigningOut: boolean;
	signIn: (email: string, password: string) => Promise<void>;
	signUp: (email: string, password: string, fullName: string) => Promise<void>;
	upgradeAnonymousAccount: (email: string, password: string) => Promise<void>;
	signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthStore | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);
	const [isSigningOut, setIsSigningOut] = useState(false);
	useEffect(() => {
		const auth = firebaseAuth;
		if (!auth) {
			setLoading(false);
			return;
		}
		return onAuthStateChanged(auth, async (nextUser) => {
			if (nextUser) {
				setUser(nextUser);
				setLoading(false);
				setIsSigningOut(false);
				return;
			}
			// Clear the prior account before creating the next anonymous session.
			// This prevents stale signed-in state from redirecting back into tabs.
			setUser(null);
			setLoading(false);
			try {
				await signInAnonymously(auth);
			} catch {
				setUser(null);
				setLoading(false);
				setIsSigningOut(false);
			}
		});
	}, []);

	const value = useMemo<AuthStore>(
		() => ({
			user,
			loading,
			configured: firebaseConfigured,
			isAnonymous: Boolean(user?.isAnonymous),
			isSigningOut,
			signIn: async (email, password) => {
				if (!firebaseAuth)
					throw new Error("Firebase authentication has not been configured.");
				await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
			},

			signUp: async (email, password, fullName) => {
				if (!firebaseAuth)
					throw new Error("Firebase authentication has not been configured.");
				const currentUser = firebaseAuth.currentUser;
				if (currentUser?.isAnonymous) {
					await linkWithCredential(
						currentUser,
						EmailAuthProvider.credential(email.trim(), password)
					);
					await updateProfile(currentUser, { displayName: fullName.trim() });
					await currentUser.getIdToken(true);
					return;
				}
				const credential = await createUserWithEmailAndPassword(
					firebaseAuth,
					email.trim(),
					password
				);
				await updateProfile(credential.user, { displayName: fullName.trim() });
			},
			upgradeAnonymousAccount: async (email, password) => {
				if (!firebaseAuth?.currentUser?.isAnonymous)
					throw new Error("There is no anonymous account to upgrade.");
				await linkWithCredential(
					firebaseAuth.currentUser,
					EmailAuthProvider.credential(email.trim(), password)
				);
				await firebaseAuth.currentUser.getIdToken(true);
			},

			signOut: async () => {
				if (!firebaseAuth) return;
				// Keep signed-in navigation suspended while Firebase replaces the
				// account with the app's new anonymous session.
				setIsSigningOut(true);
				try {
					await firebaseSignOut(firebaseAuth);
				} catch (cause) {
					setIsSigningOut(false);
					throw cause;
				} finally {
					setIsSigningOut(false);
				}
			},
		}),
		[isSigningOut, loading, user]
	);
	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
	const value = useContext(AuthContext);
	if (!value) throw new Error("AuthProvider is required.");
	return value;
}

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { firebaseAuth, firebaseConfigured } from '@/services/firebase';

type AuthStore = { user: User | null; loading: boolean; configured: boolean; signIn: (email: string, password: string) => Promise<void>; signUp: (email: string, password: string) => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<AuthStore | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!firebaseAuth) { setLoading(false); return; }
    return onAuthStateChanged(firebaseAuth, (nextUser) => { setUser(nextUser); setLoading(false); });
  }, []);
  const value = useMemo<AuthStore>(() => ({
    user, loading, configured: firebaseConfigured,
    signIn: async (email, password) => { if (!firebaseAuth) throw new Error('Firebase authentication has not been configured.'); await signInWithEmailAndPassword(firebaseAuth, email.trim(), password); },
    signUp: async (email, password) => { if (!firebaseAuth) throw new Error('Firebase authentication has not been configured.'); await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password); },
    signOut: async () => { if (firebaseAuth) await firebaseSignOut(firebaseAuth); },
  }), [loading, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('AuthProvider is required.'); return value; }

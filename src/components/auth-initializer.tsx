import { useAuth } from "@/store/auth-store";
import { router, usePathname } from "expo-router";
import { useEffect } from "react";

export default function AuthInitializer() {
	const { loading, isAnonymous, isSigningOut, user } = useAuth();
	const p = usePathname();

	useEffect(() => {
		if (!loading && !isSigningOut && user && !isAnonymous) {
			router.replace("/(tabs)");
		}
	}, [isSigningOut, loading, user]);

	return null;
}

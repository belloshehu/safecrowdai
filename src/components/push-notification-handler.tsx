import { useEffect } from "react";
import { router } from "expo-router";
import * as Notifications from "expo-notifications";
import { useAuth } from "@/store/auth-store";
import { requestPushNotificationPermission } from "@/services/nearby";

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowBanner: true,
		shouldShowList: true,
		shouldPlaySound: true,
		shouldSetBadge: false,
	}),
});

export function PushNotificationHandler() {
	const { isAnonymous } = useAuth();
	useEffect(() => {
		// Ask early so people can opt in before reaching the Profile screen.
		// Nearby alerts are still only registered from the explicit Profile controls.
		void requestPushNotificationPermission().catch(() => undefined);
	}, []);

	useEffect(() => {
		const subscription = Notifications.addNotificationResponseReceivedListener(
			(response) => {
				if (isAnonymous) {
					router.push("/login?mode=upgrade");
					return;
				}
				const screen = response.notification.request.content.data?.screen;
				router.push(
					screen === "community" ? "/(tabs)/community" : "/(tabs)/alerts"
				);
			}
		);
		return () => subscription.remove();
	}, [isAnonymous]);
	return null;
}

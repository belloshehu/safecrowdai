import * as Location from "expo-location";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { httpsCallable } from "firebase/functions";
import { firebaseFunctions } from "@/services/firebase";

export function locationCell(latitude: number, longitude: number) {
	// About 2 km across near the equator. We retain this coarse cell, never the exact point.
	return `${Math.floor((latitude + 90) * 50)}_${Math.floor(
		(longitude + 180) * 50
	)}`;
}

async function configureNearbyNotificationChannel() {
	if (Device.osName === "Android") {
		await Notifications.setNotificationChannelAsync("nearby-reports", {
			name: "Nearby safety reports",
			importance: Notifications.AndroidImportance.HIGH,
		});
	}
}

export async function requestPushNotificationPermission() {
	await configureNearbyNotificationChannel();
	const permission = await Notifications.getPermissionsAsync();
	if (permission.status === "granted" || !permission.canAskAgain)
		return permission.status;
	return (await Notifications.requestPermissionsAsync()).status;
}

export async function registerForNearbyAlerts() {
	if (!firebaseFunctions)
		throw new Error(
			"Firebase needs configuration before alerts can be enabled."
		);
	if (!Device.isDevice)
		throw new Error("Nearby alerts need a physical device.");
	const status = await requestPushNotificationPermission();
	if (status !== "granted")
		throw new Error("Notification permission was not granted.");
	const locationPermission = await Location.requestForegroundPermissionsAsync();
	if (locationPermission.status !== "granted") {
		throw new Error(
			"Approximate location permission is needed for nearby alerts."
		);
	}
	const position = await Location.getCurrentPositionAsync({
		accuracy: Location.Accuracy.Balanced,
	});
	const projectId =
		Constants.expoConfig?.extra?.eas?.projectId ??
		Constants.easConfig?.projectId;
	if (!projectId) throw new Error("Expo project ID is missing.");
	const expoPushToken = (
		await Notifications.getExpoPushTokenAsync({ projectId })
	).data;

	await httpsCallable(
		firebaseFunctions,
		"registerNearbyDevice"
	)({
		expoPushToken,
		locationCell: locationCell(
			position.coords.latitude,
			position.coords.longitude
		),
		platform: Device.osName ?? "unknown",
	});
}

export async function disableNearbyAlerts() {
	if (!firebaseFunctions) return;
	await httpsCallable(firebaseFunctions, "removeNearbyDevice")({});
}

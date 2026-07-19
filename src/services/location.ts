import * as Location from "expo-location";
import type { IncidentReport } from "@/types/domain";
export async function captureLocation(): Promise<IncidentReport["location"]> {
	const permission = await Location.requestForegroundPermissionsAsync();
	if (permission.status !== "granted") return null;
	const position = await Location.getCurrentPositionAsync({
		accuracy: Location.Accuracy.Balanced,
	});
	const reverse = await Location.reverseGeocodeAsync(position.coords);
	const place = reverse[0];
	return {
		latitude: position.coords.latitude,
		longitude: position.coords.longitude,
		approximateLabel:
			[place?.district, place?.city].filter(Boolean).join(", ") ||
			"Approximate location shared",
	};
}

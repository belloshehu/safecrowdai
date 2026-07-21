import { Platform, View } from "react-native";
import { Text } from "react-native-paper";
import { AppleMaps, GoogleMaps } from "expo-maps";

type Location = {
	latitude: number;
	longitude: number;
	approximateLabel: string;
} | null;

export function PrivateReportMap({ location }: { location: Location }) {
	if (!location) return null;
	const coordinates = {
		latitude: location.latitude,
		longitude: location.longitude,
	};
	const marker = {
		id: "submitted-report",
		coordinates,
		title: "Submitted report location",
	};
	const cameraPosition = { coordinates, zoom: 16 };
	if (Platform.OS === "android") {
		return (
			<GoogleMaps.View
				style={{ height: 380, borderRadius: 14, overflow: "hidden" }}
				cameraPosition={cameraPosition}
				markers={[marker]}
			/>
		);
	}
	if (Platform.OS === "ios") {
		return (
			<AppleMaps.View
				style={{ height: 380, borderRadius: 14, overflow: "hidden" }}
				cameraPosition={cameraPosition}
				markers={[marker]}
			/>
		);
	}
	return (
		<View>
			<Text>
				Map previews are available in the Android or iOS development build.
			</Text>
		</View>
	);
}

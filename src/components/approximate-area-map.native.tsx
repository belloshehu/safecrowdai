import { Platform, View } from "react-native";
import { Text } from "react-native-paper";
import { AppleMaps, GoogleMaps } from "expo-maps";

type ApproximateArea = {
	latitude: number;
	longitude: number;
	radiusMeters: number;
};

export function ApproximateAreaMap({
	area,
	height = 210,
}: {
	area?: ApproximateArea;
	height?: number;
}) {
	if (!area) return null;
	const coordinates = { latitude: area.latitude, longitude: area.longitude };
	const cameraPosition = { coordinates, zoom: 13 };
	const marker = {
		id: "approximate-area",
		coordinates,
		title: "Approximate incident area",
		snippet: "This does not show the incident's exact location.",
	};
	const circle = {
		id: "coarse-area",
		center: coordinates,
		radius: area.radiusMeters,
		color: "#70E0B544",
		lineColor: "#70E0B5",
		lineWidth: 2,
	};
	if (Platform.OS === "android") {
		return (
			<GoogleMaps.View
				style={{ height, borderRadius: 12, overflow: "hidden" }}
				cameraPosition={cameraPosition}
				markers={[marker]}
				circles={[circle]}
			/>
		);
	}
	if (Platform.OS === "ios") {
		return (
			<AppleMaps.View
				style={{ height, borderRadius: 12, overflow: "hidden" }}
				cameraPosition={cameraPosition}
				markers={[marker]}
				circles={[circle]}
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

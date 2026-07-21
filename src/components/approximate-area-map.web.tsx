import { View } from "react-native";
import { Text } from "react-native-paper";

type ApproximateArea = {
	latitude: number;
	longitude: number;
	radiusMeters: number;
};

export function ApproximateAreaMap({
	area,
}: {
	area?: ApproximateArea;
	height?: number;
}) {
	if (!area) return null;
	return (
		<View
			style={{
				borderRadius: 12,
				borderWidth: 1,
				borderColor: "#52645B",
				padding: 16,
			}}
		>
			<Text variant="titleSmall">Approximate area</Text>
			<Text>
				Map previews are available in the Android or iOS development build.
			</Text>
		</View>
	);
}

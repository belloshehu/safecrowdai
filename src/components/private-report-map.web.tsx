import { View } from "react-native";
import { Text } from "react-native-paper";

type Location = {
	latitude: number;
	longitude: number;
	approximateLabel: string;
} | null;

export function PrivateReportMap({ location }: { location: Location }) {
	if (!location) return null;
	return (
		<View
			style={{
				borderRadius: 12,
				borderWidth: 1,
				borderColor: "#52645B",
				padding: 16,
			}}
		>
			<Text variant="titleSmall">Private map</Text>
			<Text>
				Open this report in the Android or iOS development build to view its
				map.
			</Text>
		</View>
	);
}

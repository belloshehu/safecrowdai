import { Stack } from "expo-router";

export default function ReportsLayout() {
	return (
		<Stack
			screenOptions={{
				headerStyle: { backgroundColor: "#000000" },
				headerTintColor: "#FFFFFF",
				contentStyle: { backgroundColor: "#000000" },
			}}
		>
			<Stack.Screen name="index" options={{ title: "My reports" }} />
			<Stack.Screen name="[reportId]" options={{ title: "Report details" }} />
		</Stack>
	);
}

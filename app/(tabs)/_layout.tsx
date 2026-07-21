import { ActivityIndicator, View } from "react-native";
import { Redirect, Tabs } from "expo-router";
import { Icon } from "react-native-paper";
import { useAuth } from "@/store/auth-store";

export default function TabLayout() {
	const { user, loading, isAnonymous } = useAuth();

	if (loading) {
		return (
			<View
				style={{
					flex: 1,
					justifyContent: "center",
					alignItems: "center",
					backgroundColor: "#000000",
				}}
			>
				<ActivityIndicator color="#70E0B5" />
			</View>
		);
	}
	if (!user) {
		// return (
		// 	<View
		// 		style={{
		// 			flex: 1,
		// 			justifyContent: "center",
		// 			alignItems: "center",
		// 			backgroundColor: "#000000",
		// 		}}
		// 	>
		// 		<ActivityIndicator color="#70E0B5" />
		// 	</View>
		// );
		return <Redirect href={"/"} />;
	}

	return (
		<Tabs
			screenOptions={{
				headerStyle: { backgroundColor: "#000000" },
				headerTintColor: "#FFFFFF",
				tabBarActiveTintColor: "#70E0B5",
				tabBarInactiveTintColor: "#AAB9B1",
				tabBarStyle: { backgroundColor: "#121614", borderTopColor: "#2E3A34" },
			}}
		>
			<Tabs.Screen
				name="index"
				options={{
					title: "Home",
					tabBarIcon: ({ color, size }) => (
						<Icon source="home" color={color} size={size} />
					),
				}}
			/>
			<Tabs.Screen
				name="community"
				options={{
					title: "Community",
					tabBarIcon: ({ color, size }) => (
						<Icon source="account-group" color={color} size={size} />
					),
				}}
			/>
			<Tabs.Screen
				name="alerts"
				options={{
					title: "Alerts",
					tabBarIcon: ({ color, size }) => (
						<Icon source="bell" color={color} size={size} />
					),
				}}
			/>
			<Tabs.Screen
				name="reports"
				options={{
					title: "Reports",
					headerShown: false,
					tabBarIcon: ({ color, size }) => (
						<Icon source="file-document-outline" color={color} size={size} />
					),
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: "Profile",
					tabBarIcon: ({ color, size }) => (
						<Icon source="account-circle" color={color} size={size} />
					),
				}}
			/>
		</Tabs>
	);
}

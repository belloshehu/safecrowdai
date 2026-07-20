import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Avatar, Button, Card, List, Text } from "react-native-paper";
import { useState } from "react";
import { useAuth } from "@/store/auth-store";
import { disableNearbyAlerts, registerForNearbyAlerts } from "@/services/nearby";
import { ScreenEntrance } from "@/components/screen-entrance";

export default function ProfileScreen() {
	const { user, signOut, isAnonymous } = useAuth();
	const [alertMessage, setAlertMessage] = useState("");
	const [alertsLoading, setAlertsLoading] = useState(false);
	async function leave() {
		await signOut();
		router.replace("/login");
	}
	async function enableAlerts() {
		setAlertsLoading(true); setAlertMessage("");
		try { await registerForNearbyAlerts(); setAlertMessage("Nearby safety alerts are enabled for your approximate area."); }
		catch (cause) { setAlertMessage(cause instanceof Error ? cause.message : "Unable to enable alerts."); }
		finally { setAlertsLoading(false); }
	}
	async function disableAlerts() {
		setAlertsLoading(true); setAlertMessage("");
		try { await disableNearbyAlerts(); setAlertMessage("Nearby safety alerts are disabled on this device."); }
		catch { setAlertMessage("Unable to disable alerts right now."); }
		finally { setAlertsLoading(false); }
	}
	return (
		<ScreenEntrance><ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Card>
				<Card.Content style={{ alignItems: "center", gap: 10 }}>
					<Avatar.Icon size={64} icon="account" />
					<Text variant="titleLarge">{user?.email ?? "Your SafeCrowd profile"}</Text>
					<Text>
						Sign in to protect your reports across devices and join a verified
						responder community.
					</Text>
					{isAnonymous ? <Button mode="contained" onPress={() => router.push("/login?mode=upgrade")}>Create account</Button> : <><Button mode="contained" loading={alertsLoading} disabled={alertsLoading} icon="bell" onPress={enableAlerts}>Enable nearby alerts</Button><Button mode="text" disabled={alertsLoading} onPress={disableAlerts}>Disable alerts on this device</Button>{alertMessage ? <Text>{alertMessage}</Text> : null}</>}
					<Button mode="outlined" onPress={leave}>Sign out</Button>
				</Card.Content>
			</Card>
			<Card>
				<List.Item
					title="Trusted contacts"
					description="Add people you can notify safely"
					left={(props) => <List.Icon {...props} icon="account-heart" />}
				/>
				<List.Item
					title="Emergency numbers"
					description="Nigeria defaults, editable by you"
					left={(props) => <List.Icon {...props} icon="phone" />}
				/>
				<List.Item
					title="Privacy and permissions"
					description="Control location, notifications, and data"
					left={(props) => <List.Icon {...props} icon="shield-lock" />}
				/>
			</Card>
		</ScrollView></ScreenEntrance>
	);
}

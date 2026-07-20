import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, Text } from "react-native-paper";
import { useAuth } from "@/store/auth-store";
import { ScreenEntrance } from "@/components/screen-entrance";

export default function AlertsScreen() {
	const { isAnonymous } = useAuth();
	if (isAnonymous)
		return (
			<ScreenEntrance>
				<ScrollView
					style={{ backgroundColor: "#000000" }}
					contentContainerStyle={{ padding: 20, gap: 16 }}
				>
					<Text variant="headlineSmall">Safety alerts</Text>
					<Card>
						<Card.Content style={{ gap: 12 }}>
							<Chip icon="lock">Account required</Chip>
							<Text>
								Create an account to receive opt-in safety alerts near you.
							</Text>
							<Button
								mode="contained"
								onPress={() => router.push("/login?mode=upgrade")}
							>
								Create account
							</Button>
						</Card.Content>
					</Card>
				</ScrollView>
			</ScreenEntrance>
		);
	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Text variant="headlineSmall">Safety alerts</Text>
				<Text>
					Only verified responders who opt in to nearby alerts can receive
					incident notifications.
				</Text>
				<Card style={{ backgroundColor: "#19382E" }}>
					<Card.Content style={{ gap: 10 }}>
						<Chip icon="bell-check">Alerts are private</Chip>
						<Text variant="titleMedium">No active alerts</Text>
						<Text>
							When an eligible alert arrives, it will appear here with an
							approximate area and safety guidance.
						</Text>
					</Card.Content>
				</Card>
			</ScrollView>
		</ScreenEntrance>
	);
}

import { ScrollView } from "react-native";
import { Avatar, Button, Card, List, Text } from "react-native-paper";

export default function ProfileScreen() {
	return (
		<ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Card>
				<Card.Content style={{ alignItems: "center", gap: 10 }}>
					<Avatar.Icon size={64} icon="account" />
					<Text variant="titleLarge">Your SafeCrowd profile</Text>
					<Text>
						Sign in to protect your reports across devices and join a verified
						responder community.
					</Text>
					<Button mode="contained">Sign in or create account</Button>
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
		</ScrollView>
	);
}

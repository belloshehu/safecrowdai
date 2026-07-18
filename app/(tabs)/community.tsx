import { ScrollView } from "react-native";
import { Button, Card, Chip, Text } from "react-native-paper";

export default function CommunityScreen() {
	return (
		<ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Text variant="headlineSmall">Your safety community</Text>
			<Text>
				Verified community members can receive nearby alerts only when they opt
				in and are approved as responders.
			</Text>
			<Card>
				<Card.Content style={{ gap: 10 }}>
					<Chip icon="shield-check">Private by default</Chip>
					<Text variant="titleMedium">How alerts work</Text>
					<Text>
						High-risk reports show an approximate area to nearby verified
						responders. Exact location is only available after a responder
						accepts.
					</Text>
					<Button mode="outlined" icon="account-check">
						Learn about verification
					</Button>
				</Card.Content>
			</Card>
			<Card>
				<Card.Content>
					<Text variant="titleMedium">Community status</Text>
					<Text>
						Responder availability and safety guidance will appear here when the
						community network is configured.
					</Text>
				</Card.Content>
			</Card>
		</ScrollView>
	);
}

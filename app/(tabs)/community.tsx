import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, Text } from "react-native-paper";
import { subscribeToNearbyReports, type NearbyReport } from "@/services/reports";
import { useAuth } from "@/store/auth-store";
import { ApproximateAreaMap } from "@/components/approximate-area-map";

export default function CommunityScreen() {
	const { user, isAnonymous, configured } = useAuth();
	const [reports, setReports] = useState<NearbyReport[]>([]);
	useEffect(() => {
		if (!user || isAnonymous || !configured) return;
		return subscribeToNearbyReports(user.uid, setReports);
	}, [configured, isAnonymous, user?.uid]);
	if (isAnonymous) return (
		<ScrollView style={{ backgroundColor: "#000000" }} contentContainerStyle={{ padding: 20, gap: 16 }}>
			<Text variant="headlineSmall">Your safety community</Text>
			<Card><Card.Content style={{ gap: 12 }}><Chip icon="lock">Account required</Chip><Text variant="titleMedium">Create an account to see nearby reports</Text><Text>Your anonymous report stays private. Create an account to receive community updates without losing it.</Text><Button mode="contained" onPress={() => router.push("/login?mode=upgrade")}>Create account</Button></Card.Content></Card>
		</ScrollView>
	);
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
			<Text variant="titleMedium">Reports near you</Text>
			{reports.length ? reports.map((report) => (
				<Card key={report.id}><Card.Content style={{ gap: 10 }}><Chip>{report.risk.level} · {report.risk.score}/100</Chip><Text variant="titleMedium">{report.facts.incidentType}</Text><Text>{report.locationLabel}</Text><ApproximateAreaMap area={report.coarseArea} />{report.coarseArea ? <Text variant="bodySmall">The circle is an approximate area of about {Math.round(report.coarseArea.radiusMeters * 2 / 1000)} km across. It does not reveal the victim's or reporter's exact location.</Text> : null}<Text>{report.facts.summary}</Text></Card.Content></Card>
			)) : <Text>There are no nearby reports to show yet.</Text>}
		</ScrollView>
	);
}

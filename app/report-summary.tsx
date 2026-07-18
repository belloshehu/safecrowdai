import { Share, ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, Divider, List, Text } from "react-native-paper";
import { useReportStore } from "@/store/report-store";
export default function Summary() {
	const { report, submit } = useReportStore();
	if (!report) {
		router.replace("/");
		return null;
	}
	const message = `SAFECROWD INCIDENT REPORT\nRisk: ${report.risk.level} (${
		report.risk.score
	}/100)\nType: ${report.facts.incidentType}\nLocation: ${
		report.facts.locationName ?? report.location?.approximateLabel ?? "Unknown"
	}\nSummary: ${report.facts.summary}\nGuidance: ${
		report.guidance.emergencyMessage
	}`;
	async function share() {
		await Share.share({ message });
	}
	function send() {
		submit();
		router.replace("/");
	}
	return (
		<ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Card>
				<Card.Content style={{ gap: 10 }}>
					<Chip>
						{report.risk.level} · {report.risk.score}/100
					</Chip>
					<Text variant="headlineSmall">Incident report ready</Text>
					<Text>{report.facts.summary}</Text>
					<Divider />
					<Text variant="titleMedium">Recommended action</Text>
					<Text>{report.guidance.emergencyMessage}</Text>
				</Card.Content>
			</Card>
			<Card>
				<Card.Content>
					<Text variant="titleMedium">Privacy and responder alert</Text>
					<Text>
						Submitting a high or critical report alerts opt-in, verified
						responders within 2 km. They see only an approximate area until one
						accepts.
					</Text>
				</Card.Content>
			</Card>
			<Button mode="contained" icon="send" onPress={send}>
				Submit report and alert responders
			</Button>
			<Button mode="outlined" icon="share-variant" onPress={share}>
				Share with trusted contact
			</Button>
			<Button mode="text" onPress={() => router.back()}>
				Back to safety assessment
			</Button>
		</ScrollView>
	);
}

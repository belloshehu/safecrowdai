import { router } from "expo-router";
import { ScrollView } from "react-native";
import { Button, Card, Chip, Divider, Text } from "react-native-paper";
import { useReportStore } from "@/store/report-store";
import { ScreenEntrance } from "@/components/screen-entrance";

function formatSubmittedAt(value: string) {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Date unavailable"
		: date.toLocaleString();
}

function formatStatus(status: string) {
	return `${status.slice(0, 1).toUpperCase()}${status.slice(1)}`;
}

export default function Home() {
	const { submitted } = useReportStore();
	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 18, marginTop: 30 }}
			>
				<Text variant="headlineSmall">Stay safe. Report early.</Text>
				{/* <Text variant="bodyLarge">
					SafeCrowd helps witnesses report dangerous crowd escalation without
					putting themselves at greater risk.
				</Text> */}
				<Card style={{ backgroundColor: "#19382E" }}>
					<Card.Content style={{ gap: 12 }}>
						<Text variant="titleLarge">See something escalating?</Text>
						<Text>
							Describe what is happening. Keep a safe distance. Do not confront
							anyone.
						</Text>
						<Button
							mode="contained"
							icon="plus-circle"
							onPress={() => router.push("/report")}
						>
							Start a safety report
						</Button>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 10 }}>
						<Text variant="titleMedium">Emergency help</Text>
						<Text>
							Call your local emergency services if there is immediate danger.
							SafeCrowd does not dispatch police or replace emergency services.
						</Text>
						<Button mode="outlined" icon="phone">
							Trusted contacts
						</Button>
					</Card.Content>
				</Card>
				<Divider />
				<Text variant="titleMedium">Recent reports</Text>
				{submitted.length === 0 ? (
					<Text>No reports submitted from this account yet.</Text>
				) : (
					submitted.map((report) => (
						<Card
							key={report.id}
							onPress={() =>
								router.push({
									pathname: "/(tabs)/reports/[reportId]",
									params: { reportId: report.id },
								})
							}
						>
							<Card.Content style={{ gap: 8 }}>
								<Chip icon="progress-check">
									{formatStatus(report.status)} · {report.risk.level} ·{" "}
									{report.risk.score}/100
								</Chip>
								<Text variant="titleMedium">{report.facts.incidentType}</Text>
								<Text variant="bodySmall">
									Submitted: {formatSubmittedAt(report.createdAt)}
								</Text>
								<Text>
									{report.facts.locationName ??
										report.location?.approximateLabel ??
										"Location withheld"}
								</Text>
							</Card.Content>
						</Card>
					))
				)}
			</ScrollView>
		</ScreenEntrance>
	);
}

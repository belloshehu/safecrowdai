import { ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Card, Chip, Text } from "react-native-paper";
import { PrivateReportMap } from "@/components/private-report-map";
import { useAuth } from "@/store/auth-store";
import { useReportStore } from "@/store/report-store";
import { ScreenEntrance } from "@/components/screen-entrance";
import { ReportStatusControls } from "@/components/report-status-controls";
// import { ReportEvidenceGallery } from "@/components/report-evidence-gallery";

function formatSubmittedAt(value: string) {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Date unavailable"
		: date.toLocaleString();
}

export default function ReportDetailsScreen() {
	const { reportId } = useLocalSearchParams<{ reportId: string }>();
	const { user } = useAuth();
	const { submitted } = useReportStore();
	const report = submitted.find(
		(item) => item.id === reportId && item.reporterUid === user?.uid
	);

	if (!report) {
		return (
			<ScreenEntrance>
				<ScrollView
					style={{ backgroundColor: "#000000" }}
					contentContainerStyle={{ padding: 20, gap: 16 }}
				>
					<Text variant="headlineSmall">Report unavailable</Text>
					<Text>
						This report could not be found in your private report history.
					</Text>
					<Button
						mode="contained"
						onPress={() => router.replace("/my-reports")}
					>
						View my reports
					</Button>
				</ScrollView>
			</ScreenEntrance>
		);
	}

	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Chip>
					{report.risk.level} · {report.risk.score}/100
				</Chip>
				<Text variant="headlineSmall">{report.facts.incidentType}</Text>
				<Text>{report.facts.summary}</Text>
				{/* <ReportEvidenceGallery evidence={report.evidence} /> */}
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Private report location</Text>
						<Text>
							{report.facts.locationName ??
								report.location?.approximateLabel ??
								"Location withheld"}
						</Text>
						{report.location ? (
							<PrivateReportMap location={report.location} />
						) : (
							<Text>No map location was provided with this report.</Text>
						)}
						<Text variant="bodySmall">
							This exact map is visible only in your private report history.
							Community alerts continue to use an approximate area.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 6 }}>
						<Text>Submitted: {formatSubmittedAt(report.createdAt)}</Text>
						<Text>Status: {report.status}</Text>
						<Text>
							Risk level: {report.risk.level} · {report.risk.score}/100
						</Text>
					</Card.Content>
				</Card>
				<ReportStatusControls reportId={report.id} status={report.status} />
			</ScrollView>
		</ScreenEntrance>
	);
}

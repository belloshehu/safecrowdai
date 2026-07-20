import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import {
	ActivityIndicator,
	Card,
	Chip,
	Divider,
	Text,
} from "react-native-paper";
import { useAuth } from "@/store/auth-store";
import { useReportStore } from "@/store/report-store";
import { ScreenEntrance } from "@/components/screen-entrance";

function formatSubmittedAt(value: string) {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Date unavailable"
		: date.toLocaleString();
}

export default function ReportsTabScreen() {
	const { loading: authLoading, user } = useAuth();
	const { submitted } = useReportStore();
	if (authLoading)
		return (
			<ScreenEntrance><View
				style={{
					flex: 1,
					alignItems: "center",
					justifyContent: "center",
					backgroundColor: "#000000",
				}}
			>
				<ActivityIndicator />
			</View></ScreenEntrance>
		);

	return (
		<ScreenEntrance><ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Text variant="headlineSmall">My submitted reports</Text>
			<Text variant="bodyLarge" style={{ color: "#B9C9C1" }}>
				{user?.isAnonymous
					? "These reports are linked to your anonymous SafeCrowd identity on this device."
					: "These reports are linked to your SafeCrowd account."}
			</Text>
			<Divider />
			{submitted.length === 0 ? (
				<Card>
					<Card.Content>
						<Text variant="titleMedium">No reports yet</Text>
						<Text>
							Your submitted reports will appear here after they are saved.
						</Text>
					</Card.Content>
				</Card>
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
						<Card.Content style={{ gap: 10 }}>
							<View
								style={{
									flexDirection: "row",
									alignItems: "center",
									justifyContent: "space-between",
									gap: 12,
								}}
							>
								<Text variant="titleMedium" style={{ flex: 1 }}>
									{report.facts.incidentType}
								</Text>
								<Chip>{report.risk.level}</Chip>
							</View>
							<Text>Submitted: {formatSubmittedAt(report.createdAt)}</Text>
							<Text>
								Risk level: {report.risk.level} · {report.risk.score}/100
							</Text>
							<Text>
								Location:{" "}
								{report.facts.locationName ??
									report.location?.approximateLabel ??
									"Location withheld"}
							</Text>
							<Text variant="bodySmall">
								Tap to view this private report and map.
							</Text>
						</Card.Content>
					</Card>
				))
			)}
		</ScrollView></ScreenEntrance>
	);
}

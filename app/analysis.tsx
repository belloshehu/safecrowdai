import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, List, Text } from "react-native-paper";
import { useReportStore } from "@/store/report-store";
import { ScreenEntrance } from "@/components/screen-entrance";
const colors = {
	LOW: "#70E0B5",
	MEDIUM: "#FFD166",
	HIGH: "#FF9E64",
	CRITICAL: "#FF7B72",
};
export default function Analysis() {
	const { report } = useReportStore();
	if (!report) {
		router.replace("/");
		return null;
	}
	const more = report.followUpQuestions.length > 0;
	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Card
					style={{ borderWidth: 1, borderColor: colors[report.risk.level] }}
				>
					<Card.Content style={{ gap: 8 }}>
						<Text
							variant="headlineMedium"
							style={{ color: colors[report.risk.level] }}
						>
							{report.risk.level} RISK
						</Text>
						<Text variant="displaySmall">
							{report.risk.score}
							<Text variant="titleLarge"> / 100</Text>
						</Text>
						{report.risk.reasons.map((r) => (
							<Chip key={r}>{r}</Chip>
						))}
					</Card.Content>
				</Card>
				<Card>
					<Card.Content>
						<Text variant="titleLarge">{report.guidance.headline}</Text>
						{report.guidance.steps.map((s, i) => (
							<List.Item
								key={s}
								title={s}
								left={() => <List.Icon icon={`numeric-${i + 1}-circle`} />}
							/>
						))}
					</Card.Content>
				</Card>
				<Card>
					<Card.Content>
						<Text variant="titleMedium">What SafeCrowd understood</Text>
						<Text>{report.facts.summary}</Text>
						<Text>
							Location:{" "}
							{report.facts.locationName ??
								report.location?.approximateLabel ??
								"Not available"}
						</Text>
						<Text>
							People at risk: {report.facts.victims} · Crowd:{" "}
							{report.facts.crowdSize ?? "Unknown"}
						</Text>
					</Card.Content>
				</Card>
				<Button
					mode="contained"
					onPress={() => router.push(more ? "/follow-up" : "/report-summary")}
				>
					{more ? "Answer one important question" : "View report"}
				</Button>
			</ScrollView>
		</ScreenEntrance>
	);
}

import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import { ActivityIndicator, Card, Divider, Text } from "react-native-paper";
import { ReportListCard } from "@/components/report-list-card";
import { ScreenEntrance } from "@/components/screen-entrance";
import { useAuth } from "@/store/auth-store";
import { useReportStore } from "@/store/report-store";

export default function ReportsTabScreen() {
	const { loading: authLoading, user } = useAuth();
	const { submitted } = useReportStore();

	if (authLoading) {
		return (
			<ScreenEntrance>
				<View
					style={{
						flex: 1,
						alignItems: "center",
						justifyContent: "center",
						backgroundColor: "#000000",
					}}
				>
					<ActivityIndicator />
				</View>
			</ScreenEntrance>
		);
	}

	return (
		<ScreenEntrance>
			<ScrollView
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
						<ReportListCard
							key={report.id}
							report={report}
							onPress={() =>
								router.push({
									pathname: "/(tabs)/reports/[reportId]",
									params: { reportId: report.id },
								})
							}
						/>
					))
				)}
			</ScrollView>
		</ScreenEntrance>
	);
}

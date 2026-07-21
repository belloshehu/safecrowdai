import { View } from "react-native";
import { Card, Chip, Text } from "react-native-paper";
import type { IncidentReport } from "@/types/domain";

function formatSubmittedAt(value: string) {
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Date unavailable"
		: date.toLocaleString();
}

function formatStatus(status: IncidentReport["status"]) {
	return `${status.slice(0, 1).toUpperCase()}${status.slice(1)}`;
}

export function ReportListCard({
	report,
	onPress,
}: {
	report: IncidentReport;
	onPress: () => void;
}) {
	const attachmentCount = report?.evidence?.filter(
		(item) => item.type === "image" || item.type === "video"
	).length;
	return (
		<Card
			mode="contained"
			style={{
				backgroundColor: "#121614",
				borderWidth: 1,
				borderColor: "#2A3932",
			}}
			onPress={onPress}
		>
			<Card.Content style={{ gap: 12, paddingVertical: 16 }}>
				<View
					style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}
				>
					<View style={{ flex: 1, gap: 4 }}>
						<Text variant="labelMedium" style={{ color: "#9FB0A7" }}>
							PRIVATE REPORT · {formatSubmittedAt(report.createdAt)}
						</Text>
						<Text variant="titleLarge">{report.facts.incidentType}</Text>
					</View>
					<Text variant="headlineSmall" style={{ color: "#70E0B5" }}>
						›
					</Text>
				</View>
				<View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
					<Chip compact>
						{report.risk.level} · {report.risk.score}/100
					</Chip>
					<Chip compact icon="progress-check">
						{formatStatus(report.status)}
					</Chip>
					{attachmentCount ? (
						<Chip compact icon="attachment">
							{attachmentCount} attachment{attachmentCount === 1 ? "" : "s"}
						</Chip>
					) : null}
				</View>
				<Text numberOfLines={2} style={{ color: "#D3DDD7" }}>
					{report.facts.summary}
				</Text>
				<View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
					<Text style={{ color: "#70E0B5" }}>⌖</Text>
					<Text
						variant="bodySmall"
						style={{ color: "#B9C9C1", flex: 1 }}
						numberOfLines={1}
					>
						{report.facts.locationName ??
							report.location?.approximateLabel ??
							"Location withheld"}
					</Text>
					<Text variant="bodySmall" style={{ color: "#70E0B5" }}>
						View details
					</Text>
				</View>
			</Card.Content>
		</Card>
	);
}

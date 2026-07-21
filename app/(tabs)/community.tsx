import React, { useEffect, useState } from "react";
import { Modal, ScrollView, View } from "react-native";
import { Card, Chip, SegmentedButtons, Text } from "react-native-paper";
import { ApproximateAreaMap } from "@/components/approximate-area-map";
import { ScreenEntrance } from "@/components/screen-entrance";
import {
	subscribeToNearbyReports,
	type NearbyReport,
} from "@/services/reports";
import { useAuth } from "@/store/auth-store";
import {
	CONTRIBUTION_RULES,
	MEDAL_DEFINITIONS,
} from "@/services/community-reputation";

type CommunitySection = "reports" | "tips" | "learn";

function formatStatus(status: NearbyReport["status"]) {
	return status === "withdrawn"
		? "Withdrawn"
		: `${status.slice(0, 1).toUpperCase()}${status.slice(1)}`;
}

function formatStatusUpdatedAt(value?: string) {
	if (!value) return "Update time unavailable";
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? "Update time unavailable"
		: date.toLocaleString();
}

export default function CommunityScreen() {
	const { user, isAnonymous, configured } = useAuth();
	const [section, setSection] = useState<CommunitySection>("tips");
	const [reports, setReports] = useState<NearbyReport[]>([]);
	const [selectedReport, setSelectedReport] = useState<NearbyReport | null>(
		null
	);

	useEffect(() => {
		if (!user || isAnonymous || !configured) return;
		return subscribeToNearbyReports(user.uid, setReports);
	}, [configured, isAnonymous, user?.uid]);

	useEffect(() => {
		if (isAnonymous && section === "reports") setSection("tips");
	}, [isAnonymous, section]);

	function renderReports() {
		return (
			<>
				<Card>
					<Card.Content style={{ gap: 10 }}>
						<Chip icon="shield-check">Private by default</Chip>
						<Text variant="titleMedium">How alerts work</Text>
						<Text>
							High-risk reports show an approximate area to nearby verified
							responders. Exact location is only available after a responder
							accepts.
						</Text>
					</Card.Content>
				</Card>
				<Text variant="titleMedium">Reports near you</Text>
				{reports.length ? (
					reports.map((report) => (
						<Card key={report.id} onPress={() => setSelectedReport(report)}>
							<Card.Content style={{ gap: 10 }}>
								<Chip>
									{report.risk.level} · {report.risk.score}/100
								</Chip>
								<Chip icon="progress-check">
									Status: {formatStatus(report.status)}
								</Chip>
								<Text variant="titleMedium">{report.facts.incidentType}</Text>
								<Text>{report.locationLabel}</Text>
								<ApproximateAreaMap area={report.coarseArea} />
								{report.coarseArea ? (
									<Text variant="bodySmall">
										The circle is an approximate area of about{" "}
										{Math.round((report.coarseArea.radiusMeters * 2) / 1000)} km
										across. It does not reveal the victim's or reporter's exact
										location. Tap this report to open the larger map.
									</Text>
								) : null}
								<Text>{report.facts.summary}</Text>
								<Text variant="bodySmall">
									Status updated:{" "}
									{formatStatusUpdatedAt(report.statusUpdatedAt)}
								</Text>
							</Card.Content>
						</Card>
					))
				) : (
					<Text>There are no nearby reports to show yet.</Text>
				)}
			</>
		);
	}

	function renderTips() {
		return (
			<>
				<Card style={{ backgroundColor: "#19382E" }}>
					<Card.Content style={{ gap: 10 }}>
						<Chip icon="shield-account">Put safety first</Chip>
						<Text variant="titleLarge">
							Help without getting pulled into danger
						</Text>
						<Text>
							Stay at a safe distance, move toward a well-lit public place, and
							call emergency services when someone faces immediate danger.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">
							Share useful, verified information
						</Text>
						<Text>
							Report what you directly saw: the location, time, crowd size, and
							immediate risks. Avoid naming, accusing, filming, or sharing
							identifiable people unless it is necessary and safe.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">De-escalate from a distance</Text>
						<Text>
							Do not join a crowd, confront anyone, spread unverified claims, or
							attempt to restrain a person. Encourage others to give emergency
							responders space.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">What report statuses mean</Text>
						<Text>
							<Text style={{ fontWeight: "700" }}>Submitted:</Text> the report
							was received but has not triggered a nearby alert.
						</Text>
						<Text>
							<Text style={{ fontWeight: "700" }}>Alerted:</Text> eligible
							nearby community members were notified about the approximate area.
						</Text>
						<Text>
							<Text style={{ fontWeight: "700" }}>Accepted:</Text> a verified
							responder has accepted the report. Continue to keep a safe
							distance and do not intervene unless trained.
						</Text>
						<Text>
							<Text style={{ fontWeight: "700" }}>Resolved:</Text> the sender
							says the situation no longer needs this community alert.
						</Text>
						<Text>
							<Text style={{ fontWeight: "700" }}>Withdrawn:</Text> the sender
							has withdrawn the report. Do not treat it as an active alert.
						</Text>
						<Text variant="bodySmall">
							Draft reports are private and are never shown to the community.
						</Text>
					</Card.Content>
				</Card>
			</>
		);
	}

	function renderLearn() {
		return (
			<>
				<Card style={{ backgroundColor: "#3B2020" }}>
					<Card.Content style={{ gap: 10 }}>
						<Chip icon="account-heart">Reject mob justice</Chip>
						<Text variant="titleLarge">A crowd cannot replace justice</Text>
						<Text>
							Mob justice can seriously injure or kill innocent people, destroys
							evidence, and makes it harder for victims and families to receive
							lawful support. Fear, rumors, and anger are not proof.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Choose protection over punishment</Text>
						<Text>
							When someone is accused, keep distance, avoid amplifying rumors,
							and seek trained emergency responders or trusted community
							leaders. Everyone deserves safety and due process.
						</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Be part of the solution</Text>
						<Text>
							Speak up against calls for violence when it is safe, share
							verified safety information, support people at risk, and encourage
							reporting through lawful channels. Communities are safer when
							people look out for one another without harming anyone.
						</Text>
					</Card.Content>
				</Card>
				<Card style={{ backgroundColor: "#19382E" }}>
					<Card.Content style={{ gap: 10 }}>
						<Chip icon="medal">Community medals</Chip>
						<Text variant="titleLarge">
							Earn recognition through safe contribution
						</Text>
						<Text>
							Medals recognize sustained, safety-first participation. They are
							not an instruction to approach danger or intervene in an incident.
						</Text>
					</Card.Content>
				</Card>
				{MEDAL_DEFINITIONS.map((medal) => (
					<Card key={medal.name}>
						<Card.Content style={{ gap: 6 }}>
							<Chip
								icon={medal.icon}
								style={{
									alignSelf: "flex-start",
									backgroundColor: medal.color,
								}}
								textStyle={{ color: "#102018" }}
							>
								{medal.name} · {medal.minPoints}+ points
							</Chip>
							<Text variant="titleMedium">{medal.name} medal</Text>
							<Text>{medal.description}</Text>
						</Card.Content>
					</Card>
				))}
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">How to acquire points</Text>
						{CONTRIBUTION_RULES.map((rule) => (
							<Text key={rule.key}>
								<Text style={{ fontWeight: "700" }}>{rule.label}:</Text>{" "}
								{rule.description} Worth {rule.points} point
								{rule.points === 1 ? "" : "s"}.
							</Text>
						))}
						<Text variant="bodySmall">
							Reports submitted are counted now. Reviews, campaigns, and
							community posts will count automatically when those features are
							available.
						</Text>
					</Card.Content>
				</Card>
			</>
		);
	}

	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Text variant="headlineSmall">Your safety community</Text>
				<SegmentedButtons
					value={section}
					onValueChange={(value) => setSection(value as CommunitySection)}
					buttons={
						isAnonymous
							? [
									{ value: "tips", label: "Tips", icon: "shield-check" },
									{ value: "learn", label: "Learn", icon: "school" },
							  ]
							: [
									{
										value: "reports",
										label: "Reports",
										icon: "map-marker-alert",
									},
									{ value: "tips", label: "Tips", icon: "shield-check" },
									{ value: "learn", label: "Learn", icon: "school" },
							  ]
					}
				/>
				{section === "reports"
					? renderReports()
					: section === "tips"
					? renderTips()
					: renderLearn()}
			</ScrollView>
			<Modal
				visible={selectedReport !== null}
				animationType="slide"
				onRequestClose={() => setSelectedReport(null)}
			>
				<View
					style={{ flex: 1, backgroundColor: "#000000", padding: 20, gap: 16 }}
				>
					<View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
						<Text variant="titleLarge" style={{ flex: 1 }}>
							Approximate incident area
						</Text>
						<Chip icon="close" onPress={() => setSelectedReport(null)}>
							Close
						</Chip>
					</View>
					<Text>{selectedReport?.locationLabel}</Text>
					{selectedReport?.coarseArea ? (
						<ApproximateAreaMap area={selectedReport.coarseArea} height={460} />
					) : (
						<Text>No map area was provided with this community alert.</Text>
					)}
					<Text variant="bodySmall">
						This map shows only an approximate area. It never reveals the
						victim's or reporter's exact location.
					</Text>
				</View>
			</Modal>
		</ScreenEntrance>
	);
}

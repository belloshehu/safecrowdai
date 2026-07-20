import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Chip, SegmentedButtons, Text } from "react-native-paper";
import { ApproximateAreaMap } from "@/components/approximate-area-map";
import { ScreenEntrance } from "@/components/screen-entrance";
import { subscribeToNearbyReports, type NearbyReport } from "@/services/reports";
import { useAuth } from "@/store/auth-store";

type CommunitySection = "reports" | "tips" | "learn";

export default function CommunityScreen() {
	const { user, isAnonymous, configured } = useAuth();
	const [section, setSection] = useState<CommunitySection>("reports");
	const [reports, setReports] = useState<NearbyReport[]>([]);

	useEffect(() => {
		if (!user || isAnonymous || !configured) return;
		return subscribeToNearbyReports(user.uid, setReports);
	}, [configured, isAnonymous, user?.uid]);

	function renderReports() {
		if (isAnonymous) {
			return (
				<Card>
					<Card.Content style={{ gap: 12 }}>
						<Chip icon="lock">Account required</Chip>
						<Text variant="titleMedium">Create an account to see nearby reports</Text>
						<Text>
							Your anonymous report stays private. Create an account to receive
							community updates without losing it.
						</Text>
						<Button
							mode="contained"
							onPress={() => router.push("/login?mode=upgrade")}
						>
							Create account
						</Button>
					</Card.Content>
				</Card>
			);
		}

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
						<Card key={report.id}>
							<Card.Content style={{ gap: 10 }}>
								<Chip>
									{report.risk.level} · {report.risk.score}/100
								</Chip>
								<Text variant="titleMedium">{report.facts.incidentType}</Text>
								<Text>{report.locationLabel}</Text>
								<ApproximateAreaMap area={report.coarseArea} />
								{report.coarseArea ? (
									<Text variant="bodySmall">
										The circle is an approximate area of about {Math.round(report.coarseArea.radiusMeters * 2 / 1000)} km across. It does not reveal the victim's or reporter's exact location.
									</Text>
								) : null}
								<Text>{report.facts.summary}</Text>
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
						<Text variant="titleLarge">Help without getting pulled into danger</Text>
						<Text>Stay at a safe distance, move toward a well-lit public place, and call emergency services when someone faces immediate danger.</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Share useful, verified information</Text>
						<Text>Report what you directly saw: the location, time, crowd size, and immediate risks. Avoid naming, accusing, filming, or sharing identifiable people unless it is necessary and safe.</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">De-escalate from a distance</Text>
						<Text>Do not join a crowd, confront anyone, spread unverified claims, or attempt to restrain a person. Encourage others to give emergency responders space.</Text>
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
						<Text>Mob justice can seriously injure or kill innocent people, destroys evidence, and makes it harder for victims and families to receive lawful support. Fear, rumors, and anger are not proof.</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Choose protection over punishment</Text>
						<Text>When someone is accused, keep distance, avoid amplifying rumors, and seek trained emergency responders or trusted community leaders. Everyone deserves safety and due process.</Text>
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 8 }}>
						<Text variant="titleMedium">Be part of the solution</Text>
						<Text>Speak up against calls for violence when it is safe, share verified safety information, support people at risk, and encourage reporting through lawful channels. Communities are safer when people look out for one another without harming anyone.</Text>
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
					buttons={[
						{ value: "reports", label: "Reports", icon: "map-marker-alert" },
						{ value: "tips", label: "Tips", icon: "shield-check" },
						{ value: "learn", label: "Learn", icon: "school" },
					]}
				/>
				{section === "reports"
					? renderReports()
					: section === "tips"
						? renderTips()
						: renderLearn()}
			</ScrollView>
		</ScreenEntrance>
	);
}

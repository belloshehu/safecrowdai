import { ScrollView, View } from "react-native";
import { Redirect, router } from "expo-router";
import { Avatar, Button, Card, List, Text } from "react-native-paper";
import React, { useState } from "react";
import { useAuth } from "@/store/auth-store";
import {
	disableNearbyAlerts,
	registerForNearbyAlerts,
} from "@/services/nearby";
import { ScreenEntrance } from "@/components/screen-entrance";
import {
	CONTRIBUTION_RULES,
	contributionPoints,
	contributionSummaryFromReports,
	medalForPoints,
	nextMedalForPoints,
} from "@/services/community-reputation";
import { useReportStore } from "@/store/report-store";

export default function ProfileScreen() {
	const { user, signOut, isAnonymous } = useAuth();
	const { submitted } = useReportStore();
	const [alertMessage, setAlertMessage] = useState("");
	const [alertsLoading, setAlertsLoading] = useState(false);
	const [signingOut, setSigningOut] = useState(false);
	const contributions = contributionSummaryFromReports(submitted.length);
	const points = contributionPoints(contributions);
	const medal = medalForPoints(points);
	const nextMedal = nextMedalForPoints(points);

	async function leave() {
		// await signOut();
		//return <Redirect href="/" />;
		setSigningOut(true);
		try {
			await signOut();
			// Exit the nested tab stack in one navigation action. This prevents the
			// anonymous session created after sign-out from leaving this screen visible.
			router.replace("/login");
		} catch (cause) {
			setAlertMessage(
				cause instanceof Error ? cause.message : "Unable to sign out right now."
			);
		} finally {
			setSigningOut(false);
		}
	}

	async function enableAlerts() {
		setAlertsLoading(true);
		setAlertMessage("");
		try {
			await registerForNearbyAlerts();
			setAlertMessage(
				"Nearby safety alerts are enabled for your approximate area."
			);
		} catch (cause) {
			setAlertMessage(
				cause instanceof Error ? cause.message : "Unable to enable alerts."
			);
		} finally {
			setAlertsLoading(false);
		}
	}

	async function disableAlerts() {
		setAlertsLoading(true);
		setAlertMessage("");
		try {
			await disableNearbyAlerts();
			setAlertMessage("Nearby safety alerts are disabled on this device.");
		} catch {
			setAlertMessage("Unable to disable alerts right now.");
		} finally {
			setAlertsLoading(false);
		}
	}
	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Card>
					<Card.Content style={{ alignItems: "center", gap: 10 }}>
						<Avatar.Icon size={64} icon="account" />
						<Text variant="titleLarge">
							{user?.email ?? "Your SafeCrowd profile"}
						</Text>
						<Text>
							Sign in to protect your reports across devices and join a verified
							responder community.
						</Text>
						{isAnonymous ? (
							<Button
								mode="contained"
								onPress={() => router.push("/login?mode=upgrade")}
							>
								Create account
							</Button>
						) : (
							<>
								<Button
									mode="contained"
									loading={alertsLoading}
									disabled={alertsLoading}
									icon="bell"
									onPress={enableAlerts}
								>
									Enable nearby alerts
								</Button>
								<Button
									mode="text"
									disabled={alertsLoading}
									onPress={disableAlerts}
								>
									Disable alerts on this device
								</Button>
								{alertMessage ? <Text>{alertMessage}</Text> : null}
							</>
						)}
						<Button
							mode="outlined"
							loading={signingOut}
							disabled={signingOut}
							onPress={leave}
						>
							Sign out
						</Button>
					</Card.Content>
				</Card>
				<Card style={{ backgroundColor: "#19382E" }}>
					<Card.Content style={{ gap: 12 }}>
						<Text variant="titleLarge">Community contribution</Text>
						<View
							style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
						>
							<Avatar.Icon
								size={54}
								icon={medal?.icon ?? "medal-outline"}
								style={{ backgroundColor: medal?.color ?? "#52645B" }}
								color="#102018"
							/>
							<View style={{ flex: 1, gap: 2 }}>
								<Text variant="titleMedium">
									{medal ? `${medal.name} medal` : "No medal yet"}
								</Text>
								<Text>
									{points} contribution point{points === 1 ? "" : "s"}
								</Text>
								<Text variant="bodySmall">
									{medal?.description ??
										"Make your first verified contribution to earn a Bronze medal."}
								</Text>
							</View>
						</View>
						{nextMedal ? (
							<Text variant="bodySmall">
								{nextMedal.minPoints - points} more point
								{nextMedal.minPoints - points === 1 ? "" : "s"} to{" "}
								{nextMedal.name}.
							</Text>
						) : (
							<Text variant="bodySmall">
								You have reached the highest community medal.
							</Text>
						)}
					</Card.Content>
				</Card>
				<Card>
					<Card.Content style={{ gap: 4 }}>
						<Text variant="titleMedium">Your contributions</Text>
						<Text variant="bodySmall">
							Your submitted reports update here in real time. Other activities
							will begin counting when those features launch.
						</Text>
					</Card.Content>
					{CONTRIBUTION_RULES.map((rule) => (
						<List.Item
							key={rule.key}
							title={rule.label}
							description={`${rule.description} · ${rule.points} point${
								rule.points === 1 ? "" : "s"
							} each`}
							right={() => (
								<Text variant="titleMedium">{contributions[rule.key]}</Text>
							)}
							left={(props) => <List.Icon {...props} icon={rule.icon} />}
						/>
					))}
				</Card>
				<Card>
					<List.Item
						title="Trusted contacts"
						description="Add people you can notify safely"
						left={(props) => <List.Icon {...props} icon="account-heart" />}
					/>
					<List.Item
						title="Emergency numbers"
						description="Nigeria defaults, editable by you"
						left={(props) => <List.Icon {...props} icon="phone" />}
					/>
					<List.Item
						title="Privacy and permissions"
						description="Control location, notifications, and data"
						left={(props) => <List.Icon {...props} icon="shield-lock" />}
					/>
				</Card>
			</ScrollView>
		</ScreenEntrance>
	);
}

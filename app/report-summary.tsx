import { useEffect, useState } from "react";
import { Image, Share, ScrollView } from "react-native";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import * as ImagePicker from "expo-image-picker";
import {
	Button,
	Card,
	Chip,
	Dialog,
	Divider,
	Portal,
	Text,
} from "react-native-paper";
import { useReportStore } from "@/store/report-store";
import { useAuth } from "@/store/auth-store";
import { ScreenEntrance } from "@/components/screen-entrance";
export default function Summary() {
	const { report, setReport, submit } = useReportStore();
	const { isAnonymous, configured, user } = useAuth();
	const [isSpeaking, setIsSpeaking] = useState(false);
	const [isEvidencePromptVisible, setIsEvidencePromptVisible] = useState(false);
	const [isAccountPromptVisible, setIsAccountPromptVisible] = useState(false);
	const [isPickingEvidence, setIsPickingEvidence] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [evidenceError, setEvidenceError] = useState("");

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
	const spokenSummary = `SafeCrowd incident report. Risk level ${
		report.risk.level
	}, score ${report.risk.score} out of 100. Incident type: ${
		report.facts.incidentType
	}. Location: ${
		report.facts.locationName ?? report.location?.approximateLabel ?? "unknown"
	}. Summary: ${report.facts.summary}. Recommended action: ${
		report.guidance.emergencyMessage
	}`;
	useEffect(
		() => () => {
			void Speech.stop();
		},
		[]
	);

	async function share() {
		await Share.share({ message });
	}

	function toggleSpeech() {
		if (isSpeaking) {
			void Speech.stop();
			setIsSpeaking(false);
			return;
		}
		setIsSpeaking(true);
		Speech.speak(spokenSummary, {
			language: "en-NG",
			rate: 0.9,
			onDone: () => setIsSpeaking(false),
			onStopped: () => setIsSpeaking(false),
			onError: () => setIsSpeaking(false),
		});
	}

	async function submitReport() {
		setIsSubmitting(true);
		try {
			await submit();
			setIsEvidencePromptVisible(false);
		} catch (cause) {
			setEvidenceError(
				cause instanceof Error
					? cause.message
					: "Unable to submit your report. Please try again."
			);
			return;
		} finally {
			setIsSubmitting(false);
		}
		if (isAnonymous) {
			setIsAccountPromptVisible(true);
			return;
		} else if (user && !isAnonymous) {
			router.replace("/(tabs)");
		} else {
			router.replace("/");
		}
	}

	function maybeLater() {
		setIsAccountPromptVisible(false);
		router.replace("/");
	}

	function createAccount() {
		setIsAccountPromptVisible(false);
		router.push("/login?mode=upgrade");
	}

	function attachEvidence(asset: ImagePicker.ImagePickerAsset) {
		const type =
			asset.type === "video" || asset.mimeType?.startsWith("video/")
				? "video"
				: "image";
		setReport({
			...report!,
			evidence: [
				{
					id: `evidence_${Date.now()}`,
					uri: asset.uri,
					type,
					name:
						asset.fileName ??
						`incident-evidence.${type === "video" ? "mp4" : "jpg"}`,
				},
			],
		});
	}

	async function pickEvidence() {
		setEvidenceError("");
		setIsPickingEvidence(true);
		try {
			const permission =
				await ImagePicker.requestMediaLibraryPermissionsAsync();
			if (!permission.granted) {
				setEvidenceError(
					"Media library access is needed to attach evidence. You can still submit without it."
				);
				return;
			}
			const result = await ImagePicker.launchImageLibraryAsync({
				mediaTypes: ["images", "videos"],
				allowsMultipleSelection: false,
				quality: 1,
			});
			if (result.canceled || !result.assets[0]) return;
			attachEvidence(result.assets[0]);
		} catch {
			setEvidenceError(
				"Unable to attach that file. You can try again or submit without evidence."
			);
		} finally {
			setIsPickingEvidence(false);
		}
	}

	async function captureEvidence(mediaType: "images" | "videos") {
		setEvidenceError("");
		setIsPickingEvidence(true);
		try {
			const permission = await ImagePicker.requestCameraPermissionsAsync();
			if (!permission.granted) {
				setEvidenceError(
					"Camera access is needed to capture evidence. You can still submit without it."
				);
				return;
			}
			const result = await ImagePicker.launchCameraAsync({
				mediaTypes: [mediaType],
				quality: 1,
			});
			if (result.canceled || !result.assets[0]) return;
			attachEvidence(result.assets[0]);
		} catch {
			setEvidenceError(
				"Unable to capture media. You can try again or submit without evidence."
			);
		} finally {
			setIsPickingEvidence(false);
		}
	}

	function removeEvidence() {
		setReport({ ...report!, evidence: [] });
		setEvidenceError("");
	}
	return (
		<ScreenEntrance>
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
							responders within 2 km. They see only an approximate area until
							one accepts.
						</Text>
					</Card.Content>
				</Card>
				<Button
					mode="contained"
					icon="send"
					onPress={() => setIsEvidencePromptVisible(true)}
				>
					Submit report and alert responders
				</Button>
				<Button
					mode="outlined"
					icon={isSpeaking ? "stop-circle" : "volume-high"}
					onPress={toggleSpeech}
				>
					{isSpeaking ? "Stop listening" : "Listen to this report"}
				</Button>
				<Button mode="outlined" icon="share-variant" onPress={share}>
					Share with trusted contact
				</Button>
				<Button mode="text" onPress={() => router.back()}>
					Back to safety assessment
				</Button>
			</ScrollView>
			<Portal>
				<Dialog
					visible={isEvidencePromptVisible}
					dismissable={!isPickingEvidence}
					onDismiss={() => setIsEvidencePromptVisible(false)}
				>
					<Dialog.Title>Optional photo or video</Dialog.Title>
					<Dialog.Content>
						<Text>
							Capture or attach one image or video only if it is safe to do so.
							Do not approach an incident or record identifiable people
							unnecessarily.
						</Text>
						{report.evidence[0] ? (
							<Card style={{ marginTop: 16 }}>
								<Card.Content style={{ gap: 8 }}>
									{report.evidence[0].type === "image" && (
										<Image
											source={{ uri: report.evidence[0].uri }}
											style={{ width: "100%", height: 180, borderRadius: 8 }}
											resizeMode="cover"
										/>
									)}
									<Text variant="titleSmall">
										{report.evidence[0].type === "video"
											? "Video attached"
											: "Image attached"}
									</Text>
									<Text>{report.evidence[0].name}</Text>
									<Button mode="text" icon="close" onPress={removeEvidence}>
										Remove attachment
									</Button>
								</Card.Content>
							</Card>
						) : null}
						{evidenceError ? (
							<Text style={{ color: "#FFB4AB", marginTop: 12 }}>
								{evidenceError}
							</Text>
						) : null}
						<Button
							mode="outlined"
							icon="camera"
							style={{ marginTop: 16 }}
							disabled={isPickingEvidence}
							onPress={() => captureEvidence("images")}
						>
							{isPickingEvidence ? "Opening camera…" : "Take photo"}
						</Button>
						<Button
							mode="outlined"
							icon="video"
							style={{ marginTop: 8 }}
							disabled={isPickingEvidence}
							onPress={() => captureEvidence("videos")}
						>
							{isPickingEvidence ? "Opening camera…" : "Record video"}
						</Button>
						<Button
							mode="outlined"
							icon="image-plus"
							style={{ marginTop: 8 }}
							disabled={isPickingEvidence}
							onPress={pickEvidence}
						>
							{isPickingEvidence
								? "Opening library…"
								: report.evidence[0]
								? "Replace with library media"
								: "Choose from library"}
						</Button>
					</Dialog.Content>
					<Dialog.Actions>
						<Button
							mode="contained"
							disabled={isPickingEvidence || isSubmitting}
							onPress={submitReport}
						>
							{isSubmitting
								? "Submitting…"
								: report.evidence[0]
								? "Submit report"
								: "Skip and submit"}
						</Button>
					</Dialog.Actions>
				</Dialog>
				<Dialog visible={isAccountPromptVisible} dismissable={false}>
					<Dialog.Title>Help us keep your community safe</Dialog.Title>
					<Dialog.Content>
						<Text>
							Create an account to keep your report connected to you without
							losing the anonymous report you just submitted.
						</Text>
						<Text style={{ marginTop: 14 }}>
							• Track your reports{"\n"}• Receive updates{"\n"}• Verify nearby
							incidents{"\n"}• Build your community reputation{"\n"}• Become a
							verified community responder
						</Text>
					</Dialog.Content>
					{isAnonymous && (
						<Dialog.Actions>
							<Button onPress={maybeLater}>Maybe Later</Button>
							<Button mode="contained" onPress={createAccount}>
								Create Account
							</Button>
						</Dialog.Actions>
					)}
				</Dialog>
			</Portal>
		</ScreenEntrance>
	);
}

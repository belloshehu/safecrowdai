import { useState } from "react";
import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import {
	Button,
	Card,
	HelperText,
	SegmentedButtons,
	Text,
	TextInput,
} from "react-native-paper";
import {
	RecordingPresets,
	requestRecordingPermissionsAsync,
	setAudioModeAsync,
	useAudioPlayer,
	useAudioPlayerStatus,
	useAudioRecorder,
	useAudioRecorderState,
} from "expo-audio";
import { captureLocation } from "@/services/location";
import { analyzeIncident } from "@/services/intelligence";
import { assessRisk } from "@/services/risk-engine";
import { useReportStore } from "@/store/report-store";
import { transcribeRecording } from "@/services/transcription";

const formatTime = (milliseconds: number) =>
	`${Math.floor(milliseconds / 60000)
		.toString()
		.padStart(2, "0")}:${Math.floor((milliseconds % 60000) / 1000)
		.toString()
		.padStart(2, "0")}`;

export default function ReportScreen() {
	const [mode, setMode] = useState<"voice" | "text">("voice");
	const [text, setText] = useState("");
	const [audioUri, setAudioUri] = useState<string | undefined>();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const { setReport } = useReportStore();
	const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
	const recording = useAudioRecorderState(recorder, 250);
	const player = useAudioPlayer(audioUri);
	const playerStatus = useAudioPlayerStatus(player);
	const isPaused =
		Boolean(recording.durationMillis) && !recording.isRecording && !audioUri;

	async function startRecording() {
		setError("");
		setAudioUri(undefined);
		const permission = await requestRecordingPermissionsAsync();
		if (!permission.granted) {
			setError(
				"Microphone permission is needed to record a voice report. You can choose Type report instead."
			);
			return;
		}
		try {
			await setAudioModeAsync({
				allowsRecording: true,
				playsInSilentMode: true,
			});
			await recorder.prepareToRecordAsync();
			recorder.record();
		} catch {
			setError(
				"Unable to start recording. Please try again or choose Type report."
			);
		}
	}

	async function stopRecording() {
		try {
			await recorder.stop();
			await setAudioModeAsync({ allowsRecording: false });
			if (recorder.uri) setAudioUri(recorder.uri);
			else setError("The recording was not saved. Please try again.");
		} catch {
			setError("Unable to save this recording.");
		}
	}

	async function begin() {
		const hasInput = mode === "voice" ? Boolean(audioUri) : Boolean(text.trim());
		if (!hasInput) {
			setError(
				mode === "voice"
					? "Record a voice message before analysis."
					: "Type a message before analysis."
			);
			return;
		}
		setLoading(true);
		setError("");
		try {
			const transcript =
				mode === "voice" && audioUri
					? await transcribeRecording(audioUri)
					: text.trim();
			if (transcript.length < 12) {
				throw new Error("Please provide a little more detail so SafeCrowd can assess the report.");
			}
			if (mode === "voice") setText(transcript);
			const location = await captureLocation();
			const result = await analyzeIncident({
				transcript,
				locationLabel: location?.approximateLabel,
			});
			const risk = assessRisk(result.facts);
			setReport({
				id: `report_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
				transcript,
				facts: result.facts,
				risk,
				guidance: result.guidance,
				followUpQuestions: result.followUpQuestions,
				location,
				evidence:
					mode === "voice" && audioUri
						? [
								{
									id: "voice-report",
									uri: audioUri,
									type: "audio",
									name: "voice-report.m4a",
								},
						  ]
						: [],
				status: "draft",
				createdAt: new Date().toISOString(),
			});
			router.replace("/analysis");
		} catch (cause) {
			setError(
				cause instanceof Error ? cause.message : "Unable to analyze report."
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<ScrollView
			style={{ backgroundColor: "#000000" }}
			contentContainerStyle={{ padding: 20, gap: 16 }}
		>
			<Card>
				<Card.Content>
					<Text variant="titleMedium">Your safety comes first</Text>
					<Text>
						Keep your distance. Do not approach the crowd to record or gather
						details.
					</Text>
				</Card.Content>
			</Card>

			<Text variant="headlineSmall">Choose how to report</Text>
			<SegmentedButtons
				value={mode}
				onValueChange={(value) => {
					if (!recording.isRecording) {
						setMode(value as "voice" | "text");
						setError("");
					}
				}}
				buttons={[
					{ value: "voice", label: "Voice report", icon: "microphone" },
					{ value: "text", label: "Type report", icon: "text" },
				]}
			/>

			{mode === "voice" ? (
				<>
					<Text>
						Record what you can safely observe. SafeCrowd transcribes it securely
						when you tap Analyze.
					</Text>
					<Card>
						<Card.Content style={{ gap: 12, alignItems: "center" }}>
							<Text
								variant="displaySmall"
								style={{ color: recording.isRecording ? "#FF7B72" : undefined }}
							>
								{formatTime(recording.durationMillis)}
							</Text>
							{recording.isRecording ? (
								<Button
									mode="contained"
									buttonColor="#A83A32"
									icon="stop"
									onPress={stopRecording}
								>
									Stop recording
								</Button>
							) : isPaused ? (
								<Button
									mode="contained"
									icon="microphone"
									onPress={() => recorder.record()}
								>
									Resume recording
								</Button>
							) : (
								<Button
									mode="contained"
									icon="microphone"
									onPress={startRecording}
								>
									Start recording
								</Button>
							)}
							{recording.isRecording ? (
								<Button
									mode="text"
									icon="pause"
									onPress={() => recorder.pause()}
								>
									Pause
								</Button>
							) : null}
							{audioUri ? (
								<View style={{ gap: 8, alignItems: "center" }}>
									<Text>Voice report saved</Text>
									<Button
										mode="outlined"
										icon={playerStatus.playing ? "pause" : "play"}
										onPress={() =>
											playerStatus.playing ? player.pause() : player.play()
										}
									>
										{playerStatus.playing ? "Pause playback" : "Play recording"}
									</Button>
								</View>
							) : null}
						</Card.Content>
					</Card>
				</>
			) : (
				<>
					<Text>
						Type only what you can safely observe. Avoid naming or accusing
						anyone unless it is necessary and verified.
					</Text>
					<TextInput
						multiline
						numberOfLines={4}
						value={text}
						onChangeText={setText}
						placeholder="A crowd of about 30 people is gathering near Mile One Market..."
						mode="outlined"
						style={{ minHeight: 116, textAlignVertical: "top" }}
					/>
				</>
			)}

			<HelperText type="error" visible={!!error}>
				{error}
			</HelperText>
			<Button
				mode="contained"
				loading={loading}
				disabled={
					loading ||
					recording.isRecording ||
					(mode === "voice" ? !audioUri : !text.trim())
				}
				icon="glasses"
				onPress={begin}
			>
				Analyze safely with GPT-5.6
			</Button>
		</ScrollView>
	);
}

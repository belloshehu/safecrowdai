import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { router } from "expo-router";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import {
	Button,
	Card,
	FAB,
	HelperText,
	SegmentedButtons,
	Text,
	TextInput,
} from "react-native-paper";
import {
	ExpoSpeechRecognitionModule,
	useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { captureLocation } from "@/services/location";
import { analyzeIncident } from "@/services/intelligence";
import { assessRisk } from "@/services/risk-engine";
import { useReportStore } from "@/store/report-store";
import { useAuth } from "@/store/auth-store";
import { ScreenEntrance } from "@/components/screen-entrance";

const formatTime = (milliseconds: number) =>
	`${Math.floor(milliseconds / 60000)
		.toString()
		.padStart(2, "0")}:${Math.floor((milliseconds % 60000) / 1000)
		.toString()
		.padStart(2, "0")}`;

export default function ReportScreen() {
	const [mode, setMode] = useState<"voice" | "text">("voice");
	const [text, setText] = useState("");
	const [isListening, setIsListening] = useState(false);
	const [isStarting, setIsStarting] = useState(false);
	const [isPaused, setIsPaused] = useState(false);
	const [isReplayingVoice, setIsReplayingVoice] = useState(false);
	const [recordingDurationMillis, setRecordingDurationMillis] = useState(0);
	const [voiceSegmentUris, setVoiceSegmentUris] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const { setReport } = useReportStore();
	const { configured, loading: authLoading, user } = useAuth();
	const player = useAudioPlayer();
	const playerStatus = useAudioPlayerStatus(player);
	const finalizedTranscriptRef = useRef("");
	const stopActionRef = useRef<"pause" | "stop" | null>(null);
	const recordingStartedAtRef = useRef<number | null>(null);
	const elapsedBeforeSessionRef = useRef(0);
	const voiceSegmentUrisRef = useRef<string[]>([]);
	const replayIndexRef = useRef(0);
	const canPersistVoice = ExpoSpeechRecognitionModule.supportsRecording();

	useEffect(() => {
		return () => ExpoSpeechRecognitionModule.abort();
	}, []);

	useEffect(() => {
		if (!isListening || recordingStartedAtRef.current === null) return;
		const interval = setInterval(() => {
			setRecordingDurationMillis(
				elapsedBeforeSessionRef.current +
					(Date.now() - (recordingStartedAtRef.current ?? Date.now()))
			);
		}, 250);
		return () => clearInterval(interval);
	}, [isListening]);

	useEffect(() => {
		const subscription = player.addListener(
			"playbackStatusUpdate",
			(status) => {
				if (!status.didJustFinish) return;
				const nextIndex = replayIndexRef.current + 1;
				if (nextIndex >= voiceSegmentUrisRef.current.length) {
					setIsReplayingVoice(false);
					return;
				}
				replayIndexRef.current = nextIndex;
				player.replace(voiceSegmentUrisRef.current[nextIndex]);
				player.play();
			}
		);
		return () => subscription.remove();
	}, [player]);

	useSpeechRecognitionEvent("start", () => {
		setIsStarting(false);
		setIsListening(true);
	});
	useSpeechRecognitionEvent("end", () => {
		if (recordingStartedAtRef.current !== null) {
			elapsedBeforeSessionRef.current +=
				Date.now() - recordingStartedAtRef.current;
			recordingStartedAtRef.current = null;
			setRecordingDurationMillis(elapsedBeforeSessionRef.current);
		}
		setIsStarting(false);
		setIsListening(false);
		setIsPaused(stopActionRef.current === "pause");
		stopActionRef.current = null;
	});
	useSpeechRecognitionEvent("audioend", (event) => {
		if (!event.uri || voiceSegmentUrisRef.current.includes(event.uri)) return;
		voiceSegmentUrisRef.current = [...voiceSegmentUrisRef.current, event.uri];
		setVoiceSegmentUris(voiceSegmentUrisRef.current);
	});
	useSpeechRecognitionEvent("result", (event) => {
		const transcript = event.results[0]?.transcript?.trim();
		if (!transcript) return;

		const append = (prefix: string, value: string) =>
			prefix ? `${prefix} ${value}` : value;
		if (event.isFinal) {
			finalizedTranscriptRef.current = append(
				finalizedTranscriptRef.current,
				transcript
			);
			setText(finalizedTranscriptRef.current);
			return;
		}
		setText(append(finalizedTranscriptRef.current, transcript));
	});
	useSpeechRecognitionEvent("error", (event) => {
		if (recordingStartedAtRef.current !== null) {
			elapsedBeforeSessionRef.current +=
				Date.now() - recordingStartedAtRef.current;
			recordingStartedAtRef.current = null;
			setRecordingDurationMillis(elapsedBeforeSessionRef.current);
		}
		setIsStarting(false);
		setIsListening(false);
		setIsPaused(false);
		stopActionRef.current = null;
		if (event.error !== "aborted") {
			setError(
				event.error === "network"
					? "On-device speech recognition is unavailable for this language. Download an offline English speech model or type your report."
					: event.message ||
							"Speech recognition could not start. You can type your report instead."
			);
		}
	});

	async function startListening() {
		if (isListening || isStarting) return;
		setError("");
		player.pause();
		setIsReplayingVoice(false);
		if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
			setError(
				"Speech recognition is not available on this device. Please type your report."
			);
			return;
		}
		setIsStarting(true);
		const permission =
			await ExpoSpeechRecognitionModule.requestPermissionsAsync();
		if (!permission.granted) {
			setIsStarting(false);
			setError(
				"Microphone and speech-recognition permission are needed. You can choose Type report instead."
			);
			return;
		}
		if (!isPaused) {
			finalizedTranscriptRef.current = "";
			setText("");
			elapsedBeforeSessionRef.current = 0;
			setRecordingDurationMillis(0);
			voiceSegmentUrisRef.current = [];
			setVoiceSegmentUris([]);
		}
		setIsPaused(false);
		stopActionRef.current = null;
		recordingStartedAtRef.current = Date.now();
		ExpoSpeechRecognitionModule.start({
			lang: "en-US",
			interimResults: true,
			continuous: true,
			requiresOnDeviceRecognition: true,
			addsPunctuation: true,
			iosTaskHint: "dictation",
			contextualStrings: [
				"SafeCrowd",
				"Mile One Market",
				"mob violence",
				"emergency services",
			],
			recordingOptions: canPersistVoice ? { persist: true } : undefined,
		});
	}

	function pauseListening() {
		if (!isListening) return;
		stopActionRef.current = "pause";
		ExpoSpeechRecognitionModule.stop();
	}

	function stopListening() {
		if (isPaused) {
			setIsPaused(false);
			return;
		}
		if (!isListening) return;
		stopActionRef.current = "stop";
		ExpoSpeechRecognitionModule.stop();
	}

	function updateText(value: string) {
		finalizedTranscriptRef.current = value;
		setText(value);
	}

	function replayVoiceMessage() {
		if (!voiceSegmentUrisRef.current.length) {
			setError(
				canPersistVoice
					? "Stop the transcription before replaying the original voice message."
					: "Original voice replay is unavailable on this device."
			);
			return;
		}
		setError("");
		if (playerStatus.playing) {
			player.pause();
			setIsReplayingVoice(false);
			return;
		}
		replayIndexRef.current = 0;
		player.replace(voiceSegmentUrisRef.current[0]);
		player.play();
		setIsReplayingVoice(true);
	}

	async function begin() {
		const transcript = text.trim();
		if (!transcript) {
			setError("Speak or type a message before analysis.");
			return;
		}
		if (authLoading) {
			setError(
				"Preparing your secure report identity. Please try again in a moment."
			);
			return;
		}
		if (configured && !user) {
			setError(
				"Unable to create a secure anonymous identity. Please try again."
			);
			return;
		}
		setLoading(true);
		setError("");
		try {
			if (transcript.length < 12) {
				throw new Error(
					"Please provide a little more detail so SafeCrowd can assess the report."
				);
			}
			const location = await captureLocation();
			const result = await analyzeIncident({
				transcript,
				locationLabel: location?.approximateLabel,
			});
			const risk = assessRisk(result.facts);
			setReport({
				id: `report_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
				reporterUid: user?.uid ?? `local_${Date.now()}`,
				transcript,
				facts: result.facts,
				risk,
				guidance: result.guidance,
				followUpQuestions: result.followUpQuestions,
				location,
				evidence: [],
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
		<ScreenEntrance>
			<View style={{ flex: 1, backgroundColor: "#000000" }}>
				<ScrollView
					style={{ backgroundColor: "#000000" }}
					contentContainerStyle={{ padding: 20, paddingBottom: 104, gap: 12 }}
				>
					<Card>
						<Card.Content>
							<Text variant="titleMedium">Your safety comes first</Text>
							<Text>
								Keep your distance. Do not approach the crowd to record or
								gather details.
							</Text>
						</Card.Content>
					</Card>

					<Text variant="headlineSmall">Choose how to report</Text>
					<SegmentedButtons
						value={mode}
						onValueChange={(value) => {
							if (!isListening) {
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
								Speak only about what you can safely observe. Your words are
								transcribed live on this device. The original voice message
								stays local for replay and is never uploaded.
							</Text>
							<Card>
								<Card.Content style={{ gap: 12 }}>
									<Text
										variant="displaySmall"
										style={{ color: isListening ? "#FF7B72" : undefined }}
									>
										{formatTime(recordingDurationMillis)}
									</Text>
									{isListening || isStarting ? (
										<Button
											mode="contained"
											icon="pause"
											disabled={isStarting}
											onPress={pauseListening}
										>
											{isStarting
												? "Starting transcription…"
												: "Pause transcription"}
										</Button>
									) : (
										<Button
											mode="contained"
											icon={isPaused ? "play" : "microphone"}
											onPress={startListening}
										>
											{isPaused
												? "Resume transcription"
												: "Start live transcription"}
										</Button>
									)}
									{(isListening || isPaused) && (
										<Button mode="outlined" icon="stop" onPress={stopListening}>
											Stop transcription
										</Button>
									)}
									{voiceSegmentUris.length > 0 && (
										<Button
											mode="outlined"
											icon={isReplayingVoice ? "pause-circle" : "play-circle"}
											onPress={replayVoiceMessage}
										>
											{isReplayingVoice
												? "Pause voice replay"
												: "Replay voice message"}
										</Button>
									)}
									<Text variant="labelLarge">
										{isStarting
											? "Requesting access to start transcription…"
											: isListening
											? "Listening — your transcript appears below"
											: isPaused
											? "Paused — resume when it is safe to continue"
											: text
											? "Stopped — review, replay the original voice message, or edit the transcript"
											: "Your transcript stays on this device until you analyze it"}
									</Text>
									<TextInput
										multiline
										numberOfLines={4}
										value={text}
										onChangeText={updateText}
										editable={!isListening && !isStarting}
										placeholder="Live transcription will appear here…"
										mode="outlined"
										left={<TextInput.Icon icon="microphone-message" />}
										returnKeyType="done"
										onSubmitEditing={begin}
										blurOnSubmit
										style={{ minHeight: 116, textAlignVertical: "top" }}
									/>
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
								onChangeText={updateText}
								placeholder="A crowd of about 30 people is gathering near Mile One Market..."
								mode="outlined"
								left={<TextInput.Icon icon="text-box-edit-outline" />}
								returnKeyType="done"
								onSubmitEditing={begin}
								blurOnSubmit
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
						disabled={loading || isListening || isStarting || !text.trim()}
						icon="glasses"
						onPress={begin}
					>
						{loading
							? "Analyzing with GPT-5.6…"
							: "Analyze safely with GPT-5.6"}
					</Button>
				</ScrollView>
				{/* <FAB
				icon={user ? "view-dashboard" : "login"}
				label={user ? "Open community" : "Sign in"}
				style={{ position: "absolute", right: 16, bottom: 16 }}
				onPress={() => router.push(user ? "/(tabs)" : "/login")}
			/> */}
			</View>
		</ScreenEntrance>
	);
}

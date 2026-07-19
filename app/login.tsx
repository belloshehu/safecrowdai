import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { useAuth } from "@/store/auth-store";

export default function LoginScreen() {
	const { mode } = useLocalSearchParams<{ mode?: string }>();
	const { configured, isAnonymous, signIn, signUp, user } = useAuth();
	const isUpgrade = mode === "upgrade" && isAnonymous;
	const [isSignUp, setIsSignUp] = useState(isUpgrade);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		setIsSignUp(isUpgrade);
	}, [isUpgrade]);

	if (user && !user.isAnonymous) {
		router.replace("/(tabs)");
		return null;
	}

	async function submit() {
		if (!email.includes("@") || password.length < 6) {
			setError("Enter a valid email address and a password with at least 6 characters.");
			return;
		}
		setLoading(true);
		setError("");
		try {
			if (isSignUp) await signUp(email, password);
			else await signIn(email, password);
			router.replace("/(tabs)");
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message.replace("Firebase: ", "")
					: "Unable to update your account."
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === "ios" ? "padding" : undefined}
			style={{ flex: 1, justifyContent: "center", backgroundColor: "#000000", padding: 20 }}
		>
			<View style={{ gap: 18 }}>
				<Text variant="displaySmall">SafeCrowd AI</Text>
				<Text variant="bodyLarge">
					{isUpgrade
						? "Create an account to keep this report history, your updates, and your community reputation."
						: "Sign in to access your safety community, alerts, and private reports."}
				</Text>
				<Card>
					<Card.Content style={{ gap: 14 }}>
						<Text variant="headlineSmall">
							{isSignUp ? "Create your account" : "Welcome back"}
						</Text>
						{!configured ? (
							<HelperText type="error" visible>
								Firebase Authentication needs configuration before login can be used.
							</HelperText>
						) : null}
						<TextInput
							autoCapitalize="none"
							autoComplete="email"
							keyboardType="email-address"
							label="Email address"
							mode="outlined"
							value={email}
							onChangeText={setEmail}
						/>
						<TextInput
							autoCapitalize="none"
							autoComplete="password"
							secureTextEntry
							label="Password"
							mode="outlined"
							value={password}
							onChangeText={setPassword}
						/>
						<HelperText type="error" visible={Boolean(error)}>
							{error}
						</HelperText>
						<Button
							mode="contained"
							disabled={!configured || loading}
							loading={loading}
							onPress={submit}
						>
							{isSignUp ? "Create account" : "Sign in"}
						</Button>
						{!isUpgrade && (
							<Button
								mode="text"
								disabled={loading}
								onPress={() => {
									setIsSignUp((value) => !value);
									setError("");
								}}
							>
								{isSignUp
									? "Already have an account? Sign in"
									: "New to SafeCrowd? Create an account"}
							</Button>
						)}
					</Card.Content>
				</Card>
				<Text variant="bodySmall">
					SafeCrowd is not an emergency-dispatch service. Call emergency services when there is immediate danger.
				</Text>
			</View>
		</KeyboardAvoidingView>
	);
}

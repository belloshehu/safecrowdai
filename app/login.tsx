import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import {
	Button,
	Card,
	HelperText,
	IconButton,
	Text,
	TextInput,
} from "react-native-paper";
import { useAuth } from "@/store/auth-store";
import { BrandHomeLink } from "@/components/brand-home-link";
import { ScreenEntrance } from "@/components/screen-entrance";

export default function LoginScreen() {
	const { mode } = useLocalSearchParams<{ mode?: string }>();
	const { configured, isAnonymous, signIn, signUp, user } = useAuth();
	const isUpgrade = mode === "upgrade" && isAnonymous;
	const [isSignUp, setIsSignUp] = useState(isUpgrade);
	const [fullName, setFullName] = useState("");
	const [phoneNumber, setPhoneNumber] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const phoneInput = useRef<{ focus: () => void }>(null);
	const emailInput = useRef<{ focus: () => void }>(null);
	const passwordInput = useRef<{ focus: () => void }>(null);

	useEffect(() => {
		setIsSignUp(isUpgrade);
	}, [isUpgrade]);

	useEffect(() => {
		if (user && !user.isAnonymous) {
			router.replace("/(tabs)");
		}
	}, [user]);

	if (user && !user.isAnonymous) {
		return <Redirect href={"/(tabs)"} />;
	}

	async function submit() {
		if (!email.includes("@") || password.length < 6) {
			setError(
				"Enter a valid email address and a password with at least 6 characters."
			);
			return;
		}
		if (
			isSignUp &&
			(fullName.trim().length < 2 ||
				!/^\+?[0-9\s()-]{7,20}$/.test(phoneNumber.trim()))
		) {
			setError("Enter your full name and a valid phone number.");
			return;
		}
		setLoading(true);
		setError("");
		try {
			if (isSignUp) await signUp(email, password, fullName);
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
		<ScreenEntrance>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={{
					flex: 1,
					justifyContent: "center",
					backgroundColor: "#000000",
					padding: 20,
				}}
			>
				<View style={{ gap: 18 }}>
					<View>
						<IconButton
							icon={"arrow-left"}
							onPress={() => router.navigate("/")}
							mode="outlined"
						/>
						<BrandHomeLink label="SafeCrowd AI" variant="displaySmall" />
					</View>
					<Text variant="bodyLarge">
						{isUpgrade
							? "Create an account to keep this report history, your updates, and your community reputation."
							: "Sign in to access your safety community, alerts, and private reports."}
					</Text>
					<Card>
						<Card.Content style={{ gap: 14, backgroundColor: "#000" }}>
							<Text variant="titleLarge">
								{isSignUp ? "Create your account" : "Welcome back"}
							</Text>
							{!configured ? (
								<HelperText type="error" visible>
									Firebase Authentication needs configuration before login can
									be used.
								</HelperText>
							) : null}
							{isSignUp ? (
								<>
									<TextInput
										autoCapitalize="words"
										autoComplete="name"
										label="Full name"
										mode="outlined"
										left={<TextInput.Icon icon="account-outline" />}
										returnKeyType="next"
										onSubmitEditing={() => phoneInput.current?.focus()}
										value={fullName}
										onChangeText={setFullName}
									/>
									<TextInput
										autoComplete="tel"
										keyboardType="phone-pad"
										label="Phone number"
										mode="outlined"
										left={<TextInput.Icon icon="phone-outline" />}
										ref={(input: { focus: () => void } | null) => {
											phoneInput.current = input;
										}}
										returnKeyType="next"
										onSubmitEditing={() => emailInput.current?.focus()}
										placeholder="+234 801 234 5678"
										value={phoneNumber}
										onChangeText={setPhoneNumber}
									/>
									{/* <HelperText type="info" visible>
										Your phone number is not used for sign-in until phone
										verification is enabled.
									</HelperText> */}
								</>
							) : null}
							<TextInput
								autoCapitalize="none"
								autoComplete="email"
								keyboardType="email-address"
								label="Email address"
								mode="outlined"
								left={<TextInput.Icon icon="email-outline" />}
								ref={(input: { focus: () => void } | null) => {
									emailInput.current = input;
								}}
								returnKeyType="next"
								onSubmitEditing={() => passwordInput.current?.focus()}
								value={email}
								onChangeText={setEmail}
							/>
							<TextInput
								autoCapitalize="none"
								autoComplete="password"
								secureTextEntry
								label="Password"
								mode="outlined"
								left={<TextInput.Icon icon="lock-outline" />}
								ref={(input: { focus: () => void } | null) => {
									passwordInput.current = input;
								}}
								returnKeyType="done"
								onSubmitEditing={submit}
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
							<Button
								mode="text"
								disabled={loading}
								onPress={() => {
									setError("");
									if (isSignUp) {
										router.replace("/login");
										return;
									}
									setIsSignUp(true);
								}}
							>
								{isSignUp
									? "Already have an account? Sign in"
									: "New to SafeCrowd? Create an account"}
							</Button>
						</Card.Content>
					</Card>
					<Text variant="bodySmall">
						SafeCrowd is not an emergency-dispatch service. Call emergency
						services when there is immediate danger.
					</Text>
				</View>
			</KeyboardAvoidingView>
		</ScreenEntrance>
	);
}

import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import {
	Manrope_400Regular,
	Manrope_500Medium,
	Manrope_600SemiBold,
	Manrope_700Bold,
	Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaperProvider, MD3DarkTheme } from "react-native-paper";
import { ReportProvider } from "@/store/report-store";
import { AuthProvider } from "@/store/auth-store";
import { PushNotificationHandler } from "@/components/push-notification-handler";
import AuthInitializer from "@/components/auth-initializer";
const queryClient = new QueryClient();
const theme = {
	...MD3DarkTheme,
	fonts: {
		...MD3DarkTheme.fonts,
		displayLarge: {
			...MD3DarkTheme.fonts.displayLarge,
			fontFamily: "Manrope_800ExtraBold",
		},
		displayMedium: {
			...MD3DarkTheme.fonts.displayMedium,
			fontFamily: "Manrope_800ExtraBold",
		},
		displaySmall: {
			...MD3DarkTheme.fonts.displaySmall,
			fontFamily: "Manrope_700Bold",
		},
		headlineLarge: {
			...MD3DarkTheme.fonts.headlineLarge,
			fontFamily: "Manrope_700Bold",
		},
		headlineMedium: {
			...MD3DarkTheme.fonts.headlineMedium,
			fontFamily: "Manrope_700Bold",
		},
		headlineSmall: {
			...MD3DarkTheme.fonts.headlineSmall,
			fontFamily: "Manrope_700Bold",
		},
		titleLarge: {
			...MD3DarkTheme.fonts.titleLarge,
			fontFamily: "Manrope_600SemiBold",
		},
		titleMedium: {
			...MD3DarkTheme.fonts.titleMedium,
			fontFamily: "Manrope_600SemiBold",
		},
		titleSmall: {
			...MD3DarkTheme.fonts.titleSmall,
			fontFamily: "Manrope_600SemiBold",
		},
		bodyLarge: {
			...MD3DarkTheme.fonts.bodyLarge,
			fontFamily: "Manrope_400Regular",
		},
		bodyMedium: {
			...MD3DarkTheme.fonts.bodyMedium,
			fontFamily: "Manrope_400Regular",
		},
		bodySmall: {
			...MD3DarkTheme.fonts.bodySmall,
			fontFamily: "Manrope_400Regular",
		},
		labelLarge: {
			...MD3DarkTheme.fonts.labelLarge,
			fontFamily: "Manrope_600SemiBold",
		},
		labelMedium: {
			...MD3DarkTheme.fonts.labelMedium,
			fontFamily: "Manrope_500Medium",
		},
		labelSmall: {
			...MD3DarkTheme.fonts.labelSmall,
			fontFamily: "Manrope_500Medium",
		},
	},
	colors: {
		...MD3DarkTheme.colors,
		primary: "#70E0B5",
		onPrimary: "#003826",
		secondary: "#FFB4AB",
		background: "#000000",
		onBackground: "#FFFFFF",
		surface: "#121614",
		onSurface: "#FFFFFF",
		surfaceVariant: "#1A211E",
		onSurfaceVariant: "#D3DDD7",
		outline: "#83918B",
	},
};
export default function Layout() {
	const [fontsLoaded, fontError] = useFonts({
		Manrope_400Regular,
		Manrope_500Medium,
		Manrope_600SemiBold,
		Manrope_700Bold,
		Manrope_800ExtraBold,
	});

	if (!fontsLoaded && !fontError) return null;

	return (
		<QueryClientProvider client={queryClient}>
			<PaperProvider theme={theme}>
				<AuthProvider>
					<ReportProvider>
						<PushNotificationHandler />
						<AuthInitializer />
						<Stack
							screenOptions={{
								animation: "fade_from_bottom",
								headerStyle: { backgroundColor: "#000000" },
								headerTintColor: "#FFFFFF",
								contentStyle: { backgroundColor: "#000000" },
							}}
							initialRouteName="index"
						>
							<Stack.Screen name="index" options={{ headerShown: false }} />
							<Stack.Screen
								name="report"
								options={{ title: "Safety report" }}
							/>
							<Stack.Screen
								name="my-reports"
								options={{ title: "My reports" }}
							/>
							<Stack.Screen
								name="report-details"
								options={{ title: "Report details" }}
							/>
							<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
							<Stack.Screen
								name="login"
								options={{ title: "Sign in", headerShown: false }}
							/>

							<Stack.Screen
								name="analysis"
								options={{ title: "Safety assessment" }}
							/>
							<Stack.Screen
								name="follow-up"
								options={{ title: "Important question" }}
							/>
							<Stack.Screen
								name="report-summary"
								options={{ title: "Incident report" }}
							/>
							<Stack.Screen name="community" options={{ title: "Community" }} />
						</Stack>
					</ReportProvider>
				</AuthProvider>
			</PaperProvider>
		</QueryClientProvider>
	);
}

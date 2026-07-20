import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaperProvider, MD3DarkTheme } from "react-native-paper";
import { ReportProvider } from "@/store/report-store";
import { AuthProvider } from "@/store/auth-store";
import { PushNotificationHandler } from "@/components/push-notification-handler";
const queryClient = new QueryClient();
const theme = {
	...MD3DarkTheme,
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
	return (
		<QueryClientProvider client={queryClient}>
			<PaperProvider theme={theme}>
				<AuthProvider>
					<ReportProvider>
						<PushNotificationHandler />
						<Stack
							screenOptions={{
								animation: "fade_from_bottom",
								headerStyle: { backgroundColor: "#000000" },
								headerTintColor: "#FFFFFF",
								contentStyle: { backgroundColor: "#000000" },
							}}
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
						</Stack>
					</ReportProvider>
				</AuthProvider>
			</PaperProvider>
		</QueryClientProvider>
	);
}

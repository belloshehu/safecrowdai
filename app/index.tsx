import { useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	ImageBackground,
	ScrollView,
	View,
	useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { Avatar, Button, Text } from "react-native-paper";
import { BrandHomeLink } from "@/components/brand-home-link";
import { ScreenEntrance } from "@/components/screen-entrance";
import { useAuth } from "@/store/auth-store";

const slides = [
	{
		icon: "shield-alert",
		title: "Report safely, early",
		body: "Share what you can safely observe. SafeCrowd helps turn your report into clear next steps.",
		image: require("../assets/images/safecrowd-carousel1.jpg"),
	},
	{
		icon: "map-marker-radius",
		title: "Protect your privacy",
		body: "Only an approximate area is used to match urgent safety reports with nearby responders.",
		image: require("../assets/images/safecrowd-carousel2.jpg"),
	},
	{
		icon: "account-group",
		title: "Strengthen your community",
		body: "Create an account to follow reports, receive updates, and become a verified responder.",
		image: require("../assets/images/safecrowd-carousel3.jpg"),
	},
] as const;

export default function WelcomeScreen() {
	const { width } = useWindowDimensions();
	const scrollView = useRef<ScrollView>(null);
	const [activeSlide, setActiveSlide] = useState(0);
	const { loading, user, isSigningOut } = useAuth();

	useEffect(() => {
		if (!loading && !isSigningOut && user && !user.isAnonymous) {
			router.replace("/(tabs)");
		}
	}, [isSigningOut, loading, user]);

	useEffect(() => {
		const interval = setInterval(() => {
			setActiveSlide((current) => {
				const next = (current + 1) % slides.length;
				scrollView.current?.scrollTo({ x: next * width, animated: true });
				return next;
			});
		}, 4500);
		return () => clearInterval(interval);
	}, [width]);

	if (loading) {
		return (
			<View
				style={{
					flex: 1,
					alignItems: "center",
					justifyContent: "center",
					backgroundColor: "#000000",
				}}
			>
				<ActivityIndicator />
			</View>
		);
	}

	return (
		<ScreenEntrance>
			<View
				style={{ flex: 1, backgroundColor: "#000000", paddingVertical: 28 }}
			>
				<View style={{ paddingHorizontal: 24, gap: 8, marginTop: 20 }}>
					<BrandHomeLink />
					<Text variant="bodyLarge" style={{ color: "#B9C9C1" }}>
						See something escalating? Your safety comes first.
					</Text>
				</View>

				<ScrollView
					ref={scrollView}
					horizontal
					pagingEnabled
					showsHorizontalScrollIndicator={false}
					onMomentumScrollEnd={(event) => {
						setActiveSlide(
							Math.round(event.nativeEvent.contentOffset.x / width)
						);
					}}
					style={{ flexGrow: 0, marginTop: 34 }}
				>
					{slides.map((slide) => (
						<View key={slide.title} style={{ width, paddingHorizontal: 24 }}>
							<ImageBackground
								source={slide.image}
								style={{
									minHeight: 280,
									justifyContent: "center",
									alignItems: "flex-start",
									gap: 22,
									padding: 28,
									borderRadius: 28,
									overflow: "hidden",
								}}
								imageStyle={{ borderRadius: 28 }}
							>
								<View
									style={{
										...{ position: "absolute", inset: 0 },
										backgroundColor: "rgba(0, 30, 20, 0.8)",
									}}
								/>
								<Avatar.Icon
									size={72}
									icon={slide.icon}
									style={{ backgroundColor: "#70E0B5" }}
									color="#003826"
								/>
								<Text variant="headlineSmall" style={{ fontWeight: "700" }}>
									{slide.title}
								</Text>
								<Text variant="bodyLarge">{slide.body}</Text>
							</ImageBackground>
						</View>
					))}
				</ScrollView>

				<View
					style={{
						flexDirection: "row",
						justifyContent: "center",
						gap: 8,
						marginTop: 20,
					}}
				>
					{slides.map((slide, index) => (
						<View
							key={slide.title}
							style={{
								width: index === activeSlide ? 24 : 8,
								height: 8,
								borderRadius: 8,
								backgroundColor: index === activeSlide ? "#70E0B5" : "#52645B",
							}}
						/>
					))}
				</View>

				<View style={{ paddingHorizontal: 24, gap: 12, marginTop: "auto" }}>
					<Button
						mode="contained"
						icon="plus-circle"
						onPress={() => router.push("/report")}
					>
						Start a safety report
					</Button>
					<Button
						mode="elevated"
						icon="login"
						onPress={() => router.push("/login")}
					>
						Sign in or create an account
					</Button>
					<Button
						mode="elevated"
						icon="account-group"
						onPress={() => router.push("/community")}
					>
						View community
					</Button>
					<Button
						mode="elevated"
						icon="file-document-outline"
						onPress={() => router.push("/my-reports")}
					>
						View my submitted reports
					</Button>
				</View>
			</View>
		</ScreenEntrance>
	);
}

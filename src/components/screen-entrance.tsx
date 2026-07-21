import { useCallback, useRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";
import { useFocusEffect } from "expo-router";

export function ScreenEntrance({
	children,
	delay = 0,
}: {
	children: ReactNode;
	delay?: number;
}) {
	const opacity = useRef(new Animated.Value(0)).current;
	const translateY = useRef(new Animated.Value(18)).current;

	useFocusEffect(
		useCallback(() => {
			let active = true;
			let animation: Animated.CompositeAnimation | undefined;
			void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
				if (!active) return;
				if (reduceMotion) {
					opacity.setValue(1);
					translateY.setValue(0);
					return;
				}
				opacity.setValue(0);
				translateY.setValue(18);
				animation = Animated.parallel([
					Animated.timing(opacity, {
						toValue: 1,
						duration: 280,
						delay,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true,
					}),
					Animated.timing(translateY, {
						toValue: 0,
						duration: 360,
						delay,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true,
					}),
				]);
				animation.start();
			});
			return () => {
				active = false;
				animation?.stop();
			};
		}, [delay, opacity, translateY])
	);

	return (
		<Animated.View style={{ flex: 1, opacity, transform: [{ translateY }] }}>
			{children}
		</Animated.View>
	);
}

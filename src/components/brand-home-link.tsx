import { Link } from "expo-router";
import { Text } from "react-native-paper";

type BrandHomeLinkProps = {
	label?: string;
	variant?: "headlineMedium" | "displaySmall";
};

export function BrandHomeLink({
	label = "SafeCrowd",
	variant = "headlineMedium",
}: BrandHomeLinkProps) {
	return (
		<Link href="/" asChild>
			<Text variant={variant} style={{ fontWeight: "800" }}>
				{label}
			</Text>
		</Link>
	);
}

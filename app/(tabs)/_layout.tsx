import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import type { SFSymbol } from "sf-symbols-typescript";

function TabItem({
	name,
	label,
	icon,
	selectedIcon,
}: {
	name: string;
	label: string;
	icon: SFSymbol;
	selectedIcon: SFSymbol;
}) {
	return (
		<NativeTabs.Trigger name={name}>
			<Label>{label}</Label>
			<Icon sf={{ default: icon, selected: selectedIcon }} />
		</NativeTabs.Trigger>
	);
}

export default function TabLayout() {
	return (
		<NativeTabs
			backgroundColor={null}
			blurEffect="systemChromeMaterialDark"
			tintColor="#70E0B5"
			iconColor={{ default: "#AAB9B1", selected: "#70E0B5" }}
			labelStyle={{
				default: { color: "#AAB9B1", fontSize: 11 },
				selected: { color: "#70E0B5", fontSize: 11, fontWeight: "700" },
			}}
			minimizeBehavior="onScrollDown"
			shadowColor="#000000"
		>
			<TabItem
				name="index"
				label="Home"
				icon="house"
				selectedIcon="house.fill"
			/>
			<TabItem
				name="community"
				label="Community"
				icon="person.3"
				selectedIcon="person.3.fill"
			/>
			<TabItem
				name="alerts"
				label="Alerts"
				icon="bell"
				selectedIcon="bell.fill"
			/>
			<TabItem
				name="profile"
				label="Profile"
				icon="person.crop.circle"
				selectedIcon="person.crop.circle.fill"
			/>
		</NativeTabs>
	);
}

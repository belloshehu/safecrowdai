import { useEffect, useState } from "react";
import { ActivityIndicator, Image, View } from "react-native";
import { getDownloadURL, ref as storageRef } from "firebase/storage";
// import { VideoView, useVideoPlayer } from "expo-video";
import { Card, Text } from "react-native-paper";
import { firebaseStorage } from "@/services/firebase";

type DetailEvidence = {
	id: string;
	name: string;
	type: "image" | "video" | "audio";
	uri?: string;
	storagePath?: string;
};

type ResolvedEvidence = DetailEvidence & { source?: string; error?: string };

// function EvidenceVideo({ source }: { source: string }) {
// 	const player = useVideoPlayer(source, (videoPlayer) => {
// 		videoPlayer.pause();
// 	});
// 	return (
// 		<VideoView
// 			player={player}
// 			nativeControls
// 			contentFit="contain"
// 			style={{
// 				width: "100%",
// 				height: 220,
// 				borderRadius: 12,
// 				backgroundColor: "#000000",
// 			}}
// 		/>
// 	);
// }

export function ReportEvidenceGallery({
	evidence,
}: {
	evidence: DetailEvidence[];
}) {
	const [resolvedEvidence, setResolvedEvidence] = useState<ResolvedEvidence[]>(
		[]
	);

	useEffect(() => {
		let active = true;
		void Promise.all(
			evidence
				.filter((item) => item.type === "image" || item.type === "video")
				.map(async (item): Promise<ResolvedEvidence> => {
					if (item.uri) return { ...item, source: item.uri };
					if (!item.storagePath || !firebaseStorage)
						return { ...item, error: "Attachment is unavailable." };
					try {
						return {
							...item,
							source: await getDownloadURL(
								storageRef(firebaseStorage, item.storagePath)
							),
						};
					} catch {
						return {
							...item,
							error: "Unable to load this private attachment.",
						};
					}
				})
		).then((items) => {
			if (active) setResolvedEvidence(items);
		});
		return () => {
			active = false;
		};
	}, [evidence]);

	const mediaCount = evidence.filter(
		(item) => item.type === "image" || item.type === "video"
	).length;
	if (!mediaCount) return null;

	return (
		<Card>
			<Card.Content style={{ gap: 12 }}>
				<Text variant="titleMedium">Private attachments</Text>
				<Text variant="bodySmall">
					These images and videos are visible only in your private report
					history.
				</Text>
				{resolvedEvidence.length === 0 ? (
					<View style={{ alignItems: "center", paddingVertical: 20 }}>
						<ActivityIndicator />
					</View>
				) : (
					resolvedEvidence.map((item) => (
						<View key={item.id} style={{ gap: 6 }}>
							{item.source && item.type === "image" ? (
								<Image
									source={{ uri: item.source }}
									resizeMode="cover"
									style={{
										width: "100%",
										height: 220,
										borderRadius: 12,
										backgroundColor: "#1A211E",
									}}
								/>
							) : null}
							{item.source && item.type === "video" ? (
								// <EvidenceVideo source={item.source} />
								<Text>Video is not supported.</Text>
							) : null}
							<Text variant="bodySmall">{item.name}</Text>
							{item.error ? (
								<Text style={{ color: "#FFB4AB" }}>{item.error}</Text>
							) : null}
						</View>
					))
				)}
			</Card.Content>
		</Card>
	);
}

import { useState } from "react";
import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Text } from "react-native-paper";
import { useReportStore } from "@/store/report-store";
import { ScreenEntrance } from "@/components/screen-entrance";
export default function FollowUp() {
	const { report } = useReportStore();
	const [index, setIndex] = useState(0);
	if (!report) {
		router.replace("/");
		return null;
	}
	const questions = report.followUpQuestions;
	const question = questions[index];
	function next() {
		if (index + 1 >= questions.length) router.replace("/report-summary");
		else setIndex(index + 1);
	}
	return (
		<ScreenEntrance>
			<ScrollView
				style={{ backgroundColor: "#000000" }}
				contentContainerStyle={{ padding: 20, gap: 16 }}
			>
				<Text variant="labelLarge">
					IMPORTANT SAFETY QUESTION {index + 1} OF {questions.length}
				</Text>
				<Card>
					<Card.Content style={{ gap: 12 }}>
						<Text variant="headlineSmall">{question.question}</Text>
						<Text>{question.reason}</Text>
					</Card.Content>
				</Card>
				<Button mode="contained" onPress={next}>
					Yes
				</Button>
				<Button mode="outlined" onPress={next}>
					No
				</Button>
				<Button mode="text" onPress={next}>
					I don’t know / Skip
				</Button>
				<Text>
					Only answer if you can do so safely. Never approach an incident to
					find out.
				</Text>
			</ScrollView>
		</ScreenEntrance>
	);
}

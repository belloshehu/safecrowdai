import { z } from "zod";
import {
	IncidentFactsSchema,
	FollowUpQuestionSchema,
	SafetyGuidanceSchema,
} from "@/types/domain";
import { mockAnalyze } from "./mock-intelligence";

const ResponseSchema = z.object({
	facts: IncidentFactsSchema,
	followUpQuestions: z.array(FollowUpQuestionSchema).max(3),
	guidance: SafetyGuidanceSchema,
});
export async function analyzeIncident(input: {
	transcript: string;
	locationLabel?: string;
}): Promise<z.infer<typeof ResponseSchema>> {
	const endpoint = process.env.EXPO_PUBLIC_INTELLIGENCE_ENDPOINT;
	if (!endpoint) return mockAnalyze(input.transcript);
	const response = await fetch(endpoint, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(input),
	});
	if (!response.ok)
		throw new Error("SafeCrowd intelligence is temporarily unavailable.");
	return ResponseSchema.parse(await response.json());
}

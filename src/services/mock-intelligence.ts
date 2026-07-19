import type {
	IncidentFacts,
	FollowUpQuestion,
	SafetyGuidance,
} from "@/types/domain";

const baseGuidance: SafetyGuidance = {
	headline: "Keep yourself safe first",
	steps: [
		"Move to a safe distance and stay near a public, well-lit place.",
		"Do not confront, accuse, or physically intervene.",
		"Call emergency services if there is immediate danger.",
		"Observe only details you can see safely.",
	],
	emergencyMessage:
		"If anyone is in immediate danger, contact emergency services now.",
};
export const mockAnalyze = (
	transcript: string
): {
	facts: IncidentFacts;
	followUpQuestions: FollowUpQuestion[];
	guidance: SafetyGuidance;
} => {
	const text = transcript.toLowerCase();
	const crowd = text.match(/\b(\d+)\s+(people|persons|men|women)\b/)?.[1];
	const active = /(beat|beating|attack|violence|hit)/.test(text);
	const weapon = /(weapon|knife|gun|stick|machete)/.test(text);
	const fire = /(fire|burn|burning)/.test(text);
	const medical = /(bleed|injur|unconscious)/.test(text);
	const facts: IncidentFacts = {
		incidentType: active
			? "Suspected mob violence"
			: "Potential crowd escalation",
		summary: active
			? "A crowd is reportedly escalating around a person and physical harm may be occurring."
			: "A crowd is reportedly gathering around a person.",
		locationName: text.includes("mile one") ? "Mile One Market" : null,
		crowdSize: crowd ? Number(crowd) : null,
		victims: 1,
		weapons: weapon ? ["Reported weapon"] : [],
		fire,
		medicalEmergency: medical,
		childrenInvolved: /child|children/.test(text),
		threats: /(threat|kill)/.test(text),
		activeViolence: active,
		policeRecommended: active || weapon || fire,
		confidence: 0.72,
		unknownFacts: [],
	};
	const questions: FollowUpQuestion[] = [];
	if (!weapon)
		questions.push({
			id: "weapons",
			question: "Can you safely tell whether anyone has a weapon?",
			reason: "Weapons can change the urgency of the response.",
		});
	if (!medical)
		questions.push({
			id: "injury",
			question: "Does anyone appear seriously injured or unconscious?",
			reason: "This helps determine whether medical help is needed.",
		});
	if (!fire)
		questions.push({
			id: "fire",
			question:
				"Is there any fire, burning, or immediate danger to nearby people?",
			reason: "Fire creates an urgent life-safety risk.",
		});
	return {
		facts,
		followUpQuestions: questions.slice(0, 3),
		guidance: baseGuidance,
	};
};

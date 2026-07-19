import OpenAI from "openai";
import { IntelligenceSchema, type Intelligence } from "./schema.js";
const instructions = `You are SafeCrowd, a cautious community-safety assistant. Analyze witness reports of possible crowd violence. Never state accusations as fact. Prioritize witness safety: never encourage confrontation, pursuit, or evidence gathering that increases risk. Ask at most three questions only when answers could change immediate safety guidance. Return only JSON matching the schema.`;
const schema = {
	type: "object",
	properties: {
		facts: {
			type: "object",
			additionalProperties: false,
			properties: {
				incidentType: { type: "string" },
				summary: { type: "string" },
				locationName: { anyOf: [{ type: "string" }, { type: "null" }] },
				crowdSize: { anyOf: [{ type: "integer" }, { type: "null" }] },
				victims: { type: "integer" },
				weapons: { type: "array", items: { type: "string" } },
				fire: { type: "boolean" },
				medicalEmergency: { type: "boolean" },
				childrenInvolved: { type: "boolean" },
				threats: { type: "boolean" },
				activeViolence: { type: "boolean" },
				policeRecommended: { type: "boolean" },
				confidence: { type: "number" },
				unknownFacts: { type: "array", items: { type: "string" } },
			},
			required: [
				"incidentType",
				"summary",
				"locationName",
				"crowdSize",
				"victims",
				"weapons",
				"fire",
				"medicalEmergency",
				"childrenInvolved",
				"threats",
				"activeViolence",
				"policeRecommended",
				"confidence",
				"unknownFacts",
			],
		},
		followUpQuestions: {
			type: "array",
			maxItems: 3,
			items: {
				type: "object",
				additionalProperties: false,
				properties: {
					id: { type: "string" },
					question: { type: "string" },
					reason: { type: "string" },
				},
				required: ["id", "question", "reason"],
			},
		},
		guidance: {
			type: "object",
			additionalProperties: false,
			properties: {
				headline: { type: "string" },
				steps: { type: "array", items: { type: "string" } },
				emergencyMessage: { type: "string" },
			},
			required: ["headline", "steps", "emergencyMessage"],
		},
	},
	required: ["facts", "followUpQuestions", "guidance"],
	additionalProperties: false,
} as const;
export async function analyzeWithGPT(input: {
	transcript: string;
	locationLabel?: string;
}): Promise<Intelligence> {
	const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
	const response = await client.responses.create({
		model: "gpt-5.6",
		instructions,
		input: `Witness statement: ${input.transcript}\nApproximate location: ${
			input.locationLabel ?? "not available"
		}`,
		text: {
			format: {
				type: "json_schema",
				name: "safecrowd_intelligence",
				strict: true,
				schema,
			},
		},
	});
	return IntelligenceSchema.parse(JSON.parse(response.output_text));
}

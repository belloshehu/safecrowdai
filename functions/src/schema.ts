import { z } from "zod";
export const FactsSchema = z.object({
	incidentType: z.string(),
	summary: z.string(),
	locationName: z.string().nullable(),
	crowdSize: z.number().int().nonnegative().nullable(),
	victims: z.number().int().nonnegative(),
	weapons: z.array(z.string()),
	fire: z.boolean(),
	medicalEmergency: z.boolean(),
	childrenInvolved: z.boolean(),
	threats: z.boolean(),
	activeViolence: z.boolean(),
	policeRecommended: z.boolean(),
	confidence: z.number().min(0).max(1),
	unknownFacts: z.array(z.string()),
});
export const IntelligenceSchema = z.object({
	facts: FactsSchema,
	followUpQuestions: z
		.array(
			z.object({ id: z.string(), question: z.string(), reason: z.string() })
		)
		.max(3),
	guidance: z.object({
		headline: z.string(),
		steps: z.array(z.string()).min(1).max(5),
		emergencyMessage: z.string(),
	}),
});
export type Intelligence = z.infer<typeof IntelligenceSchema>;

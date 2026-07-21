import { z } from "zod";

export const RiskLevelSchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;
export const IncidentFactsSchema = z.object({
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
export type IncidentFacts = z.infer<typeof IncidentFactsSchema>;
export const FollowUpQuestionSchema = z.object({
	id: z.string(),
	question: z.string(),
	reason: z.string(),
});
export type FollowUpQuestion = z.infer<typeof FollowUpQuestionSchema>;
export const SafetyGuidanceSchema = z.object({
	headline: z.string(),
	steps: z.array(z.string()).min(1),
	emergencyMessage: z.string(),
});
export type SafetyGuidance = z.infer<typeof SafetyGuidanceSchema>;
export const RiskAssessmentSchema = z.object({
	score: z.number().int().min(0).max(100),
	level: RiskLevelSchema,
	reasons: z.array(z.string()),
});
export type RiskAssessment = z.infer<typeof RiskAssessmentSchema>;
export const EvidenceSchema = z.object({
	id: z.string(),
	uri: z.string(),
	type: z.enum(["image", "video", "audio"]),
	name: z.string(),
});
export type Evidence = z.infer<typeof EvidenceSchema>;
export const ReportStatusSchema = z.enum([
	"draft",
	"submitted",
	"alerted",
	"accepted",
	"resolved",
	"withdrawn",
]);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;
export const ReportStatusHistoryEntrySchema = z.object({
	status: ReportStatusSchema,
	updatedAt: z.string(),
	actor: z.enum(["reporter", "responder", "system"]),
});
export type ReportStatusHistoryEntry = z.infer<
	typeof ReportStatusHistoryEntrySchema
>;
export const IncidentReportSchema = z.object({
	id: z.string(),
	reporterUid: z.string(),
	transcript: z.string(),
	facts: IncidentFactsSchema,
	risk: RiskAssessmentSchema,
	guidance: SafetyGuidanceSchema,
	followUpQuestions: z.array(FollowUpQuestionSchema),
	location: z
		.object({
			latitude: z.number(),
			longitude: z.number(),
			approximateLabel: z.string(),
		})
		.nullable(),
	evidence: z.array(EvidenceSchema),
	status: ReportStatusSchema,
	createdAt: z.string(),
	statusUpdatedAt: z.string().optional(),
	statusHistory: z.array(ReportStatusHistoryEntrySchema).optional(),
});
export type IncidentReport = z.infer<typeof IncidentReportSchema>;
export type ResponderStatus = "available" | "accepted" | "enRoute" | "resolved";

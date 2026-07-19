"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntelligenceSchema = exports.FactsSchema = void 0;
const zod_1 = require("zod");
exports.FactsSchema = zod_1.z.object({
    incidentType: zod_1.z.string(),
    summary: zod_1.z.string(),
    locationName: zod_1.z.string().nullable(),
    crowdSize: zod_1.z.number().int().nonnegative().nullable(),
    victims: zod_1.z.number().int().nonnegative(),
    weapons: zod_1.z.array(zod_1.z.string()),
    fire: zod_1.z.boolean(),
    medicalEmergency: zod_1.z.boolean(),
    childrenInvolved: zod_1.z.boolean(),
    threats: zod_1.z.boolean(),
    activeViolence: zod_1.z.boolean(),
    policeRecommended: zod_1.z.boolean(),
    confidence: zod_1.z.number().min(0).max(1),
    unknownFacts: zod_1.z.array(zod_1.z.string()),
});
exports.IntelligenceSchema = zod_1.z.object({
    facts: exports.FactsSchema,
    followUpQuestions: zod_1.z
        .array(zod_1.z.object({ id: zod_1.z.string(), question: zod_1.z.string(), reason: zod_1.z.string() }))
        .max(3),
    guidance: zod_1.z.object({
        headline: zod_1.z.string(),
        steps: zod_1.z.array(zod_1.z.string()).min(1).max(5),
        emergencyMessage: zod_1.z.string(),
    }),
});

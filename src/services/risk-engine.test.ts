import { assessRisk } from "./risk-engine";
import type { IncidentFacts } from "@/types/domain";

const baseline: IncidentFacts = {
	incidentType: "Potential crowd escalation",
	summary: "test",
	locationName: null,
	crowdSize: 0,
	victims: 0,
	weapons: [],
	fire: false,
	medicalEmergency: false,
	childrenInvolved: false,
	threats: false,
	activeViolence: false,
	policeRecommended: false,
	confidence: 1,
	unknownFacts: [],
};
describe("assessRisk", () => {
	it("classifies an active armed crowd as critical", () =>
		expect(
			assessRisk({
				...baseline,
				crowdSize: 30,
				weapons: ["stick"],
				activeViolence: true,
			}).level
		).toBe("CRITICAL"));
	it("caps a multi-signal incident at 100", () =>
		expect(
			assessRisk({
				...baseline,
				crowdSize: 30,
				weapons: ["knife"],
				fire: true,
				medicalEmergency: true,
				childrenInvolved: true,
				threats: true,
				activeViolence: true,
			}).score
		).toBe(100));
});

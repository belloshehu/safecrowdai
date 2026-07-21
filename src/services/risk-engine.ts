import type { IncidentFacts, RiskAssessment } from "@/types/domain";

export const assessRisk = (facts: IncidentFacts): RiskAssessment => {
	const reasons: string[] = [];
	let score = 0;
	if ((facts.crowdSize ?? 0) > 20) {
		score += 20;
		reasons.push("Large crowd reported");
	} else if ((facts.crowdSize ?? 0) > 8) {
		score += 10;
		reasons.push("Crowd is gathering");
	}
	if (facts.weapons.length) {
		score += 30;
		reasons.push("Weapon reported");
	}
	if (facts.fire) {
		score += 40;
		reasons.push("Fire reported");
	}
	if (facts.medicalEmergency) {
		score += 30;
		reasons.push("Medical emergency reported");
	}
	if (facts.childrenInvolved) {
		score += 25;
		reasons.push("Children may be involved");
	}
	if (facts.threats) {
		score += 15;
		reasons.push("Threats reported");
	}
	if (facts.activeViolence) {
		score += 30;
		reasons.push("Active violence reported");
	}
	score = Math.min(score, 100);
	const level =
		score >= 70
			? "CRITICAL"
			: score >= 45
			? "HIGH"
			: score >= 20
			? "MEDIUM"
			: "LOW";
	return {
		score,
		level,
		reasons: reasons.length ? reasons : ["No high-risk indicators confirmed"],
	};
};

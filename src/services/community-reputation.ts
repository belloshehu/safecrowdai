export type ContributionSummary = {
	reportsSubmitted: number;
	reportsReviewed: number;
	campaignsOrganized: number;
	communityPosts: number;
};

export const CONTRIBUTION_RULES = [
	{ key: "reportsSubmitted", label: "Reports submitted", icon: "file-document-outline", points: 1, description: "A safety report you submitted." },
	{ key: "reportsReviewed", label: "Reports reviewed", icon: "clipboard-check-outline", points: 2, description: "A verified incident review you completed." },
	{ key: "campaignsOrganized", label: "Campaigns organized", icon: "bullhorn-outline", points: 8, description: "A completed community-safety campaign you organized." },
	{ key: "communityPosts", label: "Community posts", icon: "account-voice", points: 1, description: "A helpful community post that meets safety guidelines." },
] as const;

export const MEDAL_DEFINITIONS = [
	{ name: "Bronze", icon: "medal-outline", minPoints: 1, color: "#CD7F32", description: "You have made your first verified contribution to community safety." },
	{ name: "Silver", icon: "medal", minPoints: 8, color: "#C0C0C0", description: "You are consistently contributing useful, safety-first actions." },
	{ name: "Gold", icon: "trophy", minPoints: 20, color: "#FFD166", description: "You have made a sustained, meaningful contribution to your community." },
] as const;

export function contributionSummaryFromReports(reportsSubmitted: number): ContributionSummary {
	return { reportsSubmitted, reportsReviewed: 0, campaignsOrganized: 0, communityPosts: 0 };
}

export function contributionPoints(summary: ContributionSummary) {
	return CONTRIBUTION_RULES.reduce(
		(total, rule) => total + summary[rule.key] * rule.points,
		0
	);
}

export function medalForPoints(points: number) {
	return [...MEDAL_DEFINITIONS].reverse().find((medal) => points >= medal.minPoints) ?? null;
}

export function nextMedalForPoints(points: number) {
	return MEDAL_DEFINITIONS.find((medal) => points < medal.minPoints) ?? null;
}

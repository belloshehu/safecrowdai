import { createHash } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database";
import { getFirestore } from "firebase-admin/firestore";
import { onValueCreated } from "firebase-functions/v2/database";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { analyzeWithGPT } from "./intelligence.js";

initializeApp();
const firestore = getFirestore();
const database = getDatabase();
const region = "us-central1";

type SubmittedReport = {
	id: string;
	transcript: string;
	facts: {
		incidentType: string;
		summary: string;
		locationName: string | null;
		[key: string]: unknown;
	};
	risk: {
		score: number;
		level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
		reasons: string[];
	};
	guidance: { headline: string; steps: string[]; emergencyMessage: string };
	followUpQuestions: unknown[];
	location: {
		latitude: number;
		longitude: number;
		approximateLabel: string;
	} | null;
	evidence: Array<{
		id: string;
		name: string;
		type: "image" | "video" | "audio";
		storagePath: string;
	}>;
	createdAt: string;
	status: ReportStatus;
	statusUpdatedAt?: string;
	statusHistory?: StatusHistoryEntry[];
};

type ReportStatus =
	| "draft"
	| "submitted"
	| "alerted"
	| "accepted"
	| "resolved"
	| "withdrawn";
type StatusHistoryEntry = {
	status: ReportStatus;
	updatedAt: string;
	actor: "reporter" | "responder" | "system";
};
type PushMessage = {
	to: string;
	title: string;
	body: string;
	sound: "default";
	channelId: string;
	data: { reportId: string; screen: string };
};

function isRegistered(auth: { token: Record<string, unknown> } | undefined) {
	const firebase = auth?.token.firebase as
		| { sign_in_provider?: string }
		| undefined;
	return Boolean(
		auth &&
			firebase?.sign_in_provider &&
			firebase.sign_in_provider !== "anonymous"
	);
}

function locationCell(latitude: number, longitude: number) {
	return `${Math.floor((latitude + 90) * 50)}_${Math.floor(
		(longitude + 180) * 50
	)}`;
}

function isExpoPushToken(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^(?:Expo|Exponent)PushToken\[[^\]]+\]$/.test(value)
	);
}

function coarseAreaFromCell(cell: string) {
	const [latitudeCell, longitudeCell] = cell.split("_").map(Number);
	if (!Number.isInteger(latitudeCell) || !Number.isInteger(longitudeCell))
		return null;
	return {
		latitude: latitudeCell / 50 - 90 + 0.01,
		longitude: longitudeCell / 50 - 180 + 0.01,
		radiusMeters: 1600,
	};
}

function statusLabel(status: ReportStatus) {
	return status === "withdrawn"
		? "withdrawn"
		: status.replace(/^./, (letter) => letter.toUpperCase());
}

async function sendExpoPushMessages(messages: PushMessage[]) {
	for (let index = 0; index < messages.length; index += 100) {
		const response = await fetch("https://exp.host/--/api/v2/push/send", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
			},
			body: JSON.stringify(messages.slice(index, index + 100)),
		});
		if (!response.ok) {
			console.error("Expo push delivery request failed", {
				status: response.status,
				body: await response.text(),
			});
		}
	}
}

async function audienceStatusUpdates(
	reportId: string,
	status: ReportStatus,
	statusUpdatedAt: string
) {
	const audience = (
		await database.ref(`reportAudience/${reportId}`).get()
	).val() as Record<string, true> | null;
	const updates: Record<string, unknown> = {};
	let audienceUids = Object.keys(audience ?? {});
	if (!audienceUids.length) {
		const nearbyReports = (
			await database.ref("nearbyReports").get()
		).val() as Record<string, Record<string, unknown>> | null;
		audienceUids = Object.entries(nearbyReports ?? {})
			.filter(([, reports]) => Boolean(reports?.[reportId]))
			.map(([uid]) => uid);
		for (const uid of audienceUids) {
			updates[`reportAudience/${reportId}/${uid}`] = true;
		}
	}
	for (const uid of audienceUids) {
		updates[`nearbyReports/${uid}/${reportId}/status`] = status;
		updates[`nearbyReports/${uid}/${reportId}/statusUpdatedAt`] =
			statusUpdatedAt;
	}
	return { updates, audienceUids };
}

async function statusPushMessages(
	reportId: string,
	audienceUids: string[],
	status: ReportStatus
) {
	const deviceSnapshots = await Promise.all(
		audienceUids.map(async (uid) => ({
			uid,
			devices: (await database.ref(`devices/${uid}`).get()).val() as Record<
				string,
				{ expoPushToken?: string }
			> | null,
		}))
	);
	return deviceSnapshots.flatMap(({ devices }) =>
		Object.values(devices ?? {}).flatMap((device) =>
			isExpoPushToken(device.expoPushToken)
				? [
						{
							to: device.expoPushToken,
							title: "Nearby safety report updated",
							body: `A nearby safety report was marked ${statusLabel(status)}.`,
							sound: "default" as const,
							channelId: "nearby-reports",
							data: { reportId, screen: "community" },
						},
				  ]
				: []
		)
	);
}

function assertReport(value: unknown): asserts value is SubmittedReport {
	const report = value as Partial<SubmittedReport> | undefined;
	if (
		!report ||
		typeof report.id !== "string" ||
		report.id.length > 120 ||
		typeof report.transcript !== "string" ||
		report.transcript.trim().length < 12 ||
		!report.facts ||
		!report.risk ||
		!report.guidance ||
		!report.createdAt
	) {
		throw new HttpsError(
			"invalid-argument",
			"A complete incident report is required."
		);
	}
	if (
		!Number.isInteger(report.risk.score) ||
		report.risk.score < 0 ||
		report.risk.score > 100 ||
		!["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(report.risk.level ?? "")
	) {
		throw new HttpsError(
			"invalid-argument",
			"The report risk assessment is invalid."
		);
	}
	if (
		report.location &&
		(!Number.isFinite(report.location.latitude) ||
			!Number.isFinite(report.location.longitude))
	) {
		throw new HttpsError("invalid-argument", "The report location is invalid.");
	}
}

export const analyzeIncident = onCall(
	{ region, secrets: ["OPENAI_API_KEY"], enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new HttpsError("unauthenticated", "Authentication required.");
		const transcript = request.data?.transcript;
		if (typeof transcript !== "string" || transcript.trim().length < 12)
			throw new HttpsError(
				"invalid-argument",
				"A fuller witness statement is required."
			);
		return analyzeWithGPT({
			transcript,
			locationLabel:
				typeof request.data?.locationLabel === "string"
					? request.data.locationLabel
					: undefined,
		});
	}
);

export const submitIncidentReport = onCall(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new HttpsError(
				"unauthenticated",
				"A secure report identity is required."
			);
		assertReport(request.data?.report);
		const report = request.data.report;
		const uid = request.auth.uid;
		const status =
			report.risk.level === "HIGH" || report.risk.level === "CRITICAL"
				? "alerted"
				: "submitted";
		const statusUpdatedAt = new Date().toISOString();
		await database.ref().update({
			[`reportsByUser/${uid}/${report.id}`]: {
				...report,
				reporterUid: uid,
				status,
				statusUpdatedAt,
				statusHistory: [
					{ status, updatedAt: statusUpdatedAt, actor: "system" },
				],
				locationCell: report.location
					? locationCell(report.location.latitude, report.location.longitude)
					: null,
			},
			[`reportOwners/${report.id}`]: uid,
		});
		return { id: report.id, status };
	}
);

export const registerNearbyDevice = onCall(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth || !isRegistered(request.auth))
			throw new HttpsError(
				"permission-denied",
				"A registered account is required for nearby alerts."
			);
		const { expoPushToken, locationCell: cell, platform } = request.data ?? {};
		if (
			!isExpoPushToken(expoPushToken) ||
			typeof cell !== "string" ||
			!/^\d+_\d+$/.test(cell)
		) {
			throw new HttpsError(
				"invalid-argument",
				"A valid push token and approximate location are required."
			);
		}
		const deviceId = createHash("sha256").update(expoPushToken).digest("hex");
		const deviceRef = database.ref(`devices/${request.auth.uid}/${deviceId}`);
		const previous = (await deviceRef.get()).val() as {
			locationCell?: string;
		} | null;
		const updates: Record<string, unknown> = {
			[`devices/${request.auth.uid}/${deviceId}`]: {
				expoPushToken,
				locationCell: cell,
				platform: typeof platform === "string" ? platform : "unknown",
				updatedAt: new Date().toISOString(),
			},
			[`locationDevices/${cell}/${request.auth.uid}/${deviceId}`]: {
				expoPushToken,
			},
		};
		if (previous?.locationCell && previous.locationCell !== cell)
			updates[
				`locationDevices/${previous.locationCell}/${request.auth.uid}/${deviceId}`
			] = null;
		await database.ref().update(updates);
		return { enabled: true };
	}
);

export const removeNearbyDevice = onCall(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth || !isRegistered(request.auth))
			throw new HttpsError(
				"permission-denied",
				"A registered account is required."
			);
		const snapshot = await database.ref(`devices/${request.auth.uid}`).get();
		const devices = (snapshot.val() ?? {}) as Record<
			string,
			{ locationCell?: string }
		>;
		const updates: Record<string, null> = {};
		for (const [deviceId, device] of Object.entries(devices)) {
			updates[`devices/${request.auth.uid}/${deviceId}`] = null;
			if (device.locationCell)
				updates[
					`locationDevices/${device.locationCell}/${request.auth.uid}/${deviceId}`
				] = null;
		}
		await database.ref().update(updates);
		return { enabled: false };
	}
);

export const fanOutNearbyReport = onValueCreated(
	{ ref: "/reportsByUser/{uid}/{reportId}", region },
	async (event) => {
		const report = event.data.val() as
			| (SubmittedReport & { reporterUid: string; locationCell: string | null })
			| null;
		if (!report?.locationCell) return;
		const recipients = (
			await database.ref(`locationDevices/${report.locationCell}`).get()
		).val() as Record<string, Record<string, { expoPushToken: string }>> | null;
		if (!recipients) return;
		const summary = {
			id: report.id,
			facts: {
				incidentType: report.facts.incidentType,
				summary: report.facts.summary,
			},
			risk: report.risk,
			guidance: report.guidance,
			locationLabel:
				report.location?.approximateLabel ?? "Approximate nearby area",
			coarseArea: coarseAreaFromCell(report.locationCell),
			createdAt: report.createdAt,
			status: report.status,
			statusUpdatedAt: report.statusUpdatedAt ?? report.createdAt,
		};
		const updates: Record<string, unknown> = {};
		const messages: PushMessage[] = [];
		for (const [uid, devices] of Object.entries(recipients)) {
			if (uid === report.reporterUid) continue;
			updates[`nearbyReports/${uid}/${report.id}`] = summary;
			updates[`reportAudience/${report.id}/${uid}`] = true;
			for (const device of Object.values(devices)) {
				messages.push({
					to: device.expoPushToken,
					title: "New safety report near you",
					body: `${report.risk.level} risk reported in your approximate area.`,
					sound: "default",
					channelId: "nearby-reports",
					data: { reportId: report.id, screen: "community" },
				});
			}
		}
		if (Object.keys(updates).length) await database.ref().update(updates);
		await sendExpoPushMessages(messages);
	}
);

export const updateIncidentReportStatus = onCall(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new HttpsError("unauthenticated", "Authentication required.");
		const { reportId, status } = request.data ?? {};
		if (
			typeof reportId !== "string" ||
			!["resolved", "withdrawn"].includes(status)
		) {
			throw new HttpsError(
				"invalid-argument",
				"A report ID and a supported status are required."
			);
		}
		const owner = (await database.ref(`reportOwners/${reportId}`).get()).val();
		if (owner !== request.auth.uid)
			throw new HttpsError(
				"permission-denied",
				"Only the report sender can make this update."
			);
		const report = (
			await database.ref(`reportsByUser/${owner}/${reportId}`).get()
		).val() as SubmittedReport | null;
		if (!report) throw new HttpsError("not-found", "Report not found.");
		if (report.status === "resolved" || report.status === "withdrawn")
			throw new HttpsError(
				"failed-precondition",
				"This report has already been closed."
			);
		const statusUpdatedAt = new Date().toISOString();
		const nextStatus = status as Extract<
			ReportStatus,
			"resolved" | "withdrawn"
		>;
		const statusHistory = [
			...(Array.isArray(report.statusHistory) ? report.statusHistory : []),
			{
				status: nextStatus,
				updatedAt: statusUpdatedAt,
				actor: "reporter" as const,
			},
		];
		const audience = await audienceStatusUpdates(
			reportId,
			nextStatus,
			statusUpdatedAt
		);
		await database.ref().update({
			[`reportsByUser/${owner}/${reportId}/status`]: nextStatus,
			[`reportsByUser/${owner}/${reportId}/statusUpdatedAt`]: statusUpdatedAt,
			[`reportsByUser/${owner}/${reportId}/statusHistory`]: statusHistory,
			...audience.updates,
		});
		await sendExpoPushMessages(
			await statusPushMessages(reportId, audience.audienceUids, nextStatus)
		);
		return { status: nextStatus, statusUpdatedAt };
	}
);

export const acceptResponderAlert = onCall(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new HttpsError("unauthenticated", "Authentication required.");
		const reportId = request.data?.reportId;
		if (typeof reportId !== "string")
			throw new HttpsError("invalid-argument", "reportId required.");
		const user = await firestore.doc(`users/${request.auth.uid}`).get();
		if (user.data()?.role !== "verifiedResponder")
			throw new HttpsError("permission-denied", "Verified responders only.");
		const owner = (await database.ref(`reportOwners/${reportId}`).get()).val();
		if (typeof owner !== "string")
			throw new HttpsError("not-found", "Report not found.");
		const reportRef = database.ref(`reportsByUser/${owner}/${reportId}`);
		const report = (await reportRef.get()).val() as
			| (SubmittedReport & { acceptedBy?: string })
			| null;
		if (!report) throw new HttpsError("not-found", "Report not found.");
		if (report.acceptedBy)
			throw new HttpsError(
				"already-exists",
				"Another responder already accepted the report."
			);
		if (report.status === "resolved" || report.status === "withdrawn")
			throw new HttpsError(
				"failed-precondition",
				"This report has already been closed."
			);
		const statusUpdatedAt = new Date().toISOString();
		const statusHistory = [
			...(Array.isArray(report.statusHistory) ? report.statusHistory : []),
			{
				status: "accepted" as const,
				updatedAt: statusUpdatedAt,
				actor: "responder" as const,
			},
		];
		const audience = await audienceStatusUpdates(
			reportId,
			"accepted",
			statusUpdatedAt
		);
		await database.ref().update({
			[`reportsByUser/${owner}/${reportId}/acceptedBy`]: request.auth.uid,
			[`reportsByUser/${owner}/${reportId}/responderStatus`]: "accepted",
			[`reportsByUser/${owner}/${reportId}/acceptedAt`]: statusUpdatedAt,
			[`reportsByUser/${owner}/${reportId}/status`]: "accepted",
			[`reportsByUser/${owner}/${reportId}/statusUpdatedAt`]: statusUpdatedAt,
			[`reportsByUser/${owner}/${reportId}/statusHistory`]: statusHistory,
			...audience.updates,
		});
		return { accepted: true };
	}
);

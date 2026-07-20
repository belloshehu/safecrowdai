"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptResponderAlert =
	exports.updateIncidentReportStatus =
	exports.fanOutNearbyReport =
	exports.removeNearbyDevice =
	exports.registerNearbyDevice =
	exports.submitIncidentReport =
	exports.analyzeIncident =
		void 0;
const node_crypto_1 = require("node:crypto");
const app_1 = require("firebase-admin/app");
const database_1 = require("firebase-admin/database");
const firestore_1 = require("firebase-admin/firestore");
const database_2 = require("firebase-functions/v2/database");
const https_1 = require("firebase-functions/v2/https");
const intelligence_js_1 = require("./intelligence.js");
(0, app_1.initializeApp)();
const firestore = (0, firestore_1.getFirestore)();
const database = (0, database_1.getDatabase)();
const region = "us-central1";
function isRegistered(auth) {
	const firebase = auth?.token.firebase;
	return Boolean(
		auth &&
			firebase?.sign_in_provider &&
			firebase.sign_in_provider !== "anonymous"
	);
}
function locationCell(latitude, longitude) {
	return `${Math.floor((latitude + 90) * 50)}_${Math.floor(
		(longitude + 180) * 50
	)}`;
}
function isExpoPushToken(value) {
	return (
		typeof value === "string" &&
		/^(?:Expo|Exponent)PushToken\[[^\]]+\]$/.test(value)
	);
}
function coarseAreaFromCell(cell) {
	const [latitudeCell, longitudeCell] = cell.split("_").map(Number);
	if (!Number.isInteger(latitudeCell) || !Number.isInteger(longitudeCell))
		return null;
	return {
		latitude: latitudeCell / 50 - 90 + 0.01,
		longitude: longitudeCell / 50 - 180 + 0.01,
		radiusMeters: 1600,
	};
}
function statusLabel(status) {
	return status === "withdrawn"
		? "withdrawn"
		: status.replace(/^./, (letter) => letter.toUpperCase());
}
async function sendExpoPushMessages(messages) {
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
async function audienceStatusUpdates(reportId, status, statusUpdatedAt) {
	const audience = (
		await database.ref(`reportAudience/${reportId}`).get()
	).val();
	const updates = {};
	let audienceUids = Object.keys(audience ?? {});
	if (!audienceUids.length) {
		const nearbyReports = (await database.ref("nearbyReports").get()).val();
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
async function statusPushMessages(reportId, audienceUids, status) {
	const deviceSnapshots = await Promise.all(
		audienceUids.map(async (uid) => ({
			uid,
			devices: (await database.ref(`devices/${uid}`).get()).val(),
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
							sound: "default",
							channelId: "nearby-reports",
							data: { reportId, screen: "community" },
						},
				  ]
				: []
		)
	);
}
function assertReport(value) {
	const report = value;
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
		throw new https_1.HttpsError(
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
		throw new https_1.HttpsError(
			"invalid-argument",
			"The report risk assessment is invalid."
		);
	}
	if (
		report.location &&
		(!Number.isFinite(report.location.latitude) ||
			!Number.isFinite(report.location.longitude))
	) {
		throw new https_1.HttpsError(
			"invalid-argument",
			"The report location is invalid."
		);
	}
}
exports.analyzeIncident = (0, https_1.onCall)(
	{ region, secrets: ["OPENAI_API_KEY"], enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new https_1.HttpsError(
				"unauthenticated",
				"Authentication required."
			);
		const transcript = request.data?.transcript;
		if (typeof transcript !== "string" || transcript.trim().length < 12)
			throw new https_1.HttpsError(
				"invalid-argument",
				"A fuller witness statement is required."
			);
		return (0, intelligence_js_1.analyzeWithGPT)({
			transcript,
			locationLabel:
				typeof request.data?.locationLabel === "string"
					? request.data.locationLabel
					: undefined,
		});
	}
);
exports.submitIncidentReport = (0, https_1.onCall)(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new https_1.HttpsError(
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
exports.registerNearbyDevice = (0, https_1.onCall)(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth || !isRegistered(request.auth))
			throw new https_1.HttpsError(
				"permission-denied",
				"A registered account is required for nearby alerts."
			);
		const { expoPushToken, locationCell: cell, platform } = request.data ?? {};
		if (
			!isExpoPushToken(expoPushToken) ||
			typeof cell !== "string" ||
			!/^\d+_\d+$/.test(cell)
		) {
			throw new https_1.HttpsError(
				"invalid-argument",
				"A valid push token and approximate location are required."
			);
		}
		const deviceId = (0, node_crypto_1.createHash)("sha256")
			.update(expoPushToken)
			.digest("hex");
		const deviceRef = database.ref(`devices/${request.auth.uid}/${deviceId}`);
		const previous = (await deviceRef.get()).val();
		const updates = {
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
exports.removeNearbyDevice = (0, https_1.onCall)(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth || !isRegistered(request.auth))
			throw new https_1.HttpsError(
				"permission-denied",
				"A registered account is required."
			);
		const snapshot = await database.ref(`devices/${request.auth.uid}`).get();
		const devices = snapshot.val() ?? {};
		const updates = {};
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
exports.fanOutNearbyReport = (0, database_2.onValueCreated)(
	{ ref: "/reportsByUser/{uid}/{reportId}", region },
	async (event) => {
		const report = event.data.val();
		if (!report?.locationCell) return;
		const recipients = (
			await database.ref(`locationDevices/${report.locationCell}`).get()
		).val();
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
		const updates = {};
		const messages = [];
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
exports.updateIncidentReportStatus = (0, https_1.onCall)(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new https_1.HttpsError(
				"unauthenticated",
				"Authentication required."
			);
		const { reportId, status } = request.data ?? {};
		if (
			typeof reportId !== "string" ||
			!["resolved", "withdrawn"].includes(status)
		) {
			throw new https_1.HttpsError(
				"invalid-argument",
				"A report ID and a supported status are required."
			);
		}
		const owner = (await database.ref(`reportOwners/${reportId}`).get()).val();
		if (owner !== request.auth.uid)
			throw new https_1.HttpsError(
				"permission-denied",
				"Only the report sender can make this update."
			);
		const report = (
			await database.ref(`reportsByUser/${owner}/${reportId}`).get()
		).val();
		if (!report) throw new https_1.HttpsError("not-found", "Report not found.");
		if (report.status === "resolved" || report.status === "withdrawn")
			throw new https_1.HttpsError(
				"failed-precondition",
				"This report has already been closed."
			);
		const statusUpdatedAt = new Date().toISOString();
		const nextStatus = status;
		const statusHistory = [
			...(Array.isArray(report.statusHistory) ? report.statusHistory : []),
			{ status: nextStatus, updatedAt: statusUpdatedAt, actor: "reporter" },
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
exports.acceptResponderAlert = (0, https_1.onCall)(
	{ region, enforceAppCheck: false },
	async (request) => {
		if (!request.auth)
			throw new https_1.HttpsError(
				"unauthenticated",
				"Authentication required."
			);
		const reportId = request.data?.reportId;
		if (typeof reportId !== "string")
			throw new https_1.HttpsError("invalid-argument", "reportId required.");
		const user = await firestore.doc(`users/${request.auth.uid}`).get();
		if (user.data()?.role !== "verifiedResponder")
			throw new https_1.HttpsError(
				"permission-denied",
				"Verified responders only."
			);
		const owner = (await database.ref(`reportOwners/${reportId}`).get()).val();
		if (typeof owner !== "string")
			throw new https_1.HttpsError("not-found", "Report not found.");
		const reportRef = database.ref(`reportsByUser/${owner}/${reportId}`);
		const report = (await reportRef.get()).val();
		if (!report) throw new https_1.HttpsError("not-found", "Report not found.");
		if (report.acceptedBy)
			throw new https_1.HttpsError(
				"already-exists",
				"Another responder already accepted the report."
			);
		if (report.status === "resolved" || report.status === "withdrawn")
			throw new https_1.HttpsError(
				"failed-precondition",
				"This report has already been closed."
			);
		const statusUpdatedAt = new Date().toISOString();
		const statusHistory = [
			...(Array.isArray(report.statusHistory) ? report.statusHistory : []),
			{ status: "accepted", updatedAt: statusUpdatedAt, actor: "responder" },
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

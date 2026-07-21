import { onValue, ref } from "firebase/database";
import { httpsCallable } from "firebase/functions";
import { ref as storageRef, uploadBytes } from "firebase/storage";
import type { IncidentReport, ReportStatus } from "@/types/domain";
import {
	firebaseDatabase,
	firebaseFunctions,
	firebaseStorage,
} from "@/services/firebase";

export type NearbyReport = Pick<
	IncidentReport,
	"id" | "facts" | "risk" | "guidance" | "createdAt" | "status"
> & {
	locationLabel: string;
	coarseArea?: { latitude: number; longitude: number; radiusMeters: number };
	statusUpdatedAt?: string;
};

function assertConfigured() {
	if (!firebaseFunctions || !firebaseStorage)
		throw new Error(
			"Firebase reporting needs configuration before a report can be submitted."
		);
}

async function uploadEvidence(report: IncidentReport) {
	const storage = firebaseStorage;
	if (!storage) return [];
	return Promise.all(
		report.evidence.map(async (evidence) => {
			const response = await fetch(evidence.uri);
			const blob = await response.blob();
			const path = `reports/${report.reporterUid}/${report.id}/${evidence.id}`;
			const fallbackContentType =
				evidence.type === "video" ? "video/mp4" : "image/jpeg";
			await uploadBytes(storageRef(storage, path), blob, {
				contentType: blob.type || fallbackContentType,
			});
			return {
				id: evidence.id,
				type: evidence.type,
				name: evidence.name,
				storagePath: path,
			};
		})
	);
}

export async function submitPersistentReport(report: IncidentReport) {
	assertConfigured();
	const evidence = await uploadEvidence(report);
	const result = await httpsCallable(
		firebaseFunctions!,
		"submitIncidentReport"
	)({
		report: { ...report, evidence },
	});
	return result.data as { id: string; status: IncidentReport["status"] };
}

export async function updatePersistentReportStatus(
	reportId: string,
	status: Extract<ReportStatus, "resolved" | "withdrawn">
) {
	if (!firebaseFunctions)
		throw new Error(
			"Firebase needs configuration before a report can be updated."
		);
	const result = await httpsCallable(
		firebaseFunctions,
		"updateIncidentReportStatus"
	)({
		reportId,
		status,
	});
	return result.data as { status: ReportStatus; statusUpdatedAt: string };
}

export function subscribeToMyReports(
	uid: string,
	onReports: (reports: IncidentReport[]) => void
) {
	if (!firebaseDatabase) return () => undefined;
	return onValue(ref(firebaseDatabase, `reportsByUser/${uid}`), (snapshot) => {
		const reports = Object.values(snapshot.val() ?? {}) as IncidentReport[];
		onReports(reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
	});
}

export function subscribeToNearbyReports(
	uid: string,
	onReports: (reports: NearbyReport[]) => void
) {
	if (!firebaseDatabase) return () => undefined;
	return onValue(ref(firebaseDatabase, `nearbyReports/${uid}`), (snapshot) => {
		const reports = Object.values(snapshot.val() ?? {}) as NearbyReport[];
		onReports(reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
	});
}

import {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";
import type { IncidentReport } from "@/types/domain";
import {
	submitPersistentReport,
	subscribeToMyReports,
} from "@/services/reports";
import { useAuth } from "@/store/auth-store";

type Store = {
	report: IncidentReport | null;
	setReport: (report: IncidentReport | null) => void;
	submitted: IncidentReport[];
	submit: () => Promise<void>;
};
const ReportContext = createContext<Store | undefined>(undefined);
export function ReportProvider({ children }: { children: ReactNode }) {
	const [report, setReport] = useState<IncidentReport | null>(null);
	const [submitted, setSubmitted] = useState<IncidentReport[]>([]);
	const { user, configured } = useAuth();

	useEffect(() => {
		if (!user || !configured) return;
		return subscribeToMyReports(user.uid, setSubmitted);
	}, [configured, user?.uid]);

	const value = useMemo(
		() => ({
			report,
			setReport,
			submitted,
			submit: async () => {
				if (!report) return;
				const status =
					report.risk.level === "HIGH" || report.risk.level === "CRITICAL"
						? ("alerted" as const)
						: ("submitted" as const);
				const final = {
					...report,
					status,
					statusUpdatedAt: report.createdAt,
					statusHistory: [
						{ status, updatedAt: report.createdAt, actor: "system" as const },
					],
				};
				if (configured && user) await submitPersistentReport(final);
				setReport(final);
				setSubmitted((old) => [
					final,
					...old.filter((item) => item.id !== final.id),
				]);
			},
		}),
		[configured, report, submitted, user]
	);
	return (
		<ReportContext.Provider value={value}>{children}</ReportContext.Provider>
	);
}
export function useReportStore() {
	const value = useContext(ReportContext);
	if (!value) throw new Error("ReportProvider is required");
	return value;
}

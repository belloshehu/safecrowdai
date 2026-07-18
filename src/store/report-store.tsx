import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { IncidentReport } from '@/types/domain';

type Store = { report: IncidentReport | null; setReport: (report: IncidentReport | null) => void; submitted: IncidentReport[]; submit: () => void };
const ReportContext = createContext<Store | undefined>(undefined);
export function ReportProvider({ children }: { children: ReactNode }) { const [report, setReport] = useState<IncidentReport | null>(null); const [submitted, setSubmitted] = useState<IncidentReport[]>([]);
  const value = useMemo(() => ({ report, setReport, submitted, submit: () => { if (report) { const final = { ...report, status: report.risk.level === 'HIGH' || report.risk.level === 'CRITICAL' ? 'alerted' as const : 'submitted' as const }; setReport(final); setSubmitted((old) => [final, ...old]); } } }), [report, submitted]);
  return <ReportContext.Provider value={value}>{children}</ReportContext.Provider>; }
export function useReportStore() { const value = useContext(ReportContext); if (!value) throw new Error('ReportProvider is required'); return value; }

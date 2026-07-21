import React, { useState } from "react";
import { Button, Card, Dialog, Portal, Text } from "react-native-paper";
import type { ReportStatus } from "@/types/domain";
import { updatePersistentReportStatus } from "@/services/reports";

type SenderStatus = Extract<ReportStatus, "resolved" | "withdrawn">;

type ReportStatusControlsProps = {
	reportId: string;
	status: ReportStatus;
};

export function ReportStatusControls({
	reportId,
	status,
}: ReportStatusControlsProps) {
	const [pendingStatus, setPendingStatus] = useState<SenderStatus | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const isClosed = status === "resolved" || status === "withdrawn";

	async function confirmStatusUpdate() {
		if (!pendingStatus) return;
		setLoading(true);
		setError("");
		try {
			await updatePersistentReportStatus(reportId, pendingStatus);
			setPendingStatus(null);
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message.replace("Firebase: ", "")
					: "Unable to update this report right now."
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<>
			<Card>
				<Card.Content style={{ gap: 10 }}>
					<Text variant="titleMedium">Update this report</Text>
					{isClosed ? (
						<Text>
							This report is {status}. Nearby community members have been
							informed.
						</Text>
					) : (
						<>
							<Text>
								Only update the report when the situation has changed. Nearby
								community members will receive the new status without seeing
								your exact location.
							</Text>
							<Button
								mode="contained"
								onPress={() => setPendingStatus("resolved")}
							>
								Mark resolved
							</Button>
							<Button
								mode="outlined"
								onPress={() => setPendingStatus("withdrawn")}
							>
								Withdraw report
							</Button>
						</>
					)}
					{error ? <Text style={{ color: "#FFB4AB" }}>{error}</Text> : null}
				</Card.Content>
			</Card>
			<Portal>
				<Dialog
					visible={pendingStatus !== null}
					dismissable={!loading}
					onDismiss={() => setPendingStatus(null)}
				>
					<Dialog.Title>
						{pendingStatus === "resolved"
							? "Mark report resolved?"
							: "Withdraw this report?"}
					</Dialog.Title>
					<Dialog.Content>
						<Text>
							Nearby people who received this report will see this update in
							real time. This action cannot be reversed.
						</Text>
					</Dialog.Content>
					<Dialog.Actions>
						<Button disabled={loading} onPress={() => setPendingStatus(null)}>
							Cancel
						</Button>
						<Button
							mode="contained"
							loading={loading}
							onPress={confirmStatusUpdate}
						>
							Confirm
						</Button>
					</Dialog.Actions>
				</Dialog>
			</Portal>
		</>
	);
}

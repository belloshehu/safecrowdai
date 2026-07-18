import * as FileSystem from 'expo-file-system/legacy';

type TranscriptionResponse = { transcript: string };

/** Sends a short recorded report to the server-only transcription endpoint. */
export async function transcribeRecording(uri: string): Promise<string> {
  const endpoint = process.env.EXPO_PUBLIC_TRANSCRIPTION_ENDPOINT;
  if (!endpoint) {
    throw new Error('Live transcription is not configured. Add the transcription endpoint or type your report below.');
  }
  const audioBase64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType: 'audio/m4a' }),
  });
  if (!response.ok) throw new Error('We could not transcribe this recording. You can type the report instead.');
  const body = (await response.json()) as TranscriptionResponse;
  if (!body.transcript?.trim()) throw new Error('No speech was detected. Please try again or type the report.');
  return body.transcript.trim();
}

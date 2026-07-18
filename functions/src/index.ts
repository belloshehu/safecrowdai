import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https'; import { initializeApp } from 'firebase-admin/app'; import { getFirestore } from 'firebase-admin/firestore'; import OpenAI from 'openai'; import { analyzeWithGPT } from './intelligence.js';
initializeApp(); const db = getFirestore();
export const analyzeIncident = onCall({ region: 'us-central1', secrets: ['OPENAI_API_KEY'], enforceAppCheck: true }, async (request) => { if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.'); const transcript = request.data?.transcript; if (typeof transcript !== 'string' || transcript.trim().length < 12) throw new HttpsError('invalid-argument', 'A fuller witness statement is required.'); return analyzeWithGPT({ transcript, locationLabel: typeof request.data?.locationLabel === 'string' ? request.data.locationLabel : undefined }); });
export const transcribeVoiceReport = onRequest({ region: 'us-central1', cors: true, secrets: ['OPENAI_API_KEY'] }, async (request, response) => {
  if (request.method !== 'POST') { response.status(405).json({ error: 'POST required' }); return; }
  const { audioBase64, mimeType } = request.body ?? {};
  if (typeof audioBase64 !== 'string' || audioBase64.length === 0) { response.status(400).json({ error: 'audioBase64 is required' }); return; }
  const audio = Buffer.from(audioBase64, 'base64');
  if (audio.length > 20 * 1024 * 1024) { response.status(413).json({ error: 'Voice reports must be 20 MB or smaller.' }); return; }
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const file = new File([audio], 'voice-report.m4a', { type: typeof mimeType === 'string' ? mimeType : 'audio/m4a' });
    const result = await client.audio.transcriptions.create({ file, model: 'gpt-4o-mini-transcribe' });
    response.json({ transcript: result.text });
  } catch (error) { console.error('Voice transcription failed', error); response.status(502).json({ error: 'Transcription failed' }); }
});
export const acceptResponderAlert = onCall({ region: 'us-central1', enforceAppCheck: true }, async (request) => { if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.'); const reportId = request.data?.reportId; if (typeof reportId !== 'string') throw new HttpsError('invalid-argument', 'reportId required.'); const user = await db.doc(`users/${request.auth.uid}`).get(); if (user.data()?.role !== 'verifiedResponder') throw new HttpsError('permission-denied', 'Verified responders only.'); await db.runTransaction(async (tx) => { const ref = db.doc(`reports/${reportId}`); const report = await tx.get(ref); if (!report.exists) throw new HttpsError('not-found', 'Report not found.'); if (report.data()?.acceptedBy) throw new HttpsError('already-exists', 'Another responder already accepted the report.'); tx.update(ref, { acceptedBy: request.auth!.uid, responderStatus: 'accepted', acceptedAt: new Date().toISOString() }); }); return { accepted: true }; });

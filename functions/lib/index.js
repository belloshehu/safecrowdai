"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptResponderAlert = exports.transcribeVoiceReport = exports.analyzeIncident = void 0;
const https_1 = require("firebase-functions/v2/https");
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const openai_1 = __importDefault(require("openai"));
const intelligence_js_1 = require("./intelligence.js");
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
exports.analyzeIncident = (0, https_1.onCall)({ region: 'us-central1', secrets: ['OPENAI_API_KEY'], enforceAppCheck: true }, async (request) => { if (!request.auth)
    throw new https_1.HttpsError('unauthenticated', 'Authentication required.'); const transcript = request.data?.transcript; if (typeof transcript !== 'string' || transcript.trim().length < 12)
    throw new https_1.HttpsError('invalid-argument', 'A fuller witness statement is required.'); return (0, intelligence_js_1.analyzeWithGPT)({ transcript, locationLabel: typeof request.data?.locationLabel === 'string' ? request.data.locationLabel : undefined }); });
exports.transcribeVoiceReport = (0, https_1.onRequest)({ region: 'us-central1', cors: true, secrets: ['OPENAI_API_KEY'] }, async (request, response) => {
    if (request.method !== 'POST') {
        response.status(405).json({ error: 'POST required' });
        return;
    }
    const { audioBase64, mimeType } = request.body ?? {};
    if (typeof audioBase64 !== 'string' || audioBase64.length === 0) {
        response.status(400).json({ error: 'audioBase64 is required' });
        return;
    }
    const audio = Buffer.from(audioBase64, 'base64');
    if (audio.length > 20 * 1024 * 1024) {
        response.status(413).json({ error: 'Voice reports must be 20 MB or smaller.' });
        return;
    }
    try {
        const client = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
        const file = new File([audio], 'voice-report.m4a', { type: typeof mimeType === 'string' ? mimeType : 'audio/m4a' });
        const result = await client.audio.transcriptions.create({ file, model: 'gpt-4o-mini-transcribe' });
        response.json({ transcript: result.text });
    }
    catch (error) {
        console.error('Voice transcription failed', error);
        response.status(502).json({ error: 'Transcription failed' });
    }
});
exports.acceptResponderAlert = (0, https_1.onCall)({ region: 'us-central1', enforceAppCheck: true }, async (request) => { if (!request.auth)
    throw new https_1.HttpsError('unauthenticated', 'Authentication required.'); const reportId = request.data?.reportId; if (typeof reportId !== 'string')
    throw new https_1.HttpsError('invalid-argument', 'reportId required.'); const user = await db.doc(`users/${request.auth.uid}`).get(); if (user.data()?.role !== 'verifiedResponder')
    throw new https_1.HttpsError('permission-denied', 'Verified responders only.'); await db.runTransaction(async (tx) => { const ref = db.doc(`reports/${reportId}`); const report = await tx.get(ref); if (!report.exists)
    throw new https_1.HttpsError('not-found', 'Report not found.'); if (report.data()?.acceptedBy)
    throw new https_1.HttpsError('already-exists', 'Another responder already accepted the report.'); tx.update(ref, { acceptedBy: request.auth.uid, responderStatus: 'accepted', acceptedAt: new Date().toISOString() }); }); return { accepted: true }; });

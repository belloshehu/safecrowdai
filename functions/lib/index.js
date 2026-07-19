"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptResponderAlert = exports.analyzeIncident = void 0;
const https_1 = require("firebase-functions/v2/https");
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const intelligence_js_1 = require("./intelligence.js");
(0, app_1.initializeApp)();
const db = (0, firestore_1.getFirestore)();
exports.analyzeIncident = (0, https_1.onCall)({ region: 'us-central1', secrets: ['OPENAI_API_KEY'], enforceAppCheck: true }, async (request) => { if (!request.auth)
    throw new https_1.HttpsError('unauthenticated', 'Authentication required.'); const transcript = request.data?.transcript; if (typeof transcript !== 'string' || transcript.trim().length < 12)
    throw new https_1.HttpsError('invalid-argument', 'A fuller witness statement is required.'); return (0, intelligence_js_1.analyzeWithGPT)({ transcript, locationLabel: typeof request.data?.locationLabel === 'string' ? request.data.locationLabel : undefined }); });
exports.acceptResponderAlert = (0, https_1.onCall)({ region: 'us-central1', enforceAppCheck: true }, async (request) => { if (!request.auth)
    throw new https_1.HttpsError('unauthenticated', 'Authentication required.'); const reportId = request.data?.reportId; if (typeof reportId !== 'string')
    throw new https_1.HttpsError('invalid-argument', 'reportId required.'); const user = await db.doc(`users/${request.auth.uid}`).get(); if (user.data()?.role !== 'verifiedResponder')
    throw new https_1.HttpsError('permission-denied', 'Verified responders only.'); await db.runTransaction(async (tx) => { const ref = db.doc(`reports/${reportId}`); const report = await tx.get(ref); if (!report.exists)
    throw new https_1.HttpsError('not-found', 'Report not found.'); if (report.data()?.acceptedBy)
    throw new https_1.HttpsError('already-exists', 'Another responder already accepted the report.'); tx.update(ref, { acceptedBy: request.auth.uid, responderStatus: 'accepted', acceptedAt: new Date().toISOString() }); }); return { accepted: true }; });

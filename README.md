# SafeCrowd AI

SafeCrowd is a safety-first Expo MVP for reporting potential crowd violence before it escalates. It is a hackathon prototype, not an emergency-dispatch service.

## What works now

- A guided witness-report flow with microphone permission, start/pause/resume/stop controls, elapsed time, local playback, server transcription, editable transcript, optional location capture, deterministic risk assessment, adaptive follow-up screens, report generation, and native sharing.
- A local deterministic intelligence fallback so the demo works without cloud credentials.
- A production-shaped Firebase Functions service that calls `gpt-5.6` through the OpenAI Responses API with a strict JSON schema.
- Firestore and Storage security-rule foundations, including report ownership and verified-responder acceptance restrictions.

## Run the app

```bash
npm install
npx expo start
```

The primary demo works immediately in mock mode. To call the deployed GPT-5.6 function, copy `.env.example` to `.env` and set `EXPO_PUBLIC_INTELLIGENCE_ENDPOINT` to the deployed callable endpoint.

## Configure the live AI backend

```bash
cd functions
npm install
firebase functions:secrets:set OPENAI_API_KEY
npm run build
firebase deploy --only functions,firestore,storage
```

Never expose `OPENAI_API_KEY` in Expo environment variables. The function validates the model result with Zod before returning it to the mobile app.

## Demo script

1. Tap **Start a safety report**, grant microphone permission, then record: “A young man is surrounded by about 30 people. They’re accusing him of stealing a phone near Mile One Market. They’re starting to beat him.”
2. Stop and replay the recording. Tap **Transcribe voice report**, then review the returned text.
3. Tap **Analyze safely with GPT-5.6**.
4. Show the risk score, calm guidance, and the maximum-three critical follow-up flow.
5. Submit the report to demonstrate the responder-alert privacy policy: approximate area first, exact location only after verified acceptance.

## Safety boundaries

- Guidance never suggests confronting, pursuing, or accusing anyone.
- The deterministic risk engine, not the model alone, sets the alert threshold.
- The model cannot notify responders or reveal location; server-side policy controls those operations.
- Deploy with App Check enabled, verified responder approval, configured emergency contacts, and a reviewed privacy policy.

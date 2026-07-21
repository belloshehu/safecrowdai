# Amojus

Amojus is a safety-first Expo MVP for reporting potential crowd violence before it escalates. It is a hackathon prototype, not an emergency-dispatch service.

## What works now

- A guided witness-report flow with on-device live speech recognition, editable transcript, optional location capture, deterministic risk assessment, adaptive follow-up screens, report generation, report text-to-speech, and native sharing. Audio is not sent to a transcription server.
- A local deterministic intelligence fallback so the demo works without cloud credentials.
- A production-shaped Firebase Functions service that sends the device-generated transcript to `gpt-5.6` through the OpenAI Responses API with a strict JSON schema.
- Firebase Authentication-backed anonymous reporting that preserves a report UID when the user upgrades their account.
- Realtime Database report persistence: reporters see their own reports, while registered users receive a server-fanned-out, redacted nearby feed. Anonymous users cannot read that feed.
- Private evidence uploads to Firebase Storage, plus opt-in Expo push notifications for registered users in the same coarse location cell.

## Run the app

```bash
npm install
npx expo start
```

Voice recognition needs a custom development build because it uses the device's native speech-recognition service; it does not run in Expo Go. Install an offline English speech model on Android when prompted.

The primary demo works immediately in mock mode. To enable report persistence, copy `.env.example` to `.env`, set the Firebase values (including `EXPO_PUBLIC_FIREBASE_DATABASE_URL`), and enable Anonymous and Email/Password sign-in providers in Firebase Authentication.

## Configure the live AI backend

```bash
cd functions
npm install
firebase functions:secrets:set OPENAI_API_KEY
npm run build
firebase deploy --only functions,database,firestore,storage
```

Never expose `OPENAI_API_KEY` in Expo environment variables. The function validates the model result with Zod before returning it to the mobile app.

For nearby alerts, configure Android FCM credentials and iOS APNs credentials with EAS, then create and install a development build. Push notifications are not available in Expo Go on Android. In the app, a registered user enables alerts from Profile and grants notification plus foreground-location access; only a coarse cell is saved for matching.

## Demo script

1. Tap **Start a safety report**, grant microphone and speech-recognition permission, then use **Start live transcription**: “A young man is surrounded by about 30 people. They’re accusing him of stealing a phone near Mile One Market. They’re starting to beat him.”
2. Stop listening and review or edit the device-generated text.
3. Tap **Analyze safely with GPT-5.6**.
4. Show the risk score, calm guidance, and the maximum-three critical follow-up flow.
5. Submit the report to demonstrate the responder-alert privacy policy: approximate area first, exact location only after verified acceptance.

## Safety boundaries

- Guidance never suggests confronting, pursuing, or accusing anyone.
- The deterministic risk engine, not the model alone, sets the alert threshold.
- The model cannot notify responders or reveal location; server-side policy controls those operations.
- Deploy with App Check enabled, verified responder approval, configured emergency contacts, and a reviewed privacy policy.

## Use of Codex and GPT-5.6

Amojus AI was built using an AI-first development workflow powered by **GPT-5.6** and **Codex**. GPT-5.6 helped shape the product vision, architect the system, design the Firebase backend, define the MVP, and plan the implementation. Codex accelerated development by generating and refining production-ready code for the React Native app, Firebase Cloud Functions, authentication, location services, push notifications, and OpenAI integrations.

Throughout the project, GPT-5.6 and Codex also played a key role in debugging complex issues, refactoring code, improving performance, and producing technical documentation. This collaborative AI-assisted workflow enabled us to move from concept to a functional end-to-end MVP in just **three days**, allowing us to focus more on solving the real-world problem than on repetitive implementation tasks. All AI-generated code and recommendations were reviewed, tested, and validated before being incorporated into the project.

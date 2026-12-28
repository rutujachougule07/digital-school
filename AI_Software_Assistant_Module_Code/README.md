# AI Software Assistant module

This bundle contains the assistant's frontend, voice hooks, API endpoint, Firebase
Admin integration, intent and permission logic, read/write handlers, and related
tests. It is extracted from Digital School and is not a standalone application.
No Firebase service-account credentials or Gemini API key are included.

## Request flow

1. Mount `VoiceAssistantWidget` once inside the authenticated React application.
2. The sidebar button dispatches `open-ai-software-assistant`; the widget listens
   for that event and opens. The widget can also be opened from its launcher.
3. The user speaks (browser speech recognition) or types a command. The widget
   gets a Firebase ID token and calls `GET /api/voice-command` to check access.
4. `POST /api/voice-command` verifies the token with Firebase Admin, checks the
   teacher, school, page permissions, assigned class/division/subject, and module
   status, then sanitizes the instruction and asks Gemini to classify an intent.
5. Read intents use the server-side Realtime Database services. Supported write
   intents return a preview and short-lived signed confirmation token; the write
   is performed only after the user confirms that preview.
6. The widget displays the result and uses browser speech synthesis when available.

Minimal sidebar integration:

```jsx
<button
  type="button"
  onClick={() => window.dispatchEvent(new Event("open-ai-software-assistant"))}
>
  AI Software Assistant
</button>
```

Mount the widget in the signed-in app shell:

```jsx
<VoiceAssistantWidget />
```

## Porting to another project

- Keep the same relative module paths, or update the imports after copying the
  `src` files. The target app must already initialize Firebase Auth in
  `src/firebase.js`; that project-specific file is intentionally not bundled.
- Deploy `api/voice-command.js` as a same-origin serverless endpoint at
  `/api/voice-command`. If the target platform uses another route convention,
  update `API_ENDPOINT` in `src/services/voiceAiService.js` and configure CORS
  and authentication accordingly.
- Backend dependencies: `firebase-admin` and a Node.js runtime with `fetch`
  available (or a compatible fetch implementation). Frontend dependencies:
  React, `firebase`, and `react-icons`.
- Configure server-only environment variables:
  - `GEMINI_API_KEY` (required); `GEMINI_MODEL` is optional.
  - `FIREBASE_SERVICE_ACCOUNT_JSON` and `FIREBASE_DATABASE_URL`; alternatively
    configure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`,
    `FIREBASE_PRIVATE_KEY`, and `FIREBASE_DATABASE_URL`.
  - Never expose service-account credentials or `GEMINI_API_KEY` in frontend
    environment variables.
- Adapt `api/_lib/firebaseAdmin.js`'s project ID check, `api/auth/firebase-session.js`
  claim creation, `api/voice-command.js` identity checks, and the schema/path
  assumptions in `api/_lib/voiceReadServices.js` and `voiceWriteServices.js`.
  Do not replace the destination project's sign-in handler wholesale: merge the
  required claims into its existing secure token-minting flow.
- The current endpoint expects Firebase ID token claims `uid`, `udiseNumber`,
  `mobileNumber`, `appRole`, `role`, and `voiceAiEligible`. It verifies the
  teacher against Realtime Database nodes `user/{mobileNumber}` and
  `Admin/{udiseNumber}`. Teacher assignments are read from `assignedclass`;
  student, attendance, and timetable records use the `schoolRegister/{udise}`
  schema in the bundled read/write services. Map these to the target project's
  own data model before enabling the endpoint.
- The current assistant supports module navigation, attendance/student/
  timetable reads, and confirmed attendance, homework, and lesson-plan writes.
  Its confirmation token expires after five minutes.
- Microphone speech recognition depends on browser support and a secure context
  (HTTPS or localhost). Text entry remains available when recognition is absent.

## Tests

The included tests use the project's Jest/React Testing Library setup. After
placing the files in the target app, run its existing test runner against the
bundled `*.test.js` files.

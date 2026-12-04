# Project audit
No source audit completed. Repository names below are known from prior inventory; verify access and functionality.
| Repository | User-reported context | Verification |
|---|---|---|
| ClipMe | Flagship, personal pain point, frequent personal use, positive colleague feedback | Exact features/architecture unknown |
| SmartCollege | Major college project; intended to reduce information overload; limited adoption | Verify implementation |
| AttendanceManagementSystem | Minor college project; AI-assisted | Verify implementation |
| Netflix-Clone-Project | Independently built without AI | Verify code/screenshots |
| Spotify-Clone | Independently built without AI | Verify code/screenshots |
| recomp | Selected project | Purpose/features unknown |
Read-only audit: inspect README, manifests, source, history where relevant; record evidence paths and commit SHA, actual features, stack, personal contribution (user confirmation), run instructions, screenshots and limitations. Do not run untrusted scripts without inspection or expose credentials. Never modify source repositories. Missing access is a blocker to verification, not a reason to invent facts.

## Source inspection — 2 December 2026

All six repositories were accessible. The observations below describe checked-in code. Runtime behavior, deployment, adoption, and screenshots remain unverified. Personal contribution remains as reported in the supplied brief. No repository scripts were run and no files were copied.

| Repository | Inspected revision | Verified source observations |
|---|---|---|
| ClipMe | `a0cd142314e4467fbd6af01fdefcf7c0f06db190` | `package.json` lists React, Vite, Express and Drizzle. `server/routes.ts` and `client/src/pages/room.tsx` contain room and file-handling code. The room client references WebSockets. |
| SmartCollege | `2d6b7dc902c587869f417df3de12c871f57e49fa` | `client/package.json` lists React and Vite. `client/src/components/attendance/attendance-manager.tsx` contains attendance UI code. The source tree includes assignment and timetable components. |
| AttendanceManagementSystem | `f0ec6d8a49f631b9e43b12e18b36b5e4cb0ba81a` | `server/package.json` lists Express and Mongoose. `client/src/App.jsx` and `client/src/pages/TeacherDashboard.jsx` contain a React client and teacher attendance code. |
| Netflix-Clone-Project | `fb7aa766cf8ad0045f446eab411f428a79029f23` | `index.html` includes video elements and the tree contains a stylesheet. The first-pass evidence is for a static UI practice project. |
| Spotify-Clone | `572a9014e883f7241246e8bae83f23acb832f766` | `index.html` and `script.js` are present. The script contains audio handling and the tree includes local audio files. |
| recomp | `b2d4825cb9c014b3d30bc33f14689f16bf25dab1` | `frontend/package.json` lists Expo and React. The checked-in app includes food and workout tabs. A `backend/` tree is present. |

## Project screenshot verification

- ClipMe. Captured the public-facing landing interface from a local Vite render of the audited frontend revision. The bookmarked public domain did not resolve. No room or backend operation was exercised.
- AttendEase and Spotify Clone. Viewed the public deployment landing pages and captured the actual browser viewport. No sign-in or audio workflow was exercised.
- SmartCollege, Netflix Clone and recomp. Source evidence only in the exhibition. Chrome blocked navigation to the Netflix deployment. No screenshot from that deployment is included.

## ClipMe exhibition

The featured project links to [Farhan Ali's public ClipMe repository](https://github.com/farhanisthis/ClipMe). The audited revision records Farhan Ali as package author, lists React and Express, and explicitly builds and runs its server on Node.js. The room page shows ClipTag handling, sending and fetching clipboard text, and a WebSocket client for room updates. Farhan reported that the project grew out of his own need to move clipboard content between devices. [Manifest](https://github.com/farhanisthis/ClipMe/blob/a0cd142314e4467fbd6af01fdefcf7c0f06db190/package.json) · [Room client](https://github.com/farhanisthis/ClipMe/blob/a0cd142314e4467fbd6af01fdefcf7c0f06db190/client/src/pages/room.tsx) · [Server entry](https://github.com/farhanisthis/ClipMe/blob/a0cd142314e4467fbd6af01fdefcf7c0f06db190/server/index.ts)

The embedded still shows the previously captured landing screen from the same revision. The animated device pair illustrates clipboard sharing. The exhibition links to the source and the original screenshot. No live version is verified.

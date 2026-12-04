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

## SmartCollege exhibition

Inspected the public repository at `2d6b7dc902c587869f417df3de12c871f57e49fa`. Farhan described it as his major college project for organizing academic information. The sign-in copy and separate student and class-representative paths substantiate the intended audience. The inspected revision is attributed to Farhan. Feature-level authorship and the extent of AI assistance on this particular repository remain unverified. The checked-in Gemini integration describes an application feature. [SmartCollege source](https://github.com/farhanisthis/SmartCollege/tree/2d6b7dc902c587869f417df3de12c871f57e49fa)

- The TypeScript React client uses Vite and React Query. Wouter protects the dashboard, profile and preferences routes through a client auth provider. Express establishes sessions with bcrypt-backed sign-in. MongoDB through Mongoose supplies the data layer, and Socket.IO connects the client and server update services. Route handlers contain class-representative role checks for operations such as timetable edits. These are code observations. [Client entry](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/client/src/App.tsx) · [Express routes](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/routes.ts) · [MongoDB storage](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/storage/mongodb.ts)
- Timetable, subjects and attendance have both UI references and Express route modules. The notification bell and authenticated notification routes also exist. The notification GET route specifically generates sample items and a sample role-based unread count. Production notification delivery and data-backed attendance or timetable behavior remain unverified. [Timetable](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/routes/timetable.ts) · [Subjects](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/routes/subjects.ts) · [Attendance](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/routes/attendance.ts) · [Notifications](https://github.com/farhanisthis/SmartCollege/blob/2d6b7dc902c587869f417df3de12c871f57e49fa/server/routes/notifications.ts)
- Installed the pinned frontend dependencies in a temporary copy with install scripts disabled. Ran the frontend on loopback and captured its [actual sign-in screen](../public/projects/smartcollege-signin.png) at 780 × 620. The browser test blocked requests to other origins. No user credentials or database were used. The dashboard and backend workflows were not exercised. The repository had no homepage or GitHub deployment records at the time of the check. Its deployment guides reference example URLs and backend configuration, so the exhibit supplies the verified source link.

### Full-stack local follow-up

Farhan confirmed that the SmartCollege and ClipMe ideas were his and that he developed both projects with AI assistance. He describes SmartCollege as his BCA major project. His independent work includes the Netflix and Spotify practice builds. These are user-reported contribution statements.

The SmartCollege follow-up used the same pinned revision and a disposable copy. The Vite production frontend was built with a loopback API origin. The Express bundle explicitly preferred TypeScript over the checked-in generated JavaScript siblings. A local launcher bound it to loopback. MongoDB ran as a fresh local instance and held only synthetic academic records and two randomly credentialed, bcrypt-hashed test accounts. The browser was restricted to loopback. No remote credentials or classroom records were used.

The shipped router reaches the student overview and update feed. Several repository components were disconnected from that router. The temporary audit copy added routes under the existing sign-in guard for the student attendance tracker, the existing class-representative page and the notification bell. The representative page continues to check role. The original feature components were used for the captures. No changes were published to SmartCollege.

| Evidence | Local result |
| --- | --- |
| [Student dashboard](../public/projects/smartcollege-dashboard.webp) | Real sign-in and session lookup passed. The update feed rendered a repository-backed dashboard with seeded classroom updates. |
| [Timetable](../public/projects/smartcollege-timetable.webp) | The endpoint returned fifteen seeded slots and the existing representative view rendered the week. |
| [Attendance](../public/projects/smartcollege-attendance.webp) | The authenticated history endpoint returned four seeded dates. The student tracker rendered the expected three present records out of four. |
| [Subjects](../public/projects/smartcollege-subjects.webp) | The subjects API returned four seeded records. The existing attendance editor opened with the synthetic schedule. Its per-day overrides live in browser state, so the screenshot demonstrates the editor and does not establish persisted subject changes. |
| [Notifications](../public/projects/smartcollege-notifications.webp) | The authenticated route returned four sample items. The existing bell rendered the sample notifications and unread count. Delivery and persistence remain unverified. |

The portfolio uses the sign-in-free evidence gallery for recruiter review. Live deployment, real academic usage, external AI integrations and the complete set of administrative write workflows remain outside the verified local results.

The Netflix capture came from a read-only copy of the actual practice repository with external requests blocked. Spotify retains the previously audited screenshot. [Netflix practice capture](../public/projects/netflix-practice.webp) · [Spotify practice capture](../public/projects/spotify.webp)

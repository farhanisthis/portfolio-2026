# Reference-led portfolio preview

The reference sets the ivory palette, forest-green controls, red name accent, two-column hero, bordered project exhibits and left-aligned project information. The interactive device dimensions and native controls adapt to the viewport. The preview is available at `/portfolio-preview/` on the Vite development server.

## Application boundaries

- ClipMe uses the original compact React interfaces with the local ClipMe application server during review. The server issues a protected room and separate device credentials. The preview validates the server-provided frame URLs and accepts status and transfer messages only from the matching frame, origin and room. The desktop and phone views share a room, and switching devices keeps both frames mounted.
- The Render deployment currently does not serve the compact session endpoint. When compact setup is unavailable, the preview opens two instances of the original hosted room interface. This fallback uses a shareable room code and the hosted app controls for paste, sync and file upload. To enable compact mode publicly, deploy the ClipMe build that includes the compact route and configure its approved portfolio origins.
- SmartCollege presents authentic student-account captures with synthetic records. Teacher and administrator access need server-issued sessions on an isolated dataset before activation. The five student evidence views include controls for opening the original captures at full size.
- The portfolio uses the verified LinkedIn, GitHub and résumé links. An email button requires a verified address.

## SmartCollege exhibit readiness

The current local portfolio uses SmartCollege's isolated demo gateway from SmartCollege commit `0a63a32`. Four role controls share one application iframe and one synthetic dataset per visitor. The role switch reloads that single document as required by the gateway to clear the previous actor's cache and socket. The expanded link opens a full-size workspace using the current visitor cookie. The previous screenshots remain available as historical project evidence outside the main exhibit.

With a self-hosted SmartCollege client build and server build already present, run these from the portfolio repository in two terminals:

```powershell
node portfolio-preview/smartcollege-gateway.mjs 'C:\path\to\SmartCollge' 5176 10428
```

```powershell
$env:SMARTCOLLEGE_GATEWAY_PORT='10428'
npm run dev -- --host localhost --port 5176 --bypass-lock
```

Open `http://localhost:5176/#smartcollege-live` using the exact hostname. The local Vite server defaults to gateway port 10428. This retains the original browser origin across the proxy.

The public portfolio routes the application, its assets, API calls and Socket.IO polling through the same HTTPS origin with `vercel.json`. The Render service `farhan-smartcollege-demo` builds the pinned SmartCollege revision with the isolated demo patch in `portfolio-preview/render-smartcollege/`. The service uses synthetic local MongoDB workers and a new password per worker. It uses no production database or app credentials. The workspace and polling URLs are distinct from the portfolio homepage and use their canonical no-trailing-slash forms. The Render health check is `/healthz`. The free instance can take longer to respond after inactivity and has two demo worker slots.

Chrome verified all four portfolio role switches, attendance saved by the Class Representative and visible to the Student, an Administrator timetable edit visible to the Teacher, attendance isolation between two browser contexts, reset, and full-size viewing. The embedded workspace passed horizontal overflow checks across six viewport sizes.

### Earlier foundation checks

The SmartCollege checkout at `f0402e8` supplies an architecture specification in `docs/portfolio-demo-spec.md` and a runnable local fixture in `server/demo/run.ts`. The fixture starts one synthetic database for the test process and signs in through the normal authentication flow. The specification defines the security requirements for a visitor demo but does not specify implemented bootstrap, role-switch, reset or expanded-workspace endpoints. The hosted Render app responds to unauthenticated session lookup with HTTP 401.

The portfolio needs a dedicated synthetic service with an implemented first-party contract before it can replace the current exhibit. The required handoff includes the server origin and path prefix, bootstrap and session lifecycle routes, the four role IDs, workspace and expanded routes, CSRF conventions, and asset and socket proxy paths. Verify visitor isolation and cleanup on the dedicated deployment before exposing its Admin workspace.

The SmartCollege foundation suite passed in Chrome against a fresh copy of the local synthetic fixture. Class Representative attendance persisted and appeared in the Student history. Administrator timetable changes appeared across the relevant roles, and teacher assignment updates reached the academic API. These tests used normal sign-in in separate browser contexts. They establish the application workflows separately from one-click role switching, visitor isolation, reset and expansion, which remain unverified for the portfolio.

## Review evidence

### Homepage chapters

The main portfolio opens with the introduction, then Selected Work, Technologies, About Me and Education, and Contact. The work group keeps ClipMe, SmartCollege and the independent frontend projects together. Chapters stay in the native scroll flow. The original Introduction to About Me study remains available at `/entrance-motion/about.html`.

The red period carries the reader from the introduction to the autobiographical content. On desktop, the real intro composition acts as one clipped surface, including the unchanged desk artwork. The period’s first contact drives a damped pull along its edge and reveals the About structure. The second contact sends a distance-based pulse into strokes measured from the responsive text. Each stroke opens vertically to reveal the original HTML line at its final size and position. Small scrolls move the period toward the edge at a controlled rate and can be reversed. A scroll that commits the transition lets the period finish the roll from its visible position before the fall begins. The remaining motion plays on its own clock and aligns the document at About. A deliberate opposing gesture can queue a return after the active transition finishes. The review lab can still scrub every phase. Narrow, short, and reduced-motion layouts use the fully readable chapter in normal document flow.

### About Me and Technologies

About Me and Education are separated by a static 1px divider. Technologies enters through normal vertical scrolling with all thirteen icons and labels visible. Each technology item has a pointer-triggered outline and a small lift on hover. Reduced motion retains the outline.

The earlier ramp and icon assembly are available in the development-only motion review. The following notes describe that study.

Technologies presents thirteen labelled brand marks in four groups. An ordinary scroll gesture starts the sequence with About Me still in place. The rigid divider falls left around its original bottom pivot. A stop at that pivot catches the rod at an angle derived from the period’s position. The period rounds, detaches into a short arc and compresses on contact with the incline. The landing transfers motion into a roll. As it leaves the ramp, the viewport follows the period toward Technologies. The left 15% of the upper rule bends at contact and its recovery determines the upward launch. The impact initiates SVG assembly according to each mark’s measured position. The period lands beside the title and settles into the new square while the groups finish assembling.

The shared controller completes the transition on its own clock and aligns the document at Technologies. Reverse navigation uses a short vertical handoff and restores About Me. Compact and reduced-motion layouts use the same HTML in normal document flow. The development review at `/entrance-motion/technology.html` supports phase scrubbing, logo inspection, reverse playback and quarter-speed review. ClipMe follows through standard chapter navigation.

Desktop pointer navigation groups wheel packets and aligns adjacent chapters below the measured masthead. Taller exhibits retain native scrolling through their contents, and an upward gesture enters a taller exhibit at its bottom edge. Touch uses native proximity alignment for chapters measured to fit. Reduced motion uses native scrolling. The local `?motion=off` comparison keeps navigation active and freezes the editorial scroll treatments.

The desk composition introduces the phone and laptop as a visual reference to ClipMe’s cross-device workflow. The settled device frames show a text placeholder until each live view reports readiness. Both app frames share one room and stay mounted when switching device views on compact screens.

Selected Work and ClipMe share a single desktop chapter. The device row uses the space left after the measured masthead, heading, demo controls and footer. It preserves the frame proportions and a minimum usable desktop size. Shorter windows that need more space retain native scrolling through the exhibit.

The main portfolio uses the hero’s larger type and red editorial rules throughout the light and dark chapters. Selected Work and Technologies use short, scroll-linked alignment while the exhibits remain stationary and readable. SmartCollege reserves the workspace area for the embedded application. It shows a loading message during startup and a skeleton during role switches. The new workspace slides into view once ready, or appears directly with reduced motion. Failed requests show a retry button.

SmartCollege starts when its chapter approaches the viewport or when visitors follow a direct project link. This keeps the gateway’s five isolated worker slots available for visitors who reach the exhibit. Desktop workspace height is calculated from the visible viewport, masthead, role controls and card padding. The app retains its own scroll area. Compact layouts use a shorter workspace and allow the chapter to extend if its content needs more height.

The built-in ImageGen edit used the original workspace photograph as its reference. Prompt: “Remove only the open laptop and reconstruct the exposed wood grain and wall with consistent perspective, texture and sunlight. Keep the 2:1 framing, books, foliage, warm wall, shadows and table edge. Keep the desk clear for the two separately composited devices.” The new plate is `public/projects/workspace-desk.webp`.

### Cinematic entrance

The centered line tracks initialization of the hero font, workspace photograph, and both project demos. It unfolds into four white borders around Farhan's name. The enclosure gives the identity a brief reading hold. The original HTML heading types in place with a cursor, the side borders swing away, and the two horizontal borders follow the heading before bending and leaving on separate paths. The same heading moves into its responsive layout position and holds for 350 ms against black. That hold leads into the introduction and selected work.

The settled letters seed a distance field that reveals the portfolio outward from the glyphs. The wave reaches the navigation, introduction, photograph and project exhibits according to their position in the viewport. The heading returns to its original ink and red period, and project frames created underneath the entrance carry through to the portfolio.

ClipMe readiness requires connected peer status from both validated frames. SmartCollege requires the workspace-ready event from its current frame and role. An unavailable project resolves its startup attempt separately from readiness. The loader releases after a 3.4-second readiness budget if any project is still pending. Pending projects continue in place. Escape and Tab skip the entrance, reduced motion starts with the standard hero, and a refresh resets scroll and replays. Opening a chapter link directly preserves its destination.

Chrome verified the revised sequence at 1440 × 900 and on the production build at 390 × 844 with 260 ms simulated latency, 2× CPU slowdown and blocked or delayed demo requests. The desktop recording measured 16.7 ms median and 16.8 ms p95 animation frame intervals in that run. The tablet reduced-motion check bypassed the entrance. Separate local checks verified both ClipMe peers and the SmartCollege Student workspace.

### Physics entrance review

The development-only `/entrance-motion/` route lets reviewers play or step through each phase at normal, half or quarter speed. The preview uses the current portfolio markup, typography and photography. Demo controls shown in the preview are static because the lab creates no ClipMe rooms or SmartCollege sessions.

The short line gives loading feedback with a fixed origin. At completion it compresses on contact and holds steady for 280 ms after the recoil. The connected frame opens vertically at the line’s width and holds at full height for 230 ms. The two side strokes bow outward to start the width expansion. The flex softens within the outer ends of the top and bottom rails, leaving their middle spans straight. The ends overshoot and recoil before the frame settles into the rectangle that frames the name. Once its edges settle, a continuous vertical cursor reveals the name with a soft leading edge that sharpens as it passes. The cursor's position drives the reveal mask before the semantic HTML heading takes over for the reading hold. The cursor takes 145 ms to sweep back to the left latch, with a soft trail that follows its direction and fades as it slows. The return leaves the heading readable and transfers the motion into a flex along the top rail. Both sides rotate around fixed lower pivots and settle against the bottom rail. The lab can replay or scrub the same movement.

The wordmark holds still while the sides rotate around their fixed pivots. It starts leftward on the same release as the rails. Each strip of the connected glyph mesh follows one complete orbit at its arc-length offset in the original font. The orbit travels across the viewport to meet a leftward S-curve with a shared horizontal tangent. The straight approach progressively restores the responsive hero spacing as each glyph reaches it. Each rail builds curvature from its original tangent, follows a circular arc, then eases into its exit tangent. The upper rail keeps pulling right and the lower rail keeps pulling left while their full lengths follow the curves. In the development lab, enable **Orbit guides** to inspect the path, glyph anchors, tangent arrows, local bend radii, transformed ink outlines, and sampled spacing between glyphs and rails.

The lowercase i keeps its white circular dot from the first reveal through the orbit and settlement. The falling red period hits it off-centre, squaring the white dot and starting a single turn. On ground contact the period rocks slightly and returns to the same face as an irregular wave expands across the portfolio. The outline changes shape as it moves away from the impact point.

The deterministic lab clock is about 13.6 seconds, including a 4-second loading study and a half-second pause at 10%. The main portfolio now shares the lab’s variant C renderer. The line gives feedback while the live projects, heading font, and hero image initialize. Failed or slow projects can finish independently after the entrance’s bounded wait. Escape or Tab skips the sequence. Reduced motion and direct section links open the content immediately.

Chrome at 100% zoom covered 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080, 768 × 1024, 390 × 844 and 320 × 700. The walkthrough verifies the initial text draft, live status, clipboard copy, bidirectional text and file transfers, downloaded bytes, room reset and SmartCollege attendance evidence. The viewport check covers mobile device switching, all five student evidence selectors and navigation.

In the final unthrottled local Chrome navigation, DOMContentLoaded was 69 ms and first contentful paint was 604 ms. The portfolio transferred approximately 837 kB of response bodies after scrolling the page, including deferred project captures. The local ClipMe app transferred approximately 611 kB during that visit. These are local development measurements. A separate browser check verified the hosted fallback with compact setup blocked and observed no Three.js requests from the portfolio.

## Workspace photograph

Generated with the built-in ImageGen tool and saved as `public/projects/workspace-hero.webp` at 1440 × 720. The original stays in the generated-images directory. Prompt used:

> Generate only the wide editorial photograph for a developer portfolio hero. Photorealistic natural workspace, wide approximately 2:1 framing. A light oak desk goes across the lower fifth, with two small dark hardcover books on the left, a thin open unbranded graphite laptop near the lower center-right viewed from the front at a slight angle, its screen dark, and green pothos trailing down on the far right. Warm ivory plaster wall and clear low afternoon sunlight from the left casting large diagonal window and leaf shadows on the wall. Muted warm beige, deep greens and calm editorial composition. Camera at seated desk height. All critical objects comfortably within a centered 2:1 crop. Crisp materials, authentic understated photography. No people, text, icons, graphics, interface, montage, or borders.

## ClipMe device frames

Generated separately with the built-in ImageGen tool and optimized as `public/projects/clipme-phone-frame.webp` and `public/projects/clipme-laptop-frame.webp`. Screen placement is defined in CSS and the frame artwork sits behind the live ClipMe iframes.

**Phone prompt**

> A single realistic front-on portrait phone mockup frame, for an actual live website to be inserted into its screen. Tight straight-on orthographic symmetrical view, NO perspective or skew. Reference styling: modern black glass phone with narrow brushed graphite and dark silver polished metallic edge, delicately reflective double metal rim, fine edge highlights, rounded outer corners around 12% of phone width, tiny volume buttons projecting left and short power switch right. Screen bezel very thin and even, mostly jet black. Glossy black camera island pill at very top center, with a very subtle tiny lens detail. The entire display behind the camera island must be uniform near-black navy, blank with no reflections across the blank screen. Device occupies 95% of portrait image width and 96% height, centered, full silhouette visible. Rough outer aspect 0.49 width/height. Transparent backdrop, isolated no ground scene. Crisp high-end commercial device photo, detailed finish, no words, no marks, no logo, no UI.

**Laptop prompt**

> A single realistic open laptop mockup frame isolated on transparent background, like a luxury silver 14-inch notebook. Exact straight-on frontal orthographic view, symmetrical, no angled perspective, no skew. Entire physical display with very narrow charcoal-black bezels, refined metallic graphite double rim and gently rounded top corners, with a tiny single webcam dot centered in the top bezel. The display is uniform dark navy blank and a flat perpendicular rectangle, approximately 16:10. Wide brushed silver metallic laptop base below the display extends about 5% of overall width on each side, slim with a softly beveled stepped edge, central finger recess and precise highlights and subtle shadows. Only the side-on thin lip of the base is visible, no keyboard, same clean showroom appearance as a premium foil product photograph. Object tight within a landscape image, 96% image width and 93% height, centrally placed, entire base and display visible. Transparent background. No words, no marks, no UI, no props.

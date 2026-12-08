# Reference-led portfolio preview

The reference sets the ivory palette, forest-green controls, red name accent, two-column hero, bordered project exhibits and left-aligned project information. The interactive device dimensions and native controls adapt to the viewport. The preview is available at `/portfolio-preview/` on the Vite development server.

## Application boundaries

- ClipMe uses the original compact React interfaces with the local ClipMe application server during review. The server issues a protected room and separate device credentials. The preview validates the server-provided frame URLs and accepts status and transfer messages only from the matching frame, origin and room. The desktop and phone views share a room, and switching devices keeps both frames mounted.
- The Render deployment currently does not serve the compact session endpoint. When compact setup is unavailable, the preview opens two instances of the original hosted room interface. This fallback uses a shareable room code and the hosted app controls for paste, sync and file upload. To enable compact mode publicly, deploy the ClipMe build that includes the compact route and configure its approved portfolio origins.
- SmartCollege presents authentic student-account captures with synthetic records. Teacher and administrator access need server-issued sessions on an isolated dataset before activation. The five student evidence views include controls for opening the original captures at full size.
- The portfolio uses the verified LinkedIn, GitHub and résumé links. An email button requires a verified address.

## Review evidence

### Homepage chapters

The introduction, ClipMe, SmartCollege, other projects, and About and Connect each have a viewport-height reading area below the navigation. Browser-native proximity snapping aligns nearby chapter boundaries beneath the navigation. Longer exhibits retain their natural scroll range, and reduced motion disables the snapping.

The desk composition introduces the phone and laptop as a visual reference to ClipMe’s cross-device workflow. The hero artwork stays in the photograph, and the device screens in ClipMe render the actual embedded app. Both app frames stay mounted and preserve the same room as the visitor scrolls through the portfolio.

The built-in ImageGen edit used the original workspace photograph as its reference. Prompt: “Remove only the open laptop and reconstruct the exposed wood grain and wall with consistent perspective, texture and sunlight. Keep the 2:1 framing, books, foliage, warm wall, shadows and table edge. Keep the desk clear for the two separately composited devices.” The new plate is `public/projects/workspace-desk.webp`.

### Physics entrance review

The development-only `/entrance-motion/` route lets reviewers play or step through each phase at normal, half or quarter speed. The preview uses the current portfolio markup, typography and photography. Demo controls shown in the preview are static because the lab creates no ClipMe rooms or SmartCollege sessions.

The short line gives loading feedback with a fixed origin. At completion it compresses on contact and holds steady for 280 ms after the recoil. The connected frame opens vertically at the line’s width, holds at full height for 230 ms, then widens quickly. Once its edges settle, a continuous vertical cursor reveals the name with a soft leading edge that sharpens as it passes. The cursor's position drives the reveal mask before the semantic HTML heading takes over for the reading hold. The cursor takes 145 ms to sweep back to the left latch, with a soft trail that follows its direction and fades as it slows. The return leaves the heading readable and transfers the motion into a flex along the top rail. Both sides rotate around fixed lower pivots and settle against the bottom rail. The lab can replay or scrub the same movement.

The wordmark holds still while the sides rotate around their fixed pivots. It starts leftward on the same release as the rails. Each strip of the connected glyph mesh follows one complete orbit at its arc-length offset in the original font. The orbit travels across the viewport to meet a leftward S-curve with a shared horizontal tangent. The straight approach progressively restores the responsive hero spacing as each glyph reaches it. Each rail builds curvature from its original tangent, follows a circular arc, then eases into its exit tangent. The upper rail keeps pulling right and the lower rail keeps pulling left while their full lengths follow the curves. In the development lab, enable **Orbit guides** to inspect the path, glyph anchors, tangent arrows, local bend radii, transformed ink outlines, and sampled spacing between glyphs and rails.

The lowercase i keeps its white circular dot from the first reveal through the orbit and settlement. The falling red period hits it off-centre, squaring the white dot and starting a single turn. On ground contact the period rocks slightly and returns to the same face as an irregular wave expands across the portfolio. The outline changes shape as it moves away from the impact point.

The deterministic lab clock is about 13.6 seconds, including a 4-second loading study and a half-second pause at 10%. The main portfolio now shares the lab’s variant C renderer. The line gives feedback while the ClipMe demo, heading font, and hero image initialize. A failed or slow demo can finish independently after the entrance’s bounded wait. Escape or Tab skips the sequence. Reduced motion and direct section links open the content immediately.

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

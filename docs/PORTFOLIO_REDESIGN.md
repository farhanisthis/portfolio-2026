# Reference-led portfolio preview

The reference sets the ivory palette, forest-green controls, red name accent, two-column hero, bordered project exhibits and left-aligned project information. The interactive device dimensions and native controls adapt to the viewport. The preview is available at `/portfolio-preview/` on the Vite development server.

## Application boundaries

- ClipMe uses the original compact React interfaces with the local ClipMe application server during review. The server issues a protected room and separate device credentials. The preview validates the server-provided frame URLs and accepts status and transfer messages only from the matching frame, origin and room. The desktop and phone views share a room, and switching devices keeps both frames mounted.
- The Render deployment currently does not serve the compact session endpoint. When compact setup is unavailable, the preview opens two instances of the original hosted room interface. This fallback uses a shareable room code and the hosted app controls for paste, sync and file upload. To enable compact mode publicly, deploy the ClipMe build that includes the compact route and configure its approved portfolio origins.
- SmartCollege presents authentic student-account captures with synthetic records. Teacher and administrator access need server-issued sessions on an isolated dataset before activation. The five student evidence views include controls for opening the original captures at full size.
- The portfolio uses the verified LinkedIn, GitHub and résumé links. An email button requires a verified address.

## Review evidence

Chrome at 100% zoom covered 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080, 768 × 1024, 390 × 844 and 320 × 700. The walkthrough verifies the initial text draft, live status, clipboard copy, bidirectional text and file transfers, downloaded bytes, room reset and SmartCollege attendance evidence. The viewport check covers mobile device switching, all five student evidence selectors and navigation.

In the final unthrottled local Chrome navigation, DOMContentLoaded was 69 ms and first contentful paint was 604 ms. The portfolio transferred approximately 837 kB of response bodies after scrolling the page, including deferred project captures. The local ClipMe app transferred approximately 611 kB during that visit. These are local development measurements. A separate browser check verified the hosted fallback with compact setup blocked and observed no Three.js requests from the portfolio.

## Workspace photograph

Generated with the built-in ImageGen tool and saved as `public/projects/workspace-hero.webp` at 1440 × 720. The original stays in the generated-images directory. Prompt used:

> Generate only the wide editorial photograph for a developer portfolio hero. Photorealistic natural workspace, wide approximately 2:1 framing. A light oak desk goes across the lower fifth, with two small dark hardcover books on the left, a thin open unbranded graphite laptop near the lower center-right viewed from the front at a slight angle, its screen dark, and green pothos trailing down on the far right. Warm ivory plaster wall and clear low afternoon sunlight from the left casting large diagonal window and leaf shadows on the wall. Muted warm beige, deep greens and calm editorial composition. Camera at seated desk height. All critical objects comfortably within a centered 2:1 crop. Crisp materials, authentic understated photography. No people, text, icons, graphics, interface, montage, or borders.

# Learning notes
For each implementation milestone explain concepts in plain language, relevant files, why choices were made, trade-offs and a small exercise the owner can perform independently. Cover React rendering, TypeScript, WebGL scene/camera/materials, coordinate systems, scroll timelines, interpolation, accessibility, performance and Git workflow. Distinguish what the owner understands from what AI implemented. Do not claim mastery based on generated code.

## Foundation

React renders the portfolio into the HTML mount point through `src/main.tsx`. TypeScript checks how the components share inputs before Vite builds the site. The Git foundation is on `main` and the review work is on `develop`. Try `git log --oneline --all --decorate` to see where those branches diverged, then run `npm run typecheck`.

## Motion prototype

In `src/Sculpture.tsx`, the Y axis moves pieces vertically and the Z axis is the camera’s depth axis. Materials reflect the procedural light panels. `src/motion.ts` maps native scroll positions to a paused timeline and seeks to the matching point. The same scroll position produces the same pose in either direction. `src/App.tsx` keeps the reading experience in HTML and loads the heavier scene only when it can be used.

Open the motion inspector, scroll until the stack separates, and then scroll back. Watch the camera’s Z value as you move and confirm it returns to its starting value. Then enable reduced motion in your browser or OS and revisit the same chapter to see the static version. These are exercises for the owner. The implementation was created with Codex.

The revised model in `src/Workstation.tsx` uses separate Three.js groups for the monitor, board and keyboard. Its screen is drawn onto a texture from `src/terminal.ts`, which also supplies the static screen. Try changing one label in that file and checking the same chapter with and without motion.

# Agent Instructions

- Use Yarn (Berry) for installs and scripts; avoid npm/npx.
- Keep Node engines at 23.11+ and avoid PnP (node-modules linker only).
- Prefer named exports and named functions for exported/pure utilities.
- Avoid default exports, avoid semicolons, and keep lines under 120 chars.
- Log unexpected early returns or invalid inputs with `console.debug`.
- Run `yarn typecheck` after code changes when reasonable.

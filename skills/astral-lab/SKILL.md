---
name: infinite-canvas-astral-lab
description: Navigate the Astral Cooperative, deploy a miniature instrument station and connect authorized samples.
---

# Astral Cooperative

Use the checked-out CLI and the studio's PORT. Run `node ic.mjs health`, `node ic.mjs apps` and `node ic.mjs view`. The default public map uses fictional measurements. Treat them as simulations.

* Inspect the canvas with `node ic.mjs see viewport.jpg`. Locate instruments by name and ID. Use `node ic.mjs go app-0` to fly connected viewers to Agent Wayz when navigation was requested. The optical path runs through sea, light, rail, tea, cup, artist and canvas-feed.
* Choose **Lab apps → Launch a probe** or use Local tools with “Launch a probe called Aurora”. A station appears near the current view. Its orbit, crew, flight deck and three instruments can be edited independently. To plan programmatically, import `probe` from public/probe.js. Supply parent ID, local position, units per screen pixel, mission number and optional name. Send the resulting operations through the batch API.
* Use an authorized numeric series for a pulse, bars or wave instrument. Keep credentials, personal data and source URLs outside the document. Test on a copy first. `node ic.mjs feed app-4 '[122,124,128,146]'` replaces the displayed series, including its previous data. Check the feed in the app directory or through `node ic.mjs apps`. To restore the simulator, run `node ic.mjs feed app-4 mock`.
* Use `node ic.mjs watch` to track changes. Update only the intended instrument and re-read its version on conflict. A route is a five-step state machine. Set value.step between 0 and 4 while preserving the other value fields and supplying the expected version. Never treat advancing a simulated route as completing a real job.

---
name: infinite-canvas-galactic-mind
description: Explore a local research graph, follow verified links and annotate the same object along multiple routes.
---

# Work on the vector board

Use the owner's running instance and its port. The vector studio defaults to 4179. A fresh `npm run mind` shows the open-source module graph. A configured studio can expose private material. Keep its output on this computer unless the owner specifically asks to share it.

1. Set `PORT` in this shell. Run `node ic.mjs health`, `node ic.mjs inside sea` and `node ic.mjs view` to identify the workspace, current object, local camera, selection and route. When needed, request a temporary viewport capture with `node ic.mjs see /path/to/private-preview.jpg`.
2. Search with `node ic.mjs find QUERY`. Use `inside ID` for immediate children, source, status and directed links. Distinguish a dated projection from a live feed. Do not infer an implementation or relationship solely from a label, geometric proximity or a decorative fiber.
3. Use `node ic.mjs trace FROM TO` to get the shortest connected path. Check each edge's type, explanation and direction. An empty route means that this graph does not establish one. When the owner requests navigation, use `node ic.mjs follow FROM TO` and verify the resulting `view`. The command affects all viewers. Use `go ID` to take the canonical route.
4. To draw, use the actual destination ID from `view.space` as parent. Preserve generated records. Use a separate vector layer and atomic operations as described in the [drawing](../draw/SKILL.md) and [code](../code/SKILL.md) skills. To bookmark a linked destination, save the camera together with its chain. Keep every repeated occurrence in order.
5. Verify a new revision with `changes REV` and read the affected branch. To refresh a connected source use `node ic.mjs refresh`. A failed refresh leaves the last good snapshot available. Report it as stale. Never bypass a changed adapter fingerprint.

See [vector board details](../../docs/MIND.md) and [agent API](../../docs/API.md).

Treat generated context shortcuts as optional. A relation targeting a visited ancestor is a return. Prefer a direct return to the prior occurrence unless the owner wants another nested visit. The local UI offers Shift-click or an explicit continue button. Use the [presentation skill](../present/SKILL.md) for frame-based tours.

When describing the interactive map, use **Connections** for evidence between regions. A pair groups links in both directions. Read the individual source and destination before asserting direction. Use **Trace link** to traverse the actual relation. Spokes around a collection are record shortcuts. For a walkthrough press **M**, choose a child by name and use **Open on canvas** before editing. Preserve the resulting chain, including any repeated placements.

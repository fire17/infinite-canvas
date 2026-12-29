---
name: infinite-canvas-present
description: Author and verify ordered camera frames on an existing board, preserve visited portals, drive a shared viewer and prepare presentation exports.
---

# Present an existing board

1. Identify the requested running board. Set PORT to its loopback port, usually 4179 for a research map or 4178 for the illustrated studio. Set IC_ACTOR to an agent identifier. Read `node ic.mjs health`, `node ic.mjs view` and `node ic.mjs stories`.
2. Match names with `node ic.mjs find QUERY` on the research board or inspect `node ic.mjs state`. Prefer one coherent route with unique destinations unless a return or a second camera is useful. Preserve deliberately repeated placements. Automatic context IDs are legacy shortcuts.
3. Build a new path with `node ic.mjs story "Walkthrough" sea sphere-mind sphere-cloud`. The command returns the committed revision and the new property ID. Use the owner's actual IDs.
4. For custom frames, use `public/story-model.js`. Construct a Graph from a state snapshot, call capture with the actual space, camera and chain, and verify each frame with locate. Use saveStory with the latest existing node to update it. Submit the operation to the normal batch endpoint with the actor ID. On a version conflict reload, reconcile by frame key and retry only the intended edits.
5. Read the revision and check order, missing destinations and notes. If the user requested navigation, run `node ic.mjs frame STORY_ID 2`. This moves all connected viewers to the second frame. Verify the new position through view. The UI's Present action starts stage controls locally.
6. For file exchange follow the [format table](../../docs/PRESENT.md). PPTX and JSON contain private notes. Avoid publishing recordings or private exports without specific authorization.

The same graph operations work from any harness capable of local HTTP or shell execution.

---
name: infinite-canvas-vision
description: "Read the current artboard and selection for an authorized visual task."
---

# Infinite Canvas · Vision

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Run `node ic.mjs see /tmp/view.jpg` and examine that file using your harness’s image reader. The JSON contains space, zoom, selection, world bounds and resolution. A point at fraction u of the image maps to `left + u * (right - left)` on X and similarly on Y. Preserve existing ink. The frame is the last shared canvas, excluding the controls. If paused, request that the owner enable local view sharing. Keep snapshots private.

See [the protocol](../../docs/API.md) for payloads and error handling.

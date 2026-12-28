---
name: infinite-canvas-feedback
description: "Collect and review recordings explicitly submitted to a local lab."
---

# Infinite Canvas · Feedback

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

The owner starts Record, selects mic or tab capture and submits after preview. Never start system capture on the owner’s behalf. Use `node ic.mjs lab` to list the inbox and `node ic.mjs watch` to await new arrivals. Read only the selected recording and matching JSON in `IC_HOME` or `.RSI/local`. Obtain explicit approval for any outside sharing. Summarize requested revisions with route milestones and verify against the same view.

See [the protocol](../../docs/API.md) for payloads and error handling.

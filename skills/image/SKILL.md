---
name: infinite-canvas-image
description: "Generate or import an isolated canvas layer with transparency."
---

# Infinite Canvas · Image

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Use a configured image provider only for an authorized request. From the studio select the sparkle, then APIPlan Image. The prompt sends a reduced frame to the configured provider. Center the camera or select a layer before submitting. Preserve native alpha. A white matte is removed only if the upper left corner qualifies. Inspect the result on a dark background. Alternatively use your harness’s image tool with transparent background and insert the local PNG with `node ic.mjs image sea sprite.png '{"x":10,"y":20,"w":180,"h":180}'`. Never include credentials or profile files.

See [the protocol](../../docs/API.md) for payloads and error handling.

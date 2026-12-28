---
name: infinite-canvas-draw
description: "Draw strokes, shapes, editable text and pressure data."
---

# Infinite Canvas · Draw

Run from the repository with the local studio active. Respect the owner's scope and use the same PORT as the studio.

Check `node ic.mjs view` for the parent ID. Use `node ic.mjs draw sea '[[-80,10,0.2],[0,-60,0.8],[80,10,0.3]]' "#ffd769" 6` for a line. Use `node ic.mjs add sea text Caption '{"x":0,"y":200,"w":280,"h":64,"color":"#ffffff","value":"Low tide"}'` for text. Kinds rect and circle use center x,y, dimensions w,h and an optional filled boolean. To animate a progressive stroke, add one stroke and send successive `set` operations with growing local points.

See [the protocol](../../docs/API.md) for payloads and error handling.

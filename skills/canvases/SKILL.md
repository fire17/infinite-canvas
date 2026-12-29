---
name: infinite-canvas-canvases
description: Create boards, link or copy branches, and assemble reading boards in an existing Infinite Canvas studio.
---

# Work across canvases

Use the owner's running studio. PORT defaults to 4178 for art. Use 4179 for the local research studio unless the owner selected another port. Keep private information and screenshots local. Public builds use the project's module graph.

1. Read the view and canvases. The view's canvas identifies the visible board. Its space identifies the current owner of new objects. The chain distinguishes entrances into the same record.
2. Resolve source and destination IDs using find, inside or state. Verify source dates and check whether the projection is stale. Source records are read-only. An annotation under a linked source appears through every placement.
3. For shared updates use link. For an independent working branch use copy. For a reading list give reading one to six research IDs in order. Record the returned IDs. The first ID identifies the root of a new board or transferred branch.
4. Verify via references, state or inside. For an interactive handoff, go to the board or send a validated placement chain with the go endpoint. Navigation affects connected viewers.
5. After a revision conflict, fetch the graph and re-evaluate the intended placement. A missing source needs a replacement decision. Never silently bind by name.

Example using only the public module graph in a local source studio.

~~~sh
export PORT=4179
node ic.mjs view
node ic.mjs canvases
node ic.mjs find core.js
node ic.mjs reading "Code review" work-core work-boards
node ic.mjs references work-core
~~~

Use the ID returned by reading as the destination in further commands. For scripted batches import the portable operations in public/boards.js. Commit them through POST /api/ops with the revision you read. Do not write to the database directly.

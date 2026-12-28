# Studio memory

The local server creates a private directory here named `local`. Set `IC_HOME` to put it on a different disk. The browser-only builds store the graph in IndexedDB. These stores are independent.

* `canvas.sqlite` contains the current object graph, the ordered commit log with actor, note and changed records, and agent milestones. SQLite owns its WAL and shared memory files. Use the CLI to read the live state.
* `node ic.mjs graph` lists parent and link edges. `history` lists recent activity. `changes 0` returns the first batch of changes. Continue from the last returned revision until the head. `route` lists agent milestones.
* Images use a content hash. Temporary provider working directories are removed after each request. Clips explicitly sent from Review arrive as `lab-*` with a JSON sidecar. An attached lab agent can listen for the `lab` event and read the named file. No automatic outside upload or model invocation occurs.
* Report project work with a short route for each task. Never copy credentials, hidden reasoning, unrelated files, chat transcripts or personal recordings into Git. The runtime records requests submitted through its interfaces, not an agent's private workspace activity.
* Stop the studio before copying the whole local directory for a consistent backup, including assets. Use Export world for a portable document without logs. Commit history can contain earlier versions of deleted objects. There is no automatic retention limit.

## Research workspaces

The vector studio uses a separate annotations.sqlite in its own home directory. Generated research records are reconstructed from the selected source. Keep the projection, adapter, recordings and local state outside the public project files. See [the storage guide](../docs/MIND.md).

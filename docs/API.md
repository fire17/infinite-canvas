# Studio protocol

The local studio runs on the IPv4 loopback interface at port 4178. It is for trusted processes on one computer. Anyone with local access can read its canvas and call its APIs. Do not forward or publicly proxy the port. A host/origin check, a per-process session header and a same-origin resource policy limit browser cross-site requests. This is not an identity or team authorization system.

## Observe, change and verify

Use Node 22.13 or later from the repository. No runtime packages are required.

```sh
node ic.mjs health
node ic.mjs graph
node ic.mjs view
node ic.mjs see /tmp/artboard.jpg
node ic.mjs go light
node ic.mjs draw light '[[-160,15],[-10,-50],[140,32]]' '#ffa73b' 7
node ic.mjs add light space 'Workshop' '{"x":120,"y":30,"w":240,"h":135}'
node ic.mjs route '{"title":"Studio","steps":["Draw","Verify"],"index":1,"status":"done"}'
```

A browser must be open for navigation and viewport capture. The most recently sharing tab supplies a JPEG of the artboard without UI, plus bounds and selected ID. Disable sharing in the sparkle menu. This controls the preview, not access to saved graph data. The API server stays local even when the public website is open. The public site cannot access that server.

## Web requests

Read `GET /api/session` and include its token in `X-Canvas-Token` on each POST. Never log the token. The CLI does this automatically. Requests are JSON unless explicitly binary.

| Path | Method | Meaning |
| --- | --- | --- |
| /api/state | GET | Complete flat graph with revision |
| /api/graph | GET | IDs, names, kinds, parent edges, return links and versions |
| /api/view, /api/frame | GET | Most recent local viewport context and JPEG |
| /api/ops | POST | Atomic edit. Returns event and inverse operations |
| /api/changes?since=0 | GET | Up to 100 newer events and current head |
| /api/events | GET | Server-sent edit, beat, go, route and lab messages |
| /api/go | POST | Destination ID and optional camera. Broadcasts to connected tabs |
| /api/asset | POST | Raw PNG, WebP or JPEG bytes up to 20 MB. Returns src |
| /asset/HASH | GET | Local image bytes |
| /api/route | GET, POST | Last 50 agent milestones or new route update |
| /api/health, /api/history | GET | Service counters or last 100 change summaries |
| /api/lab | GET, POST | Inbox listing or raw WebM/MP4 clip up to 150 MB |
| /api/agent | POST | Opt-in provider request with mode, prompt, view and base64 JPEG frame |

### Atomic edit

Save this as `draft.json`, then run `node ic.mjs batch draft.json`. Change the IDs for a second run.

```json
{
  "note": "Add a room and its temperature",
  "ops": [
    {"op":"add","id":"atrium","data":{"parent":"sea","kind":"space","name":"Atrium","x":250,"y":30,"w":96,"h":54}},
    {"op":"add","id":"temp","data":{"parent":"atrium","kind":"chart","name":"Temperature","x":0,"y":0,"w":440,"h":280,"value":{"data":[19,20,21,22],"unit":"°C"}}}
  ]
}
```

The HTTP body may also include `actor` and `base`. Set `IC_ACTOR` when using the CLI. `base` rejects a stale document revision. A single operation can use `ifVersion` for a record-level precondition. HTTP 409 means read, reconcile, and retry deliberately. One writer wins a race for the same version. Omit the precondition only when last writer wins is acceptable. Deleting a node removes descendants. A root delete and cyclic hierarchy are invalid. The server assigns versions. Updates are shallow, so send the entire new value when changing a nested field.

```sh
node ic.mjs go atrium
node ic.mjs set temp '{"value":{"data":[22,23,24],"unit":"°C"}}'
printf '%s\n' '{"op":"set","id":"temp","data":{"name":"Roof temperature"}}' | node ic.mjs stream
node ic.mjs watch
```

The CLI accepts individual operations, arrays or envelopes per line. Each line is acknowledged after persistence. Use batches to amortize JSON and disk overhead. HTTP edits are limited to 8 MB and 10,000 operations per transaction. A slow event client is disconnected above 4 MB queued output. Resynchronize by applying changes since the last revision or fetch a fresh state. Heartbeats are sent every 15 seconds. Each tab has in-memory undo history for up to 80 local commands. There is no distributed merge of conflicting values.

## Visual schema

Each node has an ID, a parent ID, an optional JSON value, a kind, a name and centered x/y/w/h bounds. IDs contain letters A–Z or a–z, digits, underscores or hyphens. The root is `sea`. Coordinates increase to the right and down. Each node can be entered and can have children. Bookmark values are cameras. Arbitrary JSON can live in a property without rendering on its parent. Set `schema.type` to object, array, string, number or boolean for a simple runtime check. Built-in renderers validate their own fields. Additional fields are preserved.

Spaces support built-in art, a local asset reference, or a blank background. Strokes have local points relative to their center and a brush width. Rectangles, circles and text use six-digit hex colors. A chart takes a bounded numeric array and an optional unit. Sample charts with simulate enabled visibly oscillate around the last number. Set simulate false and supply new values for a real feed. Building values have floors and rooms. Add room portals for details. Renderers are trusted project code. The command endpoint never evaluates user JavaScript.

For an external provider run a local agent with the [skills](../skills/README.md) and the API. The built-in image adapter executes a configured `imagine` command as an argument vector. The vision adapter invokes `ask` or the executable named by IC_ASK. Neither endpoint accepts a shell command or provider credential in an edit.

## Astral instruments

Run `node ic.mjs apps` for instrument IDs, sources and readings. A numeric instrument takes a bounded array of finite numbers, oldest first. Each update replaces that instrument's samples. This example is suitable for a disposable studio.

```sh
node ic.mjs go app-4
node ic.mjs feed app-4 '[122,124,128,146]'
node ic.mjs apps
node ic.mjs feed app-4 mock
```

For a continuous feed, send ordinary versioned set operations through the existing stream or HTTP interface. Read the current node and retain unrelated value fields. Set value.source to external, value.data to 1–8192 samples and value.hold to null. Use pulse, bars or wave for numeric measurements. The canvas samples up to 48 readings, using a stride of 1, 3 or 10. The directory reflects the latest point. The canvas displays FEED for an externally supplied series and SIMULATED for the seeded generator. These labels indicate the origin of a series, not its accuracy or freshness.

A route instrument uses step 0–4 for Discover, Plan, Build, Review and Ship. Its on-canvas controls write ordinary transactions to the graph. A paused simulation stores its reference time in hold. Mock readings are computed from the clock, seed and base on each client, so idle simulations generate no database traffic. Clock drift between devices can give slightly different simulated values.

To lay out illustrations, use the sheet and cell keys from public/lab.js. A station, sprite or lens may have its own children. Its width always spans 1,600 internal units. Hero artwork and neighboring objects remain fixed while the camera changes scale. The 3D overview shows major destinations and the active branch. The app directory includes every instrument.

A monitor is a second view of an instrument. Its value.target is the node ID of an app. The twelve rooms under crew each contain a separate terminal with a monitor. Actions on that screen are committed against the original app. Removing the target leaves a disconnected screen. Importing a canvas remaps internal monitor references.

## Research board

Start with `npm run mind`. Set `PORT=4179` for the CLI. The studio checks user-selected data locally. The [vector board guide](MIND.md) describes how to connect a source.

| Method | Path | CLI | Response or effect |
| --- | --- | --- | --- |
| GET | /api/research?q=QUERY | find QUERY | Up to 100 matching records |
| GET | /api/research?id=ID | inside ID | Record, child list, counts, outgoing and incoming references, refresh timestamp |
| GET | /api/research?id=FROM&target=TO | trace FROM TO | Shortest connected path and a replayable placement route |
| POST | /api/go | follow FROM TO | Send the returned route to connected viewers |
| POST | /api/research/refresh | refresh | Re-read the source and report whether it changed |

A route holds `id` and `chain`. Each chain item is the ID of a placement under the previous destination, starting at the root. The final placement must resolve to the supplied ID. A disconnected route is null. The view includes the placement chain so the client can return through the same gateway.

Source-derived nodes reject edits. Add a new node to the destination's ID to annotate it. Local refresh uses the same edit revision until the next explicit edit. Subscribe to the `research` event for a changed projection, then read the current state again. A `researchError` event signals an automatic refresh failure.

## Stories

Stories use the same atomic operations, history and event stream as other objects. Each is a property under sea with `value.format` equal to `infinite-canvas/story-1`. The fields and bounds live in [story-model.js](../public/story-model.js). A frame has a stable key, a space, a camera, a route chain on research boards and optional presentation metadata. Frame discussions are child properties keyed by frame ID. On edits send the observed version as ifVersion and re-read after a conflict.

```sh
export PORT=4179
node ic.mjs story "System tour" sea sphere-mind sphere-study
node ic.mjs stories
node ic.mjs frame STORY_ID 2
```

The frame command sends a verified destination to connected clients through the existing go endpoint. The index starts at one. It leaves the presentation UI under local control.

## Canvases and references

Each additional canvas is a top-level object of kind `canvas` under sea. It is absent from the ordinary drawing list of sea. A reference is a placement with its own transform and a destination ID in value.target. Open a placement through its parent chain. The final space ID must equal the resolved target. Use the original ID for edits inside it.

| CLI | Operation |
| --- | --- |
| canvases | List studio roots, names and direct layer counts |
| canvas NAME [paper] | Create a named board. The default background is midnight. |
| link SOURCE DEST | Place a live reference to an object or whole board |
| copy SOURCE DEST | Copy a branch with remapped IDs |
| reading NAME SOURCE... | Build a new linked reading board from up to six records |
| references ID | List inbound placements and their owning boards |

The CLI builds operations from GET /api/state with [boards.js](../public/boards.js) and commits them via POST /api/ops with an optimistic base revision. Each transfer is one transaction. A request is limited to 10,000 operations and 8 MB of JSON. The browser can undo a transfer made in its own editing session.

GET /api/session includes refreshed, changedAt, stale, refreshMs and sourceVersion for configured sources. Times are Unix milliseconds. The version identifies input content separately from the annotation revision. The event stream sends checked on successful checks without a content change, research on changed data and researchError on failure. On reconnect fetch the session and state even when the edit revision is unchanged. Set IC_REFRESH_MS in milliseconds to adjust the interval, with a minimum of 1,000.

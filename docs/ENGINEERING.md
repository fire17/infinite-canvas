# Engineering notes

## One graph, many lenses

The API, the CLI and the editor use the same transaction model in public/core.js. Graph nodes are stored flat, with a parent index and a per-parent cache sorted by layer order. Validation and descendant deletion use explicit work lists. Each operation stages the old value and invokes the durable commit before advancing the revision. The server is a single SQLite writer. HTTP and stream handling run in a separate process from the browser. SQLite commits are synchronous on that server. Heavy work in a provider subprocess is asynchronous and limited to three active requests.

The renderer traverses a single retained graph in layer order. Art is decoded into transparent cutouts once at startup. A procedural star chart anchors the drawing. No portal requires a second view, crossfade or expanding mask. The camera switches local coordinate systems when entering a node. Child coordinates equal (parent point − center) × 1600 / width. Child zoom equals parent zoom × width / 1600. The renderer first solves the camera chain up to the root and then traverses downward with an explicit stack. Cached subtree radii include objects beyond a parent's bounds. Off-screen and subpixel branches are skipped. Large images sample the visible source region.

The browser test freezes simulated time and compares the canvas channels on both sides of all six coordinate changes. This also catches accidental changes to layer order. The sky is generated once per page. The interactive surface is capped at a pixel ratio of two and about 6.5 million pixels. The local agent can place individual transparent sprites using the same commands a user can edit later. Simulated instruments update from a clock without writing a transaction every second.

The map projects the graph in 3D with yaw, pitch and perspective onto a 2D canvas. The miniature cooperative building uses an animated 2D section. Room positions, chart data and camera bookmarks can be modified with the same protocol. This version does not include a free-flight 3D mesh engine. The illustration and data examples are fictional.

## Blood experiment

[Anomaly's Blood](https://github.com/anomalyco/blood) is used for anchoring, coordinate changes and visibility. The tiny, stateless WASM module has no imports. Tests compare the actual exports with the JavaScript fallback. This isolates the pre-alpha compiler from the persistence and rendering contracts. No performance advantage over JS is assumed.

Recompile with Blood 0.0.25, Clang 20 and wasm-ld on PATH. Override BLOOD_CC and BLOOD_WASM_LD if necessary.

```sh
cd lens
blood check
blood test
blood build --target wasm32-unknown-unknown --emit cdylib --release -o ../public/lens.wasm
```

[BloodVH](https://github.com/lassenordahl/bloodvh) provides triangle-mesh picking and raycast work worth evaluating for a future mesh renderer. [Awesome Blood Agents](https://github.com/yanstd888/awesome-blood-agents) indexes agent tooling. Neither project is a runtime dependency. Browser verification drives Chrome via Playwright Core.

## Boundaries and next experiments

* There is no limit encoded on nesting depth. Zoom per active coordinate system is bounded. Art has finite pixel resolution, so zooming outside a registered detail eventually magnifies pixels. For extreme depths, ancestors beyond a local magnification of 10¹³ are omitted to preserve numerical precision.
* Objects in the active branch are traversed each frame. A spatial index, decoded-byte budget and worker tile renderer would help dense single levels. Very large scenes and full-world JSON transfers can pause UI. A single stroke is limited to 20,000 samples in the editor.
* The studio serializes writes and isolates competing updates with versions. It is designed for trusted local coordination. Multi-host replication and untrusted plugins need separate authorization, conflict semantics and resource quotas.
* Reconnects and revision gaps trigger a resnapshot. SQLite handles committed state on restart. There is no automatic code rewriting, external backup or unattended self-repair. Server logs retain historical changes. Export world copies the current graph including images. Import creates a new branch.
* Only the studio has provider commands, inbox delivery and multi-client events. Device builds use embedded webviews. Capture, microphone, speech recognition, file pickers and downloads depend on browser permissions and the native host. The Android debug host has no network or microphone permission. Use the browser studio for the full recording workflow.

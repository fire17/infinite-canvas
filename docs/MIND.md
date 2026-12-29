# Vector whiteboard

[Open the source graph](https://akeyo.io/infinite-canvas/?mind=1) or run `npm run mind` with Node.js 22.13 or later and visit [the local board](http://127.0.0.1:4179). The default graph indexes imports in selected JavaScript modules in this repository. The local server adds a CLI, editable layers, change streams and private source adapters. The public site builds its own module index from a fixed file list and keeps edits in a separate IndexedDB store.

## Travel and edit

Press **C** to [open, compare and connect canvases](CANVASES.md). Use **Updates** for changes observed since opening the page.

- **↗** indicates a linked destination. **↶ Back** shows the number of levels and destination before you retrace a route. Shift-click a returning aperture or use its adjacent arrow to continue nesting. **Mind index → Allow recursive links & leaf shortcuts** restores automatic cycles. Legacy shortcuts remain addressable by saved routes.
- Move the hand over a region to highlight its links. Each strand represents one outgoing record. The numbered circles show counts for the largest bundles. Pick a strand or open **Connections** to filter the evidence, check direction and source, and **Trace link** through the actual placements. Counts there include research references and only links crossing regions. The workspace total separately counts declared project links.
- Each group has a ring of spokes. A longer spoke means more linked records, up to the display limit. In the main workspace, hover over a spoke to preview its record. Click to go straight there. Zoom in to separate close neighbors. The source panel gives the status breakdown behind the inner ring.

- Scroll or pinch toward an object. Pan by dragging. Click a branch to center it. **Esc** retraces the entry path, including repeated visits. **0** refits the current location. **F** hides the controls.
- **G** searches names, identifiers, descriptions and sources. The chip below the location opens the current source and its child list. A connection shows its recorded direction and explanation. Shortest project paths can traverse links in either direction when the data provides both views. The colored sector bundles show grouping. Read the source panel for evidence.
- **M** opens **Depth**. The trunk shows your current location. The next row shows its children. Click a visible branch, or choose one by name and press **Enter**. Left and right select, up enters and down returns. Scroll back to retrace the same path. Choose **Angled** or drag to rotate. **Forward** resets orientation. **Open on canvas** returns to the editor at the selected address. This is a projected hierarchy of existing records, with a bounded number of generations visible at a time.
- **B** draws. **H** returns to the hand. **V** selects editable layers. Double-click a layer in Select mode to work inside it. **P** draws a new workspace. **K** saves the camera and the exact sequence of gateways. **L** lists layers.
- In the prompt, try `trace core.js to lab.js`, `find navigation.js`, `connections`, `forward`, `back` or `write a note`. The local interpreter uses explicit commands and recipes. The external provider endpoint is disabled on research boards. Agents can still interact via the [CLI and API](API.md).
- Use the canvas menu to switch between the source map and the illustrated demo in static builds. Their storage is independent. The illustrated demo uses raster assets. A research board starts with vector paths, gradients and text. Images imported by a user retain their original resolution.

## What a position means

Each object is a local coordinate system with a 1,600-unit width. A path contains the placements the viewer actually passed through. A gateway maps the next frame onto an existing destination, so edits are visible from every entry. A context link can return to a containing collection. A visit can repeat an object without inserting a cycle into the ownership graph. The depth number counts visits, including repeats.

The renderer recomputes the current geometry in device pixels, culls small branches and skips occluded ancestors while preserving overlaid ink. Text labels adapt to available space. Navigation interpolates the logarithm of scale, then changes coordinate frames without replacing the scene. The local zoom control stops at 1,000,000 per frame. Nesting opens another local frame. Finite precision, browser texture limits and available memory still apply. This is a Canvas 2D renderer with vector source geometry. PNG exports and recordings are rasterized.

## Use a private source

By default, the module board writes to `.RSI/source-map`. Set a separate `IC_HOME` for each private board. The server binds to loopback. Use it only on a trusted computer. Local applications can read the API and the latest shared viewport. Pause local sharing in the agent panel when appropriate. Recordings require user action. Keep backups, exported annotations and screenshots private.

For a portable data source set `IC_PROJECTION` to an absolute JSON path outside the web and repository directories. Generate a starting file with the public example and adapt the entries.

```sh
node --input-type=module -e "import {modules} from './scripts/modules.mjs'; console.log(JSON.stringify(await modules()))" > "$HOME/canvas-source.json"
IC_PROJECTION="$HOME/canvas-source.json" IC_HOME="$HOME/.canvas-source" npm run mind
```

Use nine string group names in `names`. Each record in `nodes` has a stable short ASCII `id`, `group`, `lane` from `area0` through `area8`, `label`, `detail`, `source` and optional `date`, `tier` and `state`. Each item in `edges` is an array of source index, destination index, type and explanation. Indices are zero-based. The portable example uses the source-module layout and vocabulary.

Alternatively, `server/research.py` supports a compatible local Lab adapter, Python 3.10 or newer and a matching verification report. Configure `IC_RESEARCH_ADAPTER` and the independently reviewed `IC_ADAPTER_SHA256` instead of the JSON source. This runs local Python code with your account's privileges. Review that code and its dependencies first. Private adapters and their data are excluded from this repository. The bridge reads a projection of projects, findings, reverse-map history, workflow and verification data. It does not sign into services or query raw conversations.

While there are connected viewers the server checks for changes every 15 seconds by default. Refresh source data manually from the index or through the CLI. Changed sources trigger a research event. Invalid updates keep the last valid graph. Edits persist in `annotations.sqlite` and are reapplied locally. A missing parent temporarily places its annotation at the root. Only the layer database and its backups preserve the full native editing history. Export local annotations creates a portable branch with source IDs that may still be sensitive.

## Verification

`npm test` covers layout, projections, revisiting links, refresh failure and recovery. After installing development dependencies, `npm run mind:test` uses Chrome and a disposable annotation database. It checks pixels at a series of frame changes, zoomed primitive edges, drawing, undo, redo, bookmarks, search, agent travel, forward navigation and wheel input. By default it uses the source graph. Set the source variables above to check a local projection with at least one connected pair. The browser check never writes the source or uses the active annotation database.

Run `npm run spatial:test` to exercise visible connections, filters, spoke shortcuts, full-motion off-center flights, return paths, orientation, landing and phone controls. It samples rendered frames to detect a disappearing tree during travel.

For a slow local Python reader, set `IC_RESEARCH_TIMEOUT_MS` in the server environment before launch. The default is 40,000 ms. The maximum is 300,000 ms. Only one read runs at a time. An unsuccessful refresh retains the last verified projection and marks it stale until a successful read.

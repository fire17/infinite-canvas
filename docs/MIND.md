# Vector whiteboard

[Open the source graph](https://akeyo.io/infinite-canvas/?mind=1) or run `npm run mind` with Node.js 22.13 or later and visit [the local board](http://127.0.0.1:4179). The default graph indexes imports in selected JavaScript modules in this repository. The local server adds a CLI, editable layers, change streams and private source adapters. The public site builds its own module index from a fixed file list and keeps edits in a separate IndexedDB store.

## Travel and edit

Press **C** to [open, compare and connect canvases](CANVASES.md). Use **Updates** for changes observed since opening the page.

- **↗** indicates a linked destination. **↶ Back** shows the number of levels and destination before you retrace a route. Shift-click a returning aperture or use its adjacent arrow to continue nesting. **Mind index → Allow recursive links & leaf shortcuts** restores automatic cycles. Legacy shortcuts remain addressable by saved routes.
- The narrow lines between regions show links. Dashed lines, contours and the compass provide visual orientation. Inspect a link to verify its meaning. Use [Story](PRESENT.md) to compose a presentation from actual positions.

- Scroll or pinch toward an object. Pan by dragging. Click a branch to center it. **Esc** retraces the entry path, including repeated visits. **0** refits the current location. **F** hides the controls.
- **G** searches names, identifiers, descriptions and sources. The chip below the location opens the current source and its child list. A connection shows its recorded direction and explanation. Shortest project paths can traverse links in either direction when the data provides both views. The colored sector bundles show grouping. Read the source panel for evidence.
- **M** opens Roots 3D. Branches project along positive depth. Drag to look around. Click or scroll to move through a branch. Left and right select, up enters, down returns. Choose **Open on canvas** to land at the same location. This is a perspective tree over the graph.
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

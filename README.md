# Infinite Canvas

[Open the canvas](https://akeyo.io/infinite-canvas/) · [Downloads](https://github.com/fire17/infinite-canvas/releases) · [Agent skills](skills/README.md) · [Studio API](docs/API.md)

## Vector workspace

[Explore the source graph](https://akeyo.io/infinite-canvas/?mind=1) or run `npm run mind` for the local studio on port 4179. Follow an import into another module, draw on the destination and return along the same path. Press **G** for the index, **M** to navigate forward in 3D and **K** to bookmark a view. [Connect local data](docs/MIND.md) or [operate the board from an agent](skills/galactic-mind/SKILL.md).

Select a strand or open **Connections** to see the evidence behind a link. Choose **Trace link** to travel from its source to its destination. The outer ticks are shortcuts to individual records. In **Depth**, drag to rotate, choose a branch by name and use **Open on canvas** to draw at the destination.

## Connected canvases

Press **C** to switch or compare boards. **Bring in** can link a live object, copy a complete branch or make a reading board from selected records. [Read the guide](docs/CANVASES.md) or [open the public example](https://akeyo.io/infinite-canvas/?mind=1#canvas=canvas-briefing).

## Spatial presentations

Choose **Story** on either board. Capture a region, reorder camera stops, move the numbered frames directly on the map or build a path from existing branches. **Present** opens a sample without saving any changes. [Learn the controls, document formats and limitations](docs/PRESENT.md).

A **↶ Back** sign on the vector map points to a destination already on the current route. Click to return or Shift-click to keep nesting. Enable recursive links and automatic shortcuts in **Find** (**G**).

## Illustrated workspace

Zoom into the brass telescope at the center of the Astral Cooperative. A whale carries a village inside its lens. On an open book sits a tiny cup containing an island, an illustrator and a working laptop. The artwork stays in place throughout the trip.

[![Explore the Astral Cooperative](docs/studio.webp)](https://akeyo.io/infinite-canvas/)

## First trip

1. Choose **Play tour** or select an island. Pinch or scroll to zoom and drag to pan. Press **Esc** to return one level.
2. Press **B** to draw. **V** selects, moves and resizes. Double-click an object in Select mode to enter it. **P** draws a new portal.
3. Use **K** to save a camera position and **M** to orbit the route map. **L** opens layers. Press **?** for more controls.
4. Try “Draw a constellation”, “Add a paper crane”, “Create a portal called Cloud Forest” or “Go to Harmony Studio”. These are local recipes. The sparkle button offers code mode and any connected providers.
5. Open **Lab apps** to search 24 instruments with simulated readings. Try the steps in Agent Wayz or the controls in Harmony Studio. Choose **Launch a probe** to build an airship with its own crew, flight deck and instruments. Its components appear as the local agent places them.
6. Choose **Lab apps → Open workrooms** to explore 12 desks. Click a room, its terminal and then its screen. Each terminal is a second view of a live instrument. In the studio, [send numeric samples](docs/API.md#astral-instruments) to one instrument at a time. No project accounts or private telemetry are connected.

The public demo works without an account. Its data stays in that browser. Use **Infinite Canvas → Export world** to take a copy. A downloaded standalone HTML file runs offline. The studio server adds agents, the CLI, stream access, SQLite history and a local feedback inbox. Each client has its own storage unless it connects to the same server.

The browser edition stores this map separately from the original Whalehaven demo. Open [the previous browser store](https://akeyo.io/infinite-canvas/?legacy=1) in the same browser and export any earlier edits. Import the file to place that work inside the new canvas. A server with an edited database continues from its existing graph. Use a new IC_HOME directory to run a fresh map alongside it.

## Start the studio

Use Node.js 22.13 or newer. The server needs no package installation.

```sh
git clone https://github.com/fire17/infinite-canvas.git
cd infinite-canvas
npm start
```

Open [the local studio](http://127.0.0.1:4178). From another terminal in the checkout, try the following.

```sh
node ic.mjs health
node ic.mjs view
node ic.mjs go light
node ic.mjs draw light '[[-120,10],[0,-65],[120,10]]' '#ffbb2c' 5
node ic.mjs add light space Observatory '{"x":180,"y":130,"w":140,"h":79}'
node ic.mjs watch
```

The server binds to loopback. Other programs on the same machine can inspect and change the studio. Keep the port private. See [storage and recording](.RSI/README.md) and [the protocol](docs/API.md).

### Optional image and vision commands

With an authorized [APIPlan](https://github.com/fire17/APIPlan) installation, opt into either or both provider commands. For example, on macOS or Linux where `sol` is the text and vision command and `imagine` accepts an output path, run the following instead of the default start command.

```sh
IC_ASK=sol IC_PROVIDERS=ask,imagine npm start
```

Choose **APIPlan · Image** or **APIPlan · Vision** from the sparkle menu. Submitting a request sends the current artboard and prompt to that provider and can consume credits. The image adapter accepts an alpha channel and tries to clear a flat white background when the provider returns an opaque raster. Inspect edges on a dark background. The vision adapter produces validated, editable scene elements. Local tools and code mode work without either provider.

Use `IC_ACTOR` to distinguish CLI workers. Use `IC_WAYZ_MAP` and `IC_WAYZ_STOP` to mirror short route updates to an existing Agent Wayz waypoint. The [thirteen skills](skills/README.md) work with CLI-capable harnesses. The [original brief](VISION.md) describes the longer-term product direction.

### Recording

Select **Record** to capture the artboard or a chosen screen or tab. The microphone is optional. Draw during recording, review and download, or choose **Send to local lab**. This writes a clip and a context file under the private storage directory. An agent can listen for the lab event. No recording goes to a remote recipient automatically.

## Build and verify

```sh
npm ci
npm test
npm run build
npm run pack
npm run offline
npm run e2e
npm run boards:test
npm run mind:test
npm run spatial:test
npm run story:test
npm run bench
npm run load
```

Chrome is required for the headless scenarios. Run `npm run tour` with a fresh studio running to capture the illustrated route. Browser tests and the HTTP load test use isolated temporary data. See [implementation and limitations](docs/ENGINEERING.md).

| Target | Build |
| --- | --- |
| Web | Serve dist over HTTPS. The service worker caches the offline app. |
| Single file | npm run pack produces build/assets/index.html with the images and Blood kernel embedded. |
| macOS | npm run mac builds a locally signed SwiftUI application with WKWebView. |
| iOS | Run npm run pack, then xcodegen generate in native/apple. Open the generated project in Xcode and select your signing team for device builds. |
| Android | With ANDROID_HOME, SDK 36, build tools 36.0.0 and JDK 17, run npm run android. The APK uses a local debug signature. |
| Windows | Run npm run pack and publish native/windows/Studio.csproj with .NET 8. Requires WebView2 and the .NET desktop runtime. |
| Linux | Use the GTK and WebKitGTK 4.1 build commands in the [workflow](.github/workflows/check.yml). Keep index.html next to the binary. |

These are native shells sharing the web renderer. The full agent studio runs in a desktop browser. The 3D view is an orbitable graph. The building example is an animated cutaway. A full 3D city simulator remains future work.

Inspired by [Jesse Martin's Mega Zoom](https://youtube.com/shorts/v96DDWzFP-A). The illustrated scenes were generated specifically for this project. The source video and its audio are excluded.

MIT · [Third-party notices](THIRD_PARTY.md)

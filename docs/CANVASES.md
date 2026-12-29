# Working across canvases

Press **C** to open **Canvases**. Select a preview to return to your last location on that board. The orbit button opens its overview. The link button copies an address in this studio. It grants no data access. **Compare** shows two saved views side by side, with a selector above each one. Open either to work there or choose **Transfer left to right**.

[Try the source desk](https://akeyo.io/infinite-canvas/?mind=1#canvas=canvas-briefing) or [read module notes](https://akeyo.io/infinite-canvas/?mind=1#canvas=canvas-readings). The public example uses the published source tree. A locally configured research studio can show a private project graph, Lab briefing and Field notes. An illustrated studio starts with a single board. Use **New canvas** to create more on ivory or midnight paper.

## Move an idea into another context

1. Open the destination and choose **Canvases → Bring in**. Select the source board. Search for text or follow the arrows into a branch. An entire canvas is also selectable. You can keep several picks while switching sources.
2. Choose the destination, an open nested space or **New canvas**. Check the chosen names before submitting.
3. Choose the operation that matches what should happen when the original changes.

| Action | Result |
| --- | --- |
| **Link live** | A portal with its own position and size. Content comes from the original. Enter to draw inside that source and see the ink through other links. Draw on the surrounding board to keep an annotation local. |
| **Copy** | An editable snapshot with new IDs for the owned objects, ink and custom properties. Repeated placements resolve within the snapshot. Research gateways become finite summaries. Saved bookmarks, presentations, automatic return shortcuts and the original undo history stay behind. |
| **Duplicate** in the gallery | A new board with independently editable layers. References inside the copy point to its own objects where possible. Links to external sources remain live. |
| **New reading board** | A new linked layout for one to six selected research records. Read the excerpts or click a row to enter the source. |

The source panel and object inspector include **Send to canvas**. **Linked from** returns to each placement. For a broken placement use **Change source**, choose another object and confirm with **Relink**. Undoing the original deletion also restores the connection. A source imported again under a different ID requires a new link.

**Ctrl/Cmd+C** remembers the selected object or focused space for this tab. **Ctrl/Cmd+V** resolves it into a copy at paste time. **Ctrl/Cmd+Shift+V** creates a live link. These commands use the studio's own source ID. The gallery's address button uses the system clipboard.

## Reading the data

The default briefing follows the main research cluster, verification counts, an additional cluster and a research finding. The notes page selects highly connected records across sections and fills any spare rows by connection count. The selection may change when the projection changes. Use a personal reading board to retain specific records by ID.

The date on paper comes from the input projection. **Checked** shows the last successful read by this studio. With connected viewers the local server checks every 15 seconds by default. A change triggers a push to connected clients. Click the clock for a manual check. **Canvases → Updates** shows up to 100 observed record changes for this page session. A failed check retains the last valid in-memory graph and shows a warning. The next valid check clears it. A disconnected client fetches current state when the event stream reconnects.

The [local adapter guide](MIND.md) describes how to supply data. The studio reads the configured projection. A check does not initiate upstream research. Generated records are read-only. Drawings, personal canvases, copies and links use the local editing database. A copied branch can contain private text, source IDs and annotations. Review it before sharing.

## Storage and navigation

Canvases in one studio share a graph, history and asset store. An address such as `#canvas=canvas-readings` opens an overview there. Static browser stores, separate servers and exported files have separate identities. Use explicit file export and import to transport editable content between isolated stores. Links to sources unavailable there need repair. A public URL cannot grant another device access to locally stored edits.

Each canvas is a top-level workspace. Entering a linked object preserves the sequence of placements in the camera address, bookmarks and presentation frames. **Esc** returns through the path you took. An outward return is labeled and folded by default. Shift-click to deliberately repeat it. Switching workspaces is immediate. Zooming within a board uses continuous geometry.

Use [the canvas skill](../skills/canvases/SKILL.md) or [the HTTP and CLI guide](API.md) for automation. Run `npm run boards:test` to exercise two clients, live changes, an invalid input and recovery, saved cameras, linked reading boards, pixel comparisons across an entrance and the mobile picker with disposable data.

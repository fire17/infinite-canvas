# Present a board

Choose **Present** to try a route through the open board. **→** advances, **←** returns, and **Esc** brings the camera back to where you started. Try **O** for the overview, roam into any branch and press Enter on the canvas to recenter the selected frame. The frame counter opens the whole itinerary.

## Make a path

1. Open **Story**. The initial highlights are a suggestion. Choose the new file icon for a blank story, or edit the suggestion to save it. Use the selector to switch between saved stories.
2. Pan and zoom with the normal tools. **Add view** remembers the camera and the exact path of portals. **Draw frame** captures a 16∶9 region anywhere on the board. The outline shows the crop. Camera stops are independent of the objects underneath them.
3. Use the route icon next to Story to see numbered positions. Drag a number to move its frame. Drag the selected frame's lower right corner to resize it. Select a thumbnail to visit its view, drag rows to reorder, or use the arrows. The scan icon replaces the selected stop with your current view. Each saved edit supports Undo and Redo.
4. Use the pencil beside a thumbnail to edit the title, speaker notes and hold time. Choose whether to visit the overview first. Add two to eight choices to run a poll. A correct choice makes it a quiz. The book icon in the editing strip opens comments shared with the board. The settings icon lets you choose a brand line, accent, captions and optional looping.
5. **Build** makes a path from direct branches or bookmarks. Paste an outline with one topic per line, separating title and details with a vertical bar. Each topic gets an editable space inside a new portal at the current center. Try the prompt `story from here`, `add frame`, `story Engine → Sync → Renderer` on the public module board, or `present`. The Hebrew equivalents include `מצגת מכאן`, `הוסף מסגרת` and `הצג מצגת`.
6. Choose **Present from here** or Shift+F5 to start at the selected frame. The top toolbar's **Present** starts at the beginning. The camera moves without fades. The browser's reduced motion preference shortens flights.

## Speak, interact and review

| Control | Use |
| --- | --- |
| N | Show private notes, elapsed time and the next stop |
| L | Point at an object with a laser |
| A | Autoplay, respecting each stop's duration after arrival |
| F | Full screen on supported browsers |
| Home / End | First or last stop |
| Chart | Open the current question, tally votes and reveal a quiz answer |
| More → Open audience window | Move the second window to a projector. It mirrors the canvas without the speaker panel. Click an answer there to add a vote or use Q&A to send a question to the speaker. |
| More → Record video | Capture the board and captions locally. Optional microphone and camera tracks require permission. Stop to download the recording. |
| More → Save timing & votes | Save local dwell times, visits, votes and audience questions as JSON. Story's library keeps the most recent run in this browser. |

Autoplay stops on the final frame unless looping is enabled. The audience display and response controls share the presenter's device. Tallies are manual or direct clicks. They have no voter identity checks. Share the audience window for remote viewing. The local server broadcasts board edits to its connected tabs. A running presentation keeps its current frame sequence and renders the latest objects. Reopen the presentation to load edits to the itinerary itself.

## Exchange

The browser processes documents locally. The connected studio stores imported content as board edits. Input files should be under 30 MB. A story supports 400 frames.

| Format | In | Out |
| --- | --- | --- |
| PPTX | Text and available speaker notes from up to 200 slides become editable topics | Rendered 1920 × 1080 frame images with speaker notes |
| PDF | Embedded text from up to 200 pages becomes editable topics | Rendered widescreen pages |
| HTML | Open the downloaded file in a browser | Offline playback of rendered views, with keyboard and click navigation |
| JSON | Restore an itinerary to the same board, verifying every destination | Exact camera data, path IDs, notes, questions, answers and styling |

Import skips pages without readable text and uses a new layout. Scans, charts, embedded video, transitions and original object geometry are outside this importer. Long text may continue in the notes. Image-only exports need the JSON route and its original board to recover editable positions. HTML and PDF omit notes and the private graph, but visible pixels can still include private material. Review output before sharing.

## Coverage and sources

The implementation follows public behavior described in [Prezi Present](https://prezi.com/product/) and [product updates](https://support.prezi.com/hc/en-us/articles/360050232633-What-s-new-in-Prezi-Product-updates). It uses this project's original geometry, board model and renderer.

| Workflow | Infinite Canvas coverage | Remaining differences |
| --- | --- | --- |
| Zooming presentations | Ordered camera frames, free exploration, branch and bookmark generation, map handles, multi-story storage, autoplay, loops and overview detours | Group movement of the content inside a magnetic frame and per-object animation timelines |
| Visual authoring | Existing ink, editable text, media, objects, instruments, templates from live branches, accent and caption controls | Full branded theme libraries, stock collections, template marketplace and slide layout preservation |
| [AI-assisted storytelling](https://support.prezi.com/hc/en-us/articles/19040250379287-How-to-turn-text-into-a-visual-story-with-Prezi-AI) | Local commands, structured outlines, API and CLI control by external agents | Built-in generative design and automatic document summarization |
| [Presenter video](https://support.prezi.com/hc/en-us/articles/360036562753-How-to-create-in-Prezi-Video) | Local video capture, optional microphone and camera inset, presenter notes, pointer and audience window | Dedicated virtual camera, conferencing integrations and remote stage control |
| [Audience response](https://prezi.com/features/works-with-prezi) | Local questions, polls, quiz reveal, timing report and frame discussions | Hosted join codes, multi-device polling, account analytics, identity and permissions, LMS integrations |

A server instance is a trusted local board. Public hosting distributes the application and a source example. Private board data is separate. For browser verification run `npm run story:test`. For agent operations use the [presentation skill](../skills/present/SKILL.md).

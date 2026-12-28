import fs from 'node:fs'
const dict = JSON.parse(fs.readFileSync('node_modules/lucide-static/icon-nodes.json'))
const names =
  'trash timer file-braces buildings undo-2 redo-2 check cloud-check cloud-off infinity layers bookmark bookmarks bookmark-plus waypoints map map-pin network folder-tree route compass chevron-down chevron-left chevron-right arrow-left arrow-up arrow-right arrow-up-right circle-dot move hand mouse-pointer-2 brush brush-cleaning pencil pen-tool highlighter eraser shapes square circle type image image-plus orbit aperture scan scan-line scan-eye plus minus maximize minimize expand shrink focus crosshair ratio frame play pause square-pen sparkles wand-sparkles mic mic-off send-horizontal send audio-lines settings-2 settings ellipsis menu x search trash-2 copy copy-plus eye eye-off lock lock-open download upload share-2 external-link save file-plus file-json camera video dot circle-stop dot circle-play map-pinned home house heading text-cursor-input code-xml code-2 activity history git-fork boxes box building-2 panels-top-left chart-line database file-image bot command keyboard rotate-ccw rotate-cw pointer center align-center feather swatch-book palette paintbrush paint-bucket spline pointer-off panel-right-close panel-left-close volume-2 grip-vertical chevrons-up chevrons-down file-down file-up clock-3 screen-share paperclip link loader-circle corner-down-left monitor smartphone milestones hard-drive book-open circle-help mouse-pointer-click sun moon star navigation navigation-2 panel-top-open signpost earth globe headphones radar waypoints share laptop save-all audio-waveform gallery-horizontal-end library list-tree headphones spiral arrow-down arrow-down-to-line triangle-alert focus list-filter locate-fixed map-pin-plus'.split(
    ' '
  )
const used = Object.fromEntries(names.filter((n) => dict[n]).map((n) => [n, dict[n]]))
fs.writeFileSync(
  'public/icons.js',
  '// Lucide, see THIRD_PARTY.md\nexport default ' + JSON.stringify(used) + '\n'
)
console.log(
  'Skipped',
  names.filter((n) => !dict[n])
)

// Crop frames in source pixels. Hulls separate the few interlocking silhouettes.
export const plates = {
  orrery: [[0, 0, 1536, 1024]],
  ports: Array.from({ length: 6 }, (_, i) => [
    512 * (i % 3),
    i < 3 ? 0 : 486,
    512,
    i < 3 ? 486 : 538,
  ]),
  sprites: [
    [0, 0, 417, 339],
    [
      408,
      0,
      383,
      344,
      [
        [14, 0],
        [383, 0],
        [383, 344],
        [0, 344],
        [0, 212],
        [14, 212],
      ],
    ],
    [792, 0, 284, 348],
    [1077, 0, 371, 333],
    [26, 339, 343, 353],
    [393, 350, 284, 339],
    [750, 350, 317, 352],
    [1081, 365, 365, 301],
    [0, 693, 383, 393],
    [384, 712, 385, 342],
    [770, 705, 312, 365],
    [1114, 675, 334, 402],
  ],
  dreams: [
    [
      0,
      0,
      654,
      570,
      [
        [0, 0],
        [654, 0],
        [654, 225],
        [619, 271],
        [619, 570],
        [0, 570],
      ],
    ],
    [
      636,
      0,
      618,
      582,
      [
        [60, 0],
        [618, 0],
        [618, 582],
        [0, 582],
        [0, 256],
        [30, 216],
        [30, 100],
      ],
    ],
    [
      0,
      582,
      631,
      672,
      [
        [0, 0],
        [631, 0],
        [631, 289],
        [568, 390],
        [568, 672],
        [0, 672],
      ],
    ],
    [
      584,
      605,
      670,
      555,
      [
        [61, 0],
        [670, 0],
        [670, 555],
        [0, 555],
        [0, 368],
        [56, 280],
      ],
    ],
  ],
}
export const instruments = [
  ['Agent Wayz', 'route', 'landmarks', 12],
  ['TheLab Genie', 'pulse', 'requests / min', 74],
  ['Lab Map', 'bars', 'signals', 159],
  ['APIPlan', 'pulse', 'ms latency', 38],
  ['A2A', 'bars', 'events / s', 237],
  ['Mobile Codex', 'route', 'tasks', 9],
  ['Harmony Studio', 'wave', 'bpm', 107],
  ['RealTalk', 'wave', 'voices', 7],
  ['Mini Mouth', 'bars', 'phrases / min', 42],
  ['Skilltree', 'route', 'skills', 23],
  ['Partloom', 'bars', 'parts', 88],
  ['Swarm Cursors', 'pulse', 'active agents', 14],
  ['ChronicleAtlas', 'bars', 'entries', 319],
  ['Cloudroom', 'pulse', 'documents', 118],
  ['Genie Assistant', 'route', 'steps', 8],
  ['tyt', 'route', 'clips', 16],
  ['ClipSync', 'wave', 'frames / s', 60],
  ['Video Workbench', 'bars', 'renders', 53],
  ['Iris', 'pulse', 'frames / s', 56],
  ['GGOUI', 'bars', 'updates / s', 420],
  ['LabApp', 'route', 'milestones', 15],
  ['Infinite Canvas', 'pulse', 'objects', 368],
  ['Whiteboard', 'route', 'layers', 6],
  ['Agent Wayz · Relay', 'bars', 'hops / min', 98],
]
export const journey = ['sea', 'light', 'rail', 'tea', 'cup', 'artist', 'canvas-feed']
export function seed() {
  const nodes = []
  const put = (id, parent, kind, name, x, y, w, h, props = {}) => {
    nodes.push({
      id,
      parent,
      kind,
      name,
      x,
      y,
      w,
      h,
      value: {},
      order: nodes.length,
      version: 0,
      ...props,
    })
    return id
  }
  const item = (parent, id, name, sheet, cell, x, y, w, kind = 'station') => {
    const [, , sw, sh] = plates[sheet][cell]
    return put(id, parent, kind, name, x, y, w, (w * sh) / sw, { sheet, cell })
  }
  const names = [
    'Airship',
    'Winged boat',
    'Traveler',
    'Planet',
    'Compass',
    'Automaton',
    'Star finder',
    'Origami',
    'Terminal',
    'Journal',
    'Sunstone',
    'Balloon',
  ]
  const tiny = (p, i, x, y, w) =>
    item(p, 'figure-' + nodes.length, names[i], 'sprites', i, x, y, w, 'sprite')
  function dash(p, i, x, y, w, id = 'app-' + i) {
    const [name, mode, unit, base] = instruments[i]
    return put(id, p, 'app', name, x, y, w, w * 0.58, {
      value: { source: 'mock', mode, unit, base, seed: i + 1, step: 0, range: 1 },
    })
  }
  function laptop(p, i, x, y, w) {
    const key = item(p, 'desk-' + i, instruments[i][0] + ' desk', 'sprites', 8, x, y, w, 'sprite')
    dash(key, i, 11, -151, 920)
    tiny(key, 7, 565, 459, 88)
    tiny(key, 10, -477, 399, 76)
  }
  put('sea', null, 'space', 'Astral Cooperative', 0, 0, 1600, 900, {
    theme: 'cosmos',
    value: { edition: 'astral', source: 'mock' },
  })
  const ports = [
    ['light', 'Observatory', 0, -12, 563],
    ['harbor', 'Signal Harbor', -394, -207, 204],
    ['music', 'Harmony Hall', 392, -209, 198],
    ['garden', 'Skill Garden', 571, 31, 214],
    ['library', 'The Archives', -568, 39, 211],
    ['studio', 'Motion Studio', -352, 233, 183],
    ['relay', 'Radio Relay', 355, 231, 180],
  ]
  ports.forEach(([id, name, x, y, w], k) => {
    item('sea', id, name, k ? 'ports' : 'orrery', k ? k - 1 : 0, x, y, w)
    // Each station has its own local coordinate system and three working instruments.
    const base = k * 3
    const sites = k
      ? [
          [17, 244, 316],
          [-542, 519, 273],
          [546, 495, 280],
        ]
      : [
          [0, 86, 233],
          [-491, 207, 218],
          [483, 198, 218],
        ]
    sites.forEach(([x, y, w], i) =>
      i === 0 ? laptop(id, base + i, x, y, w) : dash(id, base + i, x, y, w)
    )
    const trinkets = k
      ? [
          [-540, -470, 138],
          [504, -567, 137],
          [-675, -146, 80],
          [699, 55, 105],
          [-209, 354, 78],
          [219, 378, 67],
          [-358, 574, 49],
          [356, 521, 51],
          [-135, 551, 44],
          [151, 588, 62],
        ]
      : [
          [-630, -264, 137],
          [617, -293, 120],
          [-295, 79, 69],
          [244, 117, 52],
          [348, 214, 40],
          [-321, 215, 44],
          [-169, 143, 53],
          [154, 177, 32],
          [282, -421, 59],
          [-412, -412, 74],
        ]
    trinkets.forEach(([x, y, w], i) =>
      tiny(id, [0, 3, 11, 1, 2, 5, 10, 7, 4, 6][(i + k) % 10], x, y, w)
    )
    // Nest a named train, travelers and individual workstations at miniature scales.
    const tram = item(
      id,
      'tram-' + k,
      'Starline ' + (k + 1),
      'dreams',
      3,
      k ? 9 : -36,
      k ? 629 : 365,
      k ? 243 : 204,
      'sprite'
    )
    for (let j = 0; j < 4; j++) {
      tiny(tram, (j + k) % 2 ? 2 : 5, -2 + j * 181, -12, 63)
      tiny(tram, 10, -2 + j * 181, 68, 36)
    }
    const world = item(tram, 'orbit-' + k, 'Night carriage', 'sprites', 3, -546, 132, 97, 'sprite')
    tiny(world, 0, -180, -117, 410)
    tiny(world, 1, 270, 212, 301)
    tiny(world, 11, -346, 230, 153)
    for (let j = 0; j < 7; j++) tiny(world, j % 2 ? 2 : 5, -256 + j * 75, 30 + Math.cos(j) * 30, 49)
  })
  ;[
    [0, -196, -276, 102],
    [3, 96, -306, 106],
    [11, -320, -40, 54],
    [1, 304, 39, 86],
    [7, -240, 111, 41],
    [1, -528, 231, 79],
    [3, 535, 229, 69],
    [11, 538, -178, 47],
    [3, -577, -175, 57],
    [0, 162, 276, 84],
    [1, -110, 285, 93],
    [2, -130, 243, 21],
    [11, 256, -171, 44],
    [7, -25, -273, 48],
    [7, 484, -32, 32],
    [10, -419, 86, 47],
    [7, 5, 302, 31],
    [11, -183, 187, 40],
    [1, 634, -267, 80],
    [0, -653, -265, 69],
  ].forEach(([i, x, y, w]) => tiny('sea', i, x, y, w))
  // Northern and southern trade routes extend beyond the desktop overview.
  item('sea', 'north', 'Northern Express', 'dreams', 3, 10, -558, 215, 'sprite')
  item('sea', 'south', 'The library of stars', 'sprites', 9, 12, 531, 215, 'sprite')
  ;[
    [0, -271, -553, 123],
    [3, 224, -512, 133],
    [11, -265, 538, 99],
    [1, 246, 554, 137],
    [7, 146, 634, 59],
    [10, -143, 629, 51],
    [7, -96, -590, 37],
    [11, 131, -596, 53],
  ].forEach(([i, x, y, w]) => tiny('sea', i, x, y, w))
  tiny('south', 6, -273, -8, 258)
  tiny('south', 10, 280, -60, 247)
  for (let j = 0; j < 4; j++) tiny('north', j % 2 ? 2 : 5, 6 + j * 181, -15, 65)
  put('rail', 'light', 'lens', 'Telescope', 434, -440, 99, 99)
  item('rail', 'tea', 'Whalehaven', 'dreams', 0, 0, 7, 1036)
  ;[
    [0, -352, -364, 149],
    [1, 344, 298, 162],
    [3, 321, -396, 177],
    [11, -520, -216, 68],
    [7, 25, -552, 72],
    [10, 21, 549, 65],
    [2, -275, 414, 59],
    [5, -168, 465, 49],
    [3, -450, 294, 130],
    [11, 512, -178, 66],
    [0, 561, 121, 103],
  ].forEach(([i, x, y, w]) => tiny('rail', i, x, y, w))
  tiny('tea', 9, 226, 13, 266)
  item('tea', 'cup', 'Porcelain Bay', 'dreams', 1, 231, -54, 122)
  ;[
    [2, 108, -46, 58],
    [5, 348, -27, 53],
    [7, -48, -292, 54],
    [1, -492, -256, 121],
    [0, 418, -471, 174],
    [3, -124, -508, 117],
    [11, 17, -428, 75],
    [10, 121, 223, 23],
    [2, -314, -65, 27],
    [5, -260, -59, 23],
    [11, -434, -179, 42],
  ].forEach(([i, x, y, w]) => tiny('tea', i, x, y, w))
  item('cup', 'artist', 'The illustrator', 'dreams', 2, 147, -198, 154)
  ;[
    [1, 24, 46, 151],
    [1, -228, -252, 65],
    [11, -107, -428, 55],
    [2, 263, -151, 55],
    [5, 29, -161, 48],
    [3, 437, -407, 113],
    [10, -4, -241, 33],
    [7, -19, 128, 41],
    [2, -155, 14, 24],
    [11, 176, -424, 67],
    [0, -375, -451, 127],
  ].forEach(([i, x, y, w]) => tiny('cup', i, x, y, w))
  dash('artist', 21, 198, -520, 373, 'canvas-feed')
  tiny('artist', 10, 437, -357, 26)
  tiny('artist', 7, 126, -370, 47)
  // The cup next to the artist holds a second, fully navigable miniature laboratory.
  item('artist', 'mirror', 'The micro lab', 'orrery', 0, 367, -288, 80)
  dash('mirror', 22, -312, 96, 397)
  dash('mirror', 23, 321, 96, 397)
  put('crew', 'mirror', 'building', 'Cooperative rooms', 0, -81, 290, 282, {
    value: { floors: 3, rooms: 4, illustrated: true },
  })
  // Independent views of the same tools. Each desk points to its source by ID.
  ;[0, 3, 6, 9, 12, 15, 18, 1, 4, 7, 10, 16].forEach((appIndex, i) => {
    const name = instruments[appIndex][0],
      x = ((i % 4) - 1.5) * 336,
      y = (Math.floor(i / 4) - 1) * 275
    const room = put('room-' + i, 'crew', 'room', name + ' room', x, y, 332, 268, {
      value: { hue: i },
    })
    tiny(room, [9, 4, 6, 10][i % 4], -488, -282, 217)
    tiny(room, [7, 1, 3, 0, 11][i % 5], 189, -310, 237)
    tiny(room, i % 3 === 0 ? 5 : 2, i % 2 ? 441 : -451, 125, 462)
    const desk = tiny(room, 8, i % 2 ? -217 : 190, 120, 628)
    put('screen-' + i, desk, 'monitor', name, 11, -151, 920, 533.6, {
      value: { target: 'app-' + appIndex },
    })
    tiny(room, [4, 7, 10][i % 3], i % 2 ? -553 : 530, 373, 160)
  })
  return { rev: 0, nodes }
}

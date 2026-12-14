// Size candidate: reused artwork, uniform .55 scale, centered in the saved origin cell.
export const CHEST_LAYOUTS=Object.freeze({
  "0": {
    "file": "chest-0.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 203.63636363636363,
    "anchor": [
      252.0,
      282.4
    ],
    "footprint": [
      1,
      1
    ]
  },
  "270": {
    "file": "chest-270.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 203.63636363636363,
    "anchor": [
      260.0,
      282.4
    ],
    "footprint": [
      1,
      1
    ]
  },
  "180": {
    "file": "chest-180.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 203.63636363636363,
    "anchor": [
      252.0,
      281.4
    ],
    "footprint": [
      1,
      1
    ]
  },
  "90": {
    "file": "chest-90.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 203.63636363636363,
    "anchor": [
      260.0,
      281.4
    ],
    "footprint": [
      1,
      1
    ]
  }
});
export const CHEST_FILES=Object.freeze(Object.fromEntries(Object.entries(CHEST_LAYOUTS).map(([a,v])=>[a,new URL(v.file,import.meta.url)])));

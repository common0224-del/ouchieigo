export const DESK_REDESIGN_LAYOUTS=Object.freeze({
  "0": {
    "file": "desk-0.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 110.5,
    "anchor": [
      200.75,
      306.5
    ],
    "footprint": [
      2,
      1
    ]
  },
  "270": {
    "file": "desk-270.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 110.5,
    "anchor": [
      311.25,
      306.5
    ],
    "footprint": [
      1,
      2
    ]
  },
  "90": {
    "file": "desk-90.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 110.5,
    "anchor": [
      311.0,
      294.5
    ],
    "footprint": [
      1,
      2
    ]
  },
  "180": {
    "file": "desk-180.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 110.5,
    "anchor": [
      201.0,
      294.5
    ],
    "footprint": [
      2,
      1
    ]
  }
});
export const DESK_REDESIGN_FILES=Object.freeze(Object.fromEntries(Object.entries(DESK_REDESIGN_LAYOUTS).map(([a,v])=>[a,new URL(v.file,import.meta.url)])));

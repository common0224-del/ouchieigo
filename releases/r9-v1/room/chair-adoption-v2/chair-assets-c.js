// Isolated Phase23-C art; existing purchase, save and geometry stay unchanged.
export const CHAIR_ART_VERSION='redesign-v1';
export const CHAIR_ADOPTED_LAYOUTS=Object.freeze({
  "0": {
    "file": "chair-0.webp",
    "width": 468,
    "height": 512,
    "sourceHalfW": 164.57142857142856,
    "anchor": [
      234.0,
      274.2857142857143
    ],
    "footprint": [
      1,
      1
    ]
  },
  "270": {
    "file": "chair-270.webp",
    "width": 468,
    "height": 512,
    "sourceHalfW": 164.57142857142856,
    "anchor": [
      234.0,
      274.2857142857143
    ],
    "footprint": [
      1,
      1
    ]
  },
  "90": {
    "file": "chair-90.webp",
    "width": 468,
    "height": 512,
    "sourceHalfW": 164.57142857142856,
    "anchor": [
      234.0,
      274.2857142857143
    ],
    "footprint": [
      1,
      1
    ]
  },
  "180": {
    "file": "chair-180.webp",
    "width": 468,
    "height": 512,
    "sourceHalfW": 164.57142857142856,
    "anchor": [
      234.0,
      274.2857142857143
    ],
    "footprint": [
      1,
      1
    ]
  }
});
export const CHAIR_ADOPTED_FILES=Object.freeze(Object.fromEntries(Object.entries(CHAIR_ADOPTED_LAYOUTS).map(([a,v])=>[a,new URL('../chair-redesign-assets/'+v.file,import.meta.url)])));

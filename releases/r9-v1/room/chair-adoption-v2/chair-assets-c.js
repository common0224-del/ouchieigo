// Approved private C chair art. Original and v1 files remain untouched.
export const CHAIR_ART_VERSION='repair-v2';
export const CHAIR_ADOPTED_LAYOUTS=Object.freeze({
  "0": {
    "file": "chair-repaired-0.webp",
    "width": 543,
    "height": 724,
    "sourceHalfW": 210,
    "anchor": [
      239.47727272727275,
      473.7875
    ],
    "footprint": [
      1,
      1
    ]
  },
  "90": {
    "file": "chair-repaired-90.webp",
    "width": 543,
    "height": 724,
    "sourceHalfW": 210,
    "anchor": [
      272.0,
      474.50000000000006
    ],
    "footprint": [
      1,
      1
    ]
  },
  "180": {
    "file": "chair-repaired-180.webp",
    "width": 543,
    "height": 724,
    "sourceHalfW": 210,
    "anchor": [
      249.90909090909085,
      433.47499999999997
    ],
    "footprint": [
      1,
      1
    ]
  },
  "270": {
    "file": "chair-repaired-270.webp",
    "width": 543,
    "height": 724,
    "sourceHalfW": 210,
    "anchor": [
      268.090909090909,
      430.54999999999995
    ],
    "footprint": [
      1,
      1
    ]
  }
});
export const CHAIR_ADOPTED_FILES=Object.freeze(Object.fromEntries(Object.entries(CHAIR_ADOPTED_LAYOUTS).map(([a,v])=>[a,new URL('../chair-design-repair-v2/'+v.file,import.meta.url)])));

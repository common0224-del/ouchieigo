// Approved private C art selector. Legacy originals remain untouched.
export const BOOKSHELF_ART_VERSION='repair-v1';
export const BOOKSHELF_ADOPTED_LAYOUTS=Object.freeze({
  "0": {
    "file": "bookshelf-repaired-0.webp",
    "width": 503,
    "height": 782,
    "sourceHalfW": 135,
    "anchor": [
      176.84090909090915,
      516.8125
    ],
    "footprint": [
      2,
      1
    ]
  },
  "90": {
    "file": "bookshelf-repaired-90.webp",
    "width": 503,
    "height": 782,
    "sourceHalfW": 135,
    "anchor": [
      311.90909090909093,
      516.95
    ],
    "footprint": [
      1,
      2
    ]
  },
  "180": {
    "file": "bookshelf-repaired-180.webp",
    "width": 503,
    "height": 782,
    "sourceHalfW": 135,
    "anchor": [
      176.63636363636365,
      516.425
    ],
    "footprint": [
      2,
      1
    ]
  },
  "270": {
    "file": "bookshelf-repaired-270.webp",
    "width": 503,
    "height": 782,
    "sourceHalfW": 135,
    "anchor": [
      312.3636363636363,
      517.6999999999999
    ],
    "footprint": [
      1,
      2
    ]
  }
});
export const BOOKSHELF_ADOPTED_FILES=Object.freeze(Object.fromEntries(Object.entries(BOOKSHELF_ADOPTED_LAYOUTS).map(([a,v])=>[a,new URL('../bookshelf-design-repair-v1/'+v.file,import.meta.url)])));

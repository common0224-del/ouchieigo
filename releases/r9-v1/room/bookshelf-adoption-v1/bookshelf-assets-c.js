// Size candidate: reused artwork, uniform .6 scale, centered in the saved origin cell.
export const BOOKSHELF_ART_VERSION='redesign-v1';
export const BOOKSHELF_ADOPTED_LAYOUTS=Object.freeze({
  "0": {
    "file": "bookshelf-0.webp",
    "width": 345,
    "height": 512,
    "sourceHalfW": 134.73684210526315,
    "anchor": [
      168.44839638157896,
      315.9578947368421
    ],
    "footprint": [
      1,
      1
    ]
  },
  "270": {
    "file": "bookshelf-270.webp",
    "width": 345,
    "height": 512,
    "sourceHalfW": 134.73684210526315,
    "anchor": [
      176.55160361842104,
      315.9578947368421
    ],
    "footprint": [
      1,
      1
    ]
  },
  "180": {
    "file": "bookshelf-180.webp",
    "width": 345,
    "height": 512,
    "sourceHalfW": 134.73684210526315,
    "anchor": [
      168.44839638157896,
      315.9578947368421
    ],
    "footprint": [
      1,
      1
    ]
  },
  "90": {
    "file": "bookshelf-90.webp",
    "width": 345,
    "height": 512,
    "sourceHalfW": 134.73684210526315,
    "anchor": [
      176.55160361842104,
      315.9578947368421
    ],
    "footprint": [
      1,
      1
    ]
  }
});
export const BOOKSHELF_ADOPTED_FILES=Object.freeze(Object.fromEntries(Object.entries(BOOKSHELF_ADOPTED_LAYOUTS).map(([a,v])=>[a,new URL('../bookshelf-redesign-assets/'+v.file,import.meta.url)])));

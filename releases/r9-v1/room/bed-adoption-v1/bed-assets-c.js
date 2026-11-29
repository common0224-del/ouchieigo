// User approved repair-v1; original candidate records and image bytes are preserved.
export const BED_ADOPTED_ID = "wood-bed-repair-v1";
export const BED_ADOPTED_APPROVED = true;
export const BED_ADOPTED_VIEWS = Object.freeze({
  "0": {
    "file": "bed-repaired-0-v1.webp",
    "width": 600,
    "height": 480,
    "sourceHalfW": 121,
    "anchor": [
      360.50000000000006,
      179.17495330620255
    ],
    "footprint": [
      2,
      3
    ],
    "sha256": "cfbf7b936293853dbce3f81e3e8acf7719fc66d1a19695e78bc8eef533eccf48"
  },
  "90": {
    "file": "bed-repaired-90-v1.webp",
    "width": 600,
    "height": 480,
    "sourceHalfW": 121,
    "anchor": [
      237.0,
      166.53338033291988
    ],
    "footprint": [
      3,
      2
    ],
    "sha256": "1e2c04fcd4ee86ade5610fbf2c54c129f61d73f24951f0a0efba6c9aa096ba61"
  },
  "180": {
    "file": "bed-repaired-180-v1.webp",
    "width": 600,
    "height": 480,
    "sourceHalfW": 121,
    "anchor": [
      362.50000000000006,
      167.40397884353143
    ],
    "footprint": [
      2,
      3
    ],
    "sha256": "70ec428baa49e77ea770a54c68a89bfc4cdf2bf2db726fd19a33b396bd83245a"
  },
  "270": {
    "file": "bed-repaired-270-v1.webp",
    "width": 600,
    "height": 480,
    "sourceHalfW": 121,
    "anchor": [
      238.99999999999997,
      177.31304179026458
    ],
    "footprint": [
      3,
      2
    ],
    "sha256": "adc4a263b0ce4ff19e417331a06633ca18bf45488a77a799b9ea4a9fd52f0d36"
  }
});
export const BED_ADOPTED_FILES = Object.freeze(Object.fromEntries(Object.entries(BED_ADOPTED_VIEWS).map(([angle,view])=>[angle,new URL("../bed-four-direction-repair-v1/"+view.file,import.meta.url)])));

// Approved repaired v2. Rollback selector is the only setting to change.
export const DESK_ART_VERSION='repair-v2';
export const DESK_ADOPTED_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(a=>[a,new URL(`../desk-design-repair-v2/desk-repaired-${a}.webp`,import.meta.url)])));
export const DESK_ADOPTED_LAYOUTS=Object.freeze({
  "0": {
    "sourceHalfW": 130,
    "anchor": [
      255.9999999999999,
      370.7499999999999
    ],
    "width": 627,
    "height": 627,
    "footprint": [
      2,
      1
    ]
  },
  "90": {
    "sourceHalfW": 130,
    "anchor": [
      336.7727272727273,
      378.425
    ],
    "width": 627,
    "height": 627,
    "footprint": [
      1,
      2
    ]
  },
  "180": {
    "sourceHalfW": 130,
    "anchor": [
      264.75,
      353.7124999999999
    ],
    "width": 627,
    "height": 627,
    "footprint": [
      2,
      1
    ]
  },
  "270": {
    "sourceHalfW": 130,
    "anchor": [
      337.63636363636374,
      367.075
    ],
    "width": 627,
    "height": 627,
    "footprint": [
      1,
      2
    ]
  }
});

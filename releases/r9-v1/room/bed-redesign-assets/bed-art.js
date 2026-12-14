export const BED_REDESIGN_VIEWS=Object.freeze({
  "0": {
    "file": "bed-0.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 91.42857142857143,
    "anchor": [
      283.42857142857144,
      210.28571428571428
    ],
    "footprint": [
      2,
      3
    ],
    "sha256": "62c5b59065e1c638adf9d480b8e0ba922de8422494a365efa5837f9b3c6e0bd7"
  },
  "180": {
    "file": "bed-180.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 91.42857142857143,
    "anchor": [
      283.42857142857144,
      210.28571428571428
    ],
    "footprint": [
      2,
      3
    ],
    "sha256": "5b46a4a95da8cd497d6954ea6a46104bce643d850146f7d0c4f4b9ae72cfbc37"
  },
  "270": {
    "file": "bed-270.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 91.42857142857143,
    "anchor": [
      228.57142857142856,
      210.28571428571428
    ],
    "footprint": [
      3,
      2
    ],
    "sha256": "015eb3c12ed2b3d0c3f1ef1be6e26a859e6209c1056992d8b88ee91ed4ab9ae7"
  },
  "90": {
    "file": "bed-90.webp",
    "width": 512,
    "height": 512,
    "sourceHalfW": 91.42857142857143,
    "anchor": [
      228.57142857142856,
      210.28571428571428
    ],
    "footprint": [
      3,
      2
    ],
    "sha256": "0e34b2fde7e6bc0c385a3e4b02cdad1a4c2ed0d1953a8627bfb4a957f5d1331d"
  }
});
export const BED_REDESIGN_FILES=Object.freeze(Object.fromEntries(Object.entries(BED_REDESIGN_VIEWS).map(([a,v])=>[a,new URL(v.file,import.meta.url)])));

// Private C only. Change this one value to 'legacy' and reload to roll back.
export const WALL_CLOCK_ASSET_VERSION='v2';
export function wallClockAssetURLs(version=WALL_CLOCK_ASSET_VERSION){
  const paths=version==='legacy'?['../furniture-candidates/new-items/wall-clock-left-a-candidate.webp','../furniture-candidates/new-items/wall-clock-right-a-candidate.webp']:version==='v2'?['../wall-clock-design-repair-v2/clock-v2-left.webp','../wall-clock-design-repair-v2/clock-v2-right.webp']:null;
  if(!paths)throw new Error(`Unknown private clock version: ${version}`);
  return Object.freeze({left:new URL(paths[0],import.meta.url),right:new URL(paths[1],import.meta.url)});
}

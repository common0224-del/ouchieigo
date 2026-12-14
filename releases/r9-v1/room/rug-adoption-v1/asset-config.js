// Private candidate. Reverting artwork also requires its matching source layout.
export const RUG_ASSET_VERSION='redesign-v1';
export function rugAssetURL(version=RUG_ASSET_VERSION){
  const path=version==='redesign-v1'?'../rug-redesign-assets/rug.webp':version==='legacy'?'../furniture-candidates/new-items/round-rug-a-floor-candidate.webp':version==='new'?'../rug-design-repair-v1/rug-repaired.webp':null;
  if(!path)throw new Error(`Unknown private rug version: ${version}`);
  return new URL(path,import.meta.url);
}

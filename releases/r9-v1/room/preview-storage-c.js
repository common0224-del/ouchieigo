// Keep comparison sessions distinct without changing the v1 save schema.
export function previewStorageNamespace({bedV2Mode=false,furnitureV2Mode=false,
  bookshelfV9Mode=false,bookshelfIllustratedBBooksMode=false,deskV4Mode=false,deskStyleCMode=false,deskIllustratedBBooksMode=false,chairV3Mode=false,chairV4Mode=false,chairIllustratedAMode=false,roundTableAMode=false,roundRugAMode=false,wallClockAMode=false,floorV2Mode=false,demoMode='empty'}={}){
  const base=furnitureV2Mode?'c-preview-furniture-v2':bedV2Mode?'c-preview-bed-v2':'c-preview';
  return base+`${floorV2Mode?'-floor-v2':''}${bookshelfV9Mode?'-bookshelf-v9':''}${bookshelfIllustratedBBooksMode?'-bookshelf-illustrated-b-books':''}${deskV4Mode?'-desk-v4':''}${deskStyleCMode?'-desk-style-c':''}${deskIllustratedBBooksMode?'-desk-illustrated-b-books':''}${chairV3Mode?'-chair-v3':''}${chairV4Mode?'-chair-v4':''}${chairIllustratedAMode?'-chair-illustrated-a':''}${roundTableAMode?'-round-table-a':''}${roundRugAMode?'-round-rug-a':''}${wallClockAMode?'-wall-clock-a':''}-${demoMode}`;
}

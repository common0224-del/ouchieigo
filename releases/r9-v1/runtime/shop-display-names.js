import{ENGLISH_NAMES}from'./catalog-ui.js';
// Confirmation presentation only. Never used to build spoken phrases or product data.
export const PURCHASE_DISPLAY_NAMES=Object.freeze({'chest-of-drawers':'Drawers'});
export const purchaseDisplayName=product=>PURCHASE_DISPLAY_NAMES[product.id]??product.englishName??ENGLISH_NAMES[product.id];

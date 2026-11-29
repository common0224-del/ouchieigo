import {openCoinCore} from './../room/coin-system-core-v1/core.js';
import {SHOP_CATALOG} from './../room/coin-shop-v1/catalog.js';
import {ECONOMY_DB} from './config.js';
export const coreReady=openCoinCore({databaseName:ECONOMY_DB,catalog:SHOP_CATALOG});
export async function readEconomy(){const core=await coreReady;const [wallet,inventory]=await Promise.all([core.getWallet(),core.getInventory()]);return{wallet,inventory};}

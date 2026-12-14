import {emptyWindow,loadWindow,saveWindow,validWallItem,wallItemsOverlap} from './wall-decoration-c.js';
export const WINDOWS_STORAGE_KEY='window-instances-v1';
export const emptyWindowInstance=n=>({...emptyWindow(),id:'window-'+n});
export function validWindows(items,room){return Array.isArray(items)&&items.length>0&&items.every(p=>p&&typeof p==='object')&&new Set(items.map(p=>p.id)).size===items.length&&items.some(p=>p.id==='window-1')&&items.every(p=>p.typeId==='window'&&/^window-[1-9]\d*$/.test(p.id)&&validWallItem(p,room))&&!items.some((p,i)=>items.slice(i+1).some(q=>wallItemsOverlap(p,q)));}
export function extendWindows(items,quantity){const next=items.map(p=>({...p}));for(let n=1;next.length<Math.max(1,quantity);n++)if(!next.some(p=>p.id==='window-'+n))next.push(emptyWindowInstance(n));return next;}
export function loadWindows(storage,room,quantity){
 const legacy=loadWindow(storage,room);let items=[legacy.clock??legacy.window],recovered=legacy.recovered;
 try{const raw=storage.getItem(WINDOWS_STORAGE_KEY);if(raw!==null){const parsed=JSON.parse(raw);if(validWindows(parsed,room))items=parsed;else recovered=true;}}catch{recovered=true;}
 if(items.filter(p=>p.placed).length>quantity||items.length>Math.max(1,quantity))recovered=true;
 return{windows:extendWindows(items,quantity),recovered};
}
export function saveWindows(storage,items,room){if(!validWindows(items,room))return false;try{if(!saveWindow(storage,items.find(p=>p.id==='window-1'),room))return false;storage.setItem(WINDOWS_STORAGE_KEY,JSON.stringify(items));return true;}catch{return false;}}

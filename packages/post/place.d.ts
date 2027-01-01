export type Place={x:number;y:number;scale:number};
export type Size={width:number;height:number};
export const MIN_SCALE:number;
export const MAX_SCALE:number;
export function clampPlace(p:Place,box:Size,area:Size):Place;
export function rectOf(p:Place,box:Size,area:Size):{left:number;top:number;width:number;height:number};
export function cornerPlace(box:Size,area:Size,margin:{left:number;bottom:number},scale?:number):Place;
export function freeSpot(taken:number[],options:number[]):number;

import {STATIONS} from './rules.js';

export const RIVER_GAME='riverbank-fishing';
export const RIVER_PLAYERS=4;
export const RIVER_BOUNDS={minX:-22.8,maxX:22.8,minZ:-2.23,maxZ:22.2};

export function riverStations(seat,total){
 const offset=seat-(total-1)/2;
 return STATIONS.map(station=>{
  if(station.id==='dock')return {...station,x:offset*1.65,radius:.52};
  if(station.id==='base')return {...station,x:offset*11.2};
  return station;
 });
}

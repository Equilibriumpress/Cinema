import {createTravelRenderer,type TravelConfig} from '../_shared/geographic/travel';
import sources from '../lisbon-geographic-city-r2/sources.json';
import {DIRECTION} from './scenes';
export const createRenderer=()=>createTravelRenderer('lisbon-geographic-city-r3',sources.travel as TravelConfig,{fidelity:true,director:DIRECTION});

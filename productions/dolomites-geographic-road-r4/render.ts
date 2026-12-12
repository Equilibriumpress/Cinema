import {createTravelRenderer,type TravelConfig} from '../_shared/geographic/travel';
import sources from '../dolomites-geographic-road-r2/sources.json';
import {DIRECTION} from './scenes';
export const createRenderer=()=>createTravelRenderer('dolomites-geographic-road-r4',sources.travel as TravelConfig,{fidelity:true,director:DIRECTION});

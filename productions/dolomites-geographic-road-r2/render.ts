import {createTravelRenderer,type TravelConfig} from '../_shared/geographic/travel';
import sources from './sources.json';
export const createRenderer=()=>createTravelRenderer('dolomites-geographic-road-r2',sources.travel as TravelConfig,{fidelity:true});

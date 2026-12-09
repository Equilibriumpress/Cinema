import {createTravelRenderer,type TravelConfig} from '../_shared/geographic/travel';
import sources from './sources.json';
export const createRenderer=()=>createTravelRenderer('lisbon-geographic-city',sources.travel as TravelConfig);

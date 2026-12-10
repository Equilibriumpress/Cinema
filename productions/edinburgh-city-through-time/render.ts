import {createTravelRenderer,type TravelConfig} from '../_shared/geographic/travel';
import sources from './sources.json';
import {DIRECTION,EDITORIAL} from './scenes';
export const createRenderer=()=>createTravelRenderer('edinburgh-city-through-time',sources.travel as TravelConfig,{fidelity:true,director:DIRECTION,editorial:EDITORIAL});

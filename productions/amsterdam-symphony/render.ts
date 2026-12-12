import {createSymphonyRenderer} from '../_shared/city-symphony/renderer';
import {SHOTS,MOSAIC} from './scenes';
import sources from './sources.json';
export const createRenderer=()=>createSymphonyRenderer({folder:'city-symphony/amsterdam-symphony',assets:sources.assets,shots:SHOTS,mosaic:MOSAIC,title:'Amsterdam Symphony'});

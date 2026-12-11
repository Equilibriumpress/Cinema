import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {buildHold} from '../_shared/animestudio/hold';
export const createRenderer=()=>createAnimeRenderer(buildHold);

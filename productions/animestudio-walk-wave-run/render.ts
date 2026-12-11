import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {buildWalk} from '../_shared/animestudio/walk';
export const createRenderer=()=>createAnimeRenderer(buildWalk);

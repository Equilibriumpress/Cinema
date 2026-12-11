import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {buildHello} from '../_shared/animestudio/hello';
export const createRenderer=()=>createAnimeRenderer(buildHello);

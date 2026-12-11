import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {buildGestures} from '../_shared/animestudio/gestures';
export const createRenderer=()=>createAnimeRenderer(buildGestures);

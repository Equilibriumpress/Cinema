import type { SceneDoc, ToonDoc } from '@anime-studio/core';
import original from './hello.original.scene.json';
import pip from './pip.toon.json';
// Visual adaptation: preserve original animation and physics; omit speech/audio without its licensed media.
export function buildHello(){
  const {audio,lipsync,...rest}=original;
  const doc={...rest,script:rest.script.filter(a=>a.action!=='say')} as unknown as SceneDoc;
  return {doc,characters:{pip:pip as unknown as ToonDoc}};
}

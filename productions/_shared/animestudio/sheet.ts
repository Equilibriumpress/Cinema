import type { SceneDoc, ToonDoc } from '@anime-studio/core';
import { type CartoonLook, cartoonCharacter } from '@anime-studio/kit';
export const W = 1280;
export const H = 720;
/** Where the feet stand. */
export const FLOOR = 620;

/** Two generic looks; any `CartoonLook` works. */
export const LOOKS: Record<string, CartoonLook> = {
  ana: {
    name: "Ana", build: "woman", female: true, skin: "#c68863", hair: "ponytail", hairColor: "#3a2418",
    top: "tee", topColor: "#e2584a", bottom: "pants", bottomColor: "#34406b", shoes: "sneakers", shoeColor: "#f4f1ea",
  } as CartoonLook,
  ben: {
    name: "Ben", build: "man", skin: "#f0c8a8", hair: "sidePart", hairColor: "#5a3b22",
    top: "polo", topColor: "#3f8fd2", bottom: "pants", bottomColor: "#4a4038", shoes: "sneakers", shoeColor: "#2b2b2b",
  } as CartoonLook,
};

export const cast = (...ids: string[]): Record<string, ToonDoc> =>
  Object.fromEntries(ids.map((id) => [id, cartoonCharacter(LOOKS[id])]));

/** A flat room: a wall, a floor from FLOOR down, a ruler of ticks so sliding feet show. */
export const room = () => {
  const ticks = Array.from({ length: 17 }, (_, i) => `<path d="M${i * 80} ${FLOOR} v14" stroke="#b9a98f" stroke-width="3"/>`).join("");
  return `<rect x="0" y="0" width="${W}" height="${FLOOR}" fill="#f3ead8"/>
  <rect x="0" y="${FLOOR}" width="${W}" height="${H - FLOOR}" fill="#d8c7a6"/>
  <path d="M0 ${FLOOR} H${W}" stroke="#8c7a5c" stroke-width="4"/>${ticks}`;
};

/** A scene document with the room as its only layer. */
export const sceneDoc = (duration: number, extra: Partial<SceneDoc>): SceneDoc =>
  ({
    format: "toon-scene", version: 1, width: W, height: H, fps: 30, duration, background: "#f3ead8",
    camera: { x: W / 2, y: H / 2, zoom: 1 },
    layers: [{ id: "room", art: room() }],
    ...extra,
  }) as SceneDoc;


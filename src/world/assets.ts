import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { profile } from '../data/profile';
import { loadImage } from './textures/canvas';

/**
 * Photographic materials and the rendered room. Every file is local and every
 * one is optional: whatever fails to load falls back to a painted substitute.
 * Sources and licences are listed in public/scene/CREDITS.md.
 */
const file = (name: string): string => `./scene/${name}`;

export interface SceneAssets {
  deskColor: HTMLImageElement | null;
  deskRough: HTMLImageElement | null;
  /** Greyscale height maps, tiling over 30 cm. */
  leather: HTMLImageElement | null;
  linen: HTMLImageElement | null;
  room: HTMLImageElement | null;
  /** The picture for the frame on the desk: public/photo.jpg. */
  photo: HTMLImageElement | null;
  /** What the desk "sees" around it, for reflections and soft light. */
  surroundings: THREE.DataTexture | null;
}

async function loadSurroundings(): Promise<THREE.DataTexture | null> {
  try {
    const texture = await new HDRLoader().loadAsync(file('room.hdr'));
    texture.mapping = THREE.EquirectangularReflectionMapping;
    return texture;
  } catch (error) {
    console.warn('The room light map is unavailable; using a simpler one.', error);
    return null;
  }
}

export async function loadAssets(): Promise<SceneAssets> {
  const [deskColor, deskRough, leather, linen, room, photo, surroundings] = await Promise.all([
    loadImage(file('desk-color.webp')),
    loadImage(file('desk-rough.webp')),
    loadImage(file('leather-height.webp')),
    loadImage(file('linen-height.webp')),
    loadImage(file('room.webp')),
    loadImage(profile.photo),
    loadSurroundings(),
  ]);
  return { deskColor, deskRough, leather, linen, room, photo, surroundings };
}

export const PEOPLE_LOOP = file('people.mp4');

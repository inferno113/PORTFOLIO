/**
 * Every adjustable dimension, colour and timing of the 3D world.
 * Scale: 1 world unit is 10 cm. Everything happens on one desk, whose top is
 * y = 0; +z points towards the visitor.
 */

/** Page layout units used by the page painter. */
export const PAGE = { width: 1000, height: 1350, margin: 92 } as const;

export const BOOK = {
  pageWidth: 2.0,
  pageHeight: 2.7,
  boardWidth: 2.08,
  boardHeight: 2.84,
  board: 0.05,
  /** How far a closed spine rounds outwards. */
  spineBulge: 0.1,
  /** Horizontal distance from the gutter over which pages curve down into the binding. */
  gutterCurve: 0.2,
  gutterDepth: 0.05,
} as const;

/** The six books standing at the back of the desk. */
export const ROW = {
  z: -0.55,
  spacing: 1.34,
  offsetX: 0.07,
  /** Every book stands at this angle: spine towards the visitor, cover foreshortened. */
  yaw: 1.13,
  /** Outer books turn this share of the way to face the camera, so all covers show alike. */
  fan: 0.62,
  /** Distance a chosen book slides out of the row. It never turns while doing so. */
  pull: 1.2,
} as const;

/** Where a book lies open: the middle of the leather, in front of the row. */
export const READING = { x: 0, z: 2.05 } as const;

export const DESK = {
  width: 34,
  back: -3.7,
  /** Far enough forward that a tall phone screen never sees the edge. */
  front: 14,
  leather: { width: 6.7, depth: 3.9, radius: 0.16, color: '#1d2b22' },
} as const;

/** The framed photograph, the pen holder and the card: the right 30% of the first view. */
export const PORTRAIT = {
  frame: { x: 5.52, z: 0.1, width: 2.74, height: 3.52, turn: -0.16, lean: 0.12 },
  cup: { x: 7.5, z: -0.12, radius: 0.41, height: 1.14 },
  note: { x: 8.42, z: 0.95, width: 1.74, height: 1.15, turn: -0.12, lean: 0.36 },
} as const;

export const LAMP = {
  base: [-5.75, 0, -0.35],
  head: [-4.4, 2.95, 0.8],
  /**
   * Where its light is worked out from: above the shade, not at the bulb. Real
   * bulbs this close light the near page twice as brightly as the far one.
   */
  source: [-3.2, 5.3, 1.3],
  /** The point of the desk the shade is turned towards. */
  aim: [-0.35, 0, 1.95],
} as const;

export const CAMERA = { fov: 30, near: 0.1, far: 140 } as const;

/** Objects on this three.js layer also appear in the polish of the desk. */
export const REFLECTED = 1;

/** First view of the desk: how much of its width to take in, and the height looked at. */
export const LANDING = { width: 16.9, phoneWidth: 5.1, lookAt: 2.46 } as const;

/** The rendered room behind the desk: distance, and its extent as tangents from the camera. */
export const BACKDROP = {
  distance: 62,
  eye: [1.4, 3.35, 17.7],
  left: -0.7,
  right: 0.7,
  bottom: -0.225,
  top: 0.255,
  /**
   * How far right the engineer reaches, also as a tangent. Squarer windows see
   * less of the sides, so there the room slides left, by `slide` at most, to
   * keep him in view.
   */
  engineer: 0.5,
  slide: 0.11,
  /**
   * Where whoever moves belongs. `place` is their window in the picture and
   * `frame` their share of the video, both as left, bottom, right, top in 0..1.
   * The picture was rendered 2400 x 823; the windows are given in its pixels.
   */
  people: [
    { place: [1815 / 2400, 212 / 823, 2079 / 2400, 546 / 823], frame: [0, 0, 1, 1] },
  ],
} as const;

export const COLORS = {
  background: 0x080504,
  /** Where detail pages begin and end: --night in styles/base.css. */
  night: '#0c0908',
  paper: '#f4ecdb',
  paperTinted: '#ecdfc6',
  ink: '#140d09',
  inkSoft: '#2c2017',
  accent: '#7a2712',
  gold: '#96682c',
  pencil: '#4d4338',
  lamp: 0xffd2a0,
  spotlight: 0xffe9c8,
} as const;

/** Strength of each light. `room` is everything except the lamp and the cursor's light. */
export const LIGHT = {
  key: 900,
  /** Warm light from the right, so that covers show their colour. */
  fill: 380,
  environment: 1.0,
  lamp: 17,
  lampSpill: 3,
  /** Brightness of the lamp while browsing, 0..1. At 0 it switches on when a book opens. */
  lampAtRest: 0,
  /** How far the room dims once the lamp is lit. */
  roomWhileReading: 0.32,
} as const;

/** Cursor reading light. */
export const SPOTLIGHT = {
  radius: 1.05,
  intensity: 1.05,
  /** Higher follows the cursor more tightly. */
  follow: 14,
  fade: 8,
} as const;

/** Seconds. */
export const TIMING = {
  entrance: 1,
  /** Read: the book lies down, its cover opens, the first page turns. */
  layDown: 0.66,
  openCover: 0.5,
  firstTurn: 0.44,
  toReading: 1.28,
  lamp: 0.32,
  /** Close: the same in reverse. */
  closeCover: 0.4,
  standUp: 0.6,
  turn: 0.54,
  flipIn: 0.68,
  flipOut: 0.58,
  acrossPage: 0.32,
} as const;

/** How quickly a hovered book slides out. Higher is faster. */
export const PULL_RATE = 11;

/** Input tuning for browsing the row. */
export const SCROLL = { threshold: 40, lockMs: 300, pauseMs: 150, swipePx: 44, swipeAgainPx: 130, releaseMs: 900 } as const;

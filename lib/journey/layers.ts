import type { Frame } from "./journey";

/** The part of the map that is on screen, in map units. */
export interface View {
  scale: number; // screen px per map unit
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function viewOf(frame: Frame, width: number, height: number): View {
  const wide = width > 800; // leaves room for the text on the left
  const scale = Math.min(width, height) / frame.span;
  const left = frame.center[0] - (width * (wide ? 0.68 : 0.5)) / scale;
  const top = frame.center[1] - (height * (wide ? 0.54 : 0.42)) / scale;
  return { scale, left, top, right: left + width / scale, bottom: top + height / scale };
}

const MAX_ZOOM = 1.6; // how far one picture may be scaled down
const MAX_AREA = 2.5; // size of one picture in screens
const SAMPLES = 240;

/**
 * Filling the outlines is far too slow for every frame on a phone. The camera
 * path is known in advance, so it is cut into a few sections. Each section gets
 * one prepared picture that covers all its views, and a frame only moves it.
 */
export function planLayers(
  frameAtPosition: (t: number) => Frame,
  width: number,
  height: number,
): View[] {
  const layers: View[] = [];
  let current: View | undefined;
  let smallest = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const view = viewOf(frameAtPosition(i / SAMPLES), width, height);
    if (current) {
      const joined: View = {
        scale: Math.max(current.scale, view.scale),
        left: Math.min(current.left, view.left),
        top: Math.min(current.top, view.top),
        right: Math.max(current.right, view.right),
        bottom: Math.max(current.bottom, view.bottom),
      };
      const area = (joined.right - joined.left) * (joined.bottom - joined.top) * joined.scale ** 2;
      const lowest = Math.min(smallest, view.scale);
      if (joined.scale / lowest <= MAX_ZOOM && area <= MAX_AREA * width * height) {
        current = joined;
        smallest = lowest;
        continue;
      }
      layers.push(current);
    }
    // Start with the last view of the section before, so there is no hole in between.
    const before = i > 0 ? viewOf(frameAtPosition((i - 1) / SAMPLES), width, height) : view;
    current = {
      scale: Math.max(before.scale, view.scale),
      left: Math.min(before.left, view.left),
      top: Math.min(before.top, view.top),
      right: Math.max(before.right, view.right),
      bottom: Math.max(before.bottom, view.bottom),
    };
    smallest = Math.min(before.scale, view.scale);
  }
  if (current) layers.push(current);
  return layers;
}

export function covers(layer: View, view: View): boolean {
  const slack = 1.5 / view.scale; // positions between two samples can differ by a pixel
  return (
    layer.left <= view.left + slack &&
    layer.top <= view.top + slack &&
    layer.right >= view.right - slack &&
    layer.bottom >= view.bottom - slack
  );
}

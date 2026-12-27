"use client";

import { useEffect, useRef } from "react";
import { Barcode } from "./Barcode";
import { useReducedMotion } from "./useMediaQuery";

type Point = [number, number];
interface Place {
  x: number;
  y: number;
  angle: number;
}

const SPEED = 55; // px per second
const LETTER_HEIGHT = 28;
const STEP = 2; // px between two stored places on a path

/** Places at equal distances along a chain of cubic curves, so letters move at constant speed. */
function trace(points: Point[]): Place[] {
  const dense: Point[] = [];
  for (let i = 0; i + 3 < points.length; i += 3) {
    const curve = points.slice(i, i + 4);
    for (let k = i === 0 ? 0 : 1; k <= 120; k++) {
      const t = k / 120;
      const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      dense.push([0, 1].map((axis) => curve.reduce((sum, p, n) => sum + p[axis] * weights[n], 0)) as Point);
    }
  }
  const places: Place[] = [];
  let next = 0;
  let covered = 0;
  for (let i = 1; i < dense.length; i++) {
    const [[ax, ay], [bx, by]] = [dense[i - 1], dense[i]];
    const length = Math.hypot(bx - ax, by - ay);
    const angle = Math.atan2(by - ay, bx - ax);
    while (next <= covered + length) {
      const t = length === 0 ? 0 : (next - covered) / length;
      places.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle });
      next += STEP;
    }
    covered += length;
  }
  return places;
}

/**
 * Raw database text runs in, the finished chain runs out. Letters are drawn one
 * by one on a canvas: this looks the same in every browser and stays cheap.
 */
export function Belt({ ean, raw, chain }: { ean: string; raw: string[]; chain: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const styles = getComputedStyle(element);
    const deep = styles.getPropertyValue("--deep");
    let [width, height] = [0, 0];
    let into: Place[] = [];
    let out: Place[] = [];
    let ribbon = new Path2D();
    let request = 0;
    let visible = true;
    let last = 0;
    let offset = 0;

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    /** Each letter once as a picture. Phones draw a rotated picture much faster than rotated text. */
    const prepare = (words: string[], font: string, color: string) => {
      const pictures = new Map<string, HTMLCanvasElement>();
      const pictureOf = (letter: string, width: number) => {
        const known = pictures.get(letter);
        if (known) return known;
        const picture = document.createElement("canvas");
        picture.width = Math.ceil((width + 4) * ratio);
        picture.height = LETTER_HEIGHT * ratio;
        const brush = picture.getContext("2d");
        if (brush) {
          brush.scale(ratio, ratio);
          brush.font = font;
          brush.fillStyle = color;
          brush.textBaseline = "middle";
          brush.fillText(letter, 2, LETTER_HEIGHT / 2);
        }
        pictures.set(letter, picture);
        return picture;
      };
      context.font = font;
      let position = 0;
      const letters = [...words.map((word) => `${word}      `).join("")].map((letter) => {
        const size = context.measureText(letter).width;
        const entry = {
          picture: letter === " " ? undefined : pictureOf(letter, size),
          middle: position + size / 2,
        };
        position += size;
        return entry;
      });
      return { letters, length: position };
    };
    const prepareAll = () => ({
      raw: prepare(raw, `500 17px ${styles.fontFamily}`, "rgba(28,18,16,.68)"),
      chain: prepare(chain, `600 19px ${styles.fontFamily}`, "#fff"),
    });
    let texts = prepareAll();

    const layout = () => {
      [width, height] = [element.clientWidth, element.clientHeight];
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
            const place = (values: Point[]) => values.map(([x, y]): Point => [x * width, y * height]);
      const narrow = width < 700;
      into = trace(
        place(
          narrow
            ? [[-0.1, 0.42], [0.1, 0.62], [0.42, 0.42], [0.34, 0.27], [0.27, 0.14], [0.08, 0.2], [0.12, 0.4], [0.15, 0.58], [0.3, 0.63], [0.5, 0.62]]
            : [[-0.03, 0.62], [0.12, 0.8], [0.33, 0.5], [0.25, 0.22], [0.2, 0.04], [0.09, 0.1], [0.11, 0.34], [0.14, 0.66], [0.32, 0.66], [0.5, 0.6]],
        ),
      );
      const outPoints = place(
        narrow
          ? [[0.5, 0.62], [0.72, 0.61], [0.7, 0.3], [0.86, 0.3], [1.02, 0.3], [1.04, 0.45], [1.15, 0.4]]
          : [[0.5, 0.6], [0.68, 0.54], [0.7, 0.12], [0.82, 0.16], [0.94, 0.2], [0.9, 0.62], [1.06, 0.42]],
      );
      out = trace(outPoints);
      ribbon = new Path2D();
      ribbon.moveTo(...outPoints[0]);
      for (let i = 1; i < outPoints.length; i += 3) {
        ribbon.bezierCurveTo(...outPoints[i], ...outPoints[i + 1], ...outPoints[i + 2]);
      }
    };

    const write = (places: Place[], text: typeof texts.raw) => {
      const length = places.length * STEP;
      const start = (offset % text.length) - text.length;
      for (let begin = start; begin < length; begin += text.length) {
        for (const { picture, middle } of text.letters) {
          const place = picture && places[Math.round((begin + middle) / STEP)];
          if (!place) continue;
          const [cos, sin] = [Math.cos(place.angle) * ratio, Math.sin(place.angle) * ratio];
          context.setTransform(cos, sin, -sin, cos, place.x * ratio, place.y * ratio);
          const letterWidth = picture.width / ratio;
          context.drawImage(picture, -letterWidth / 2, -LETTER_HEIGHT / 2, letterWidth, LETTER_HEIGHT);
        }
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      write(into, texts.raw);
      context.strokeStyle = deep;
      context.lineWidth = 46;
      context.stroke(ribbon);
      write(out, texts.chain);
    };
    const tick = (time: number) => {
      // After a pause the text continues where it was.
      offset += (Math.min(50, time - last) / 1000) * SPEED;
      last = time;
      draw();
      request = visible ? requestAnimationFrame(tick) : 0;
    };
    const resize = () => {
      layout();
      draw();
    };

    resize();
    if (!reduced) request = requestAnimationFrame(tick);
    document.fonts.ready.then(() => {
      texts = prepareAll();
      draw();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced && !request) request = requestAnimationFrame(tick);
    });
    observer.observe(element);
    window.addEventListener("resize", resize);
    return () => {
      visible = false;
      cancelAnimationFrame(request);
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [raw, chain, reduced]);

  return (
    <div aria-hidden="true" className="relative min-h-72 w-full flex-1">
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <Barcode
        ean={ean}
        className="!absolute top-[62%] left-1/2 h-[92px] w-44 -translate-x-1/2 -translate-y-1/2 min-[700px]:top-[60%]"
      />
    </div>
  );
}

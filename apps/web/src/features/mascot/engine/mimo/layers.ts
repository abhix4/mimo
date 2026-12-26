import { bindContour } from './contours.ts';

let instance = 0;
export const degrees = (radians: number) => radians * 180 / Math.PI;

/** Mount one illustration. Scope fragment references to keep multiple characters independent. */
export function createLayers(art: string, name: string) {
  const prefix = `${name}-${++instance}-`;
  const source = new DOMParser().parseFromString(art.replaceAll(name + '-', prefix), 'image/svg+xml');
  const svg = document.importNode(source.documentElement, true);
  if (!(svg instanceof SVGSVGElement)) throw new Error(`Invalid ${name} artwork`);
  const nodes = new Map<string, SVGElement>();
  const contours = new Map<string, ReturnType<typeof bindContour>>();
  for (const node of svg.querySelectorAll<SVGElement>('[id]')) {
    const name = node.id.slice(prefix.length);
    nodes.set(name, node);
    if (node.hasAttribute('d') && Object.keys(node.dataset).length) {
      const variants = Object.fromEntries(Object.entries(node.dataset)) as Record<string, string>;
      contours.set(name, bindContour(node.getAttribute('d')!, variants));
    }
  }
  function set(name: string, attribute: string, value: string) {
    const node = nodes.get(name)!;
    if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value);
  }
  function opacity(name: string, amount: number) {
    set(name, 'opacity', String(Math.max(0, Math.min(1, amount))));
  }
  function move(name: string, transform: string) {
    set(name, 'transform', transform);
  }
  function morph(name: string, weights: Record<string, number>) {
    set(name, 'd', contours.get(name)!(weights));
  }
  function skin(name: string, weights: Record<string, number>, arm: string) {
    set(name, 'd', contours.get('fingers')!(weights) + arm);
  }
  return { svg, move, morph, opacity, skin };
}

export type Layers = ReturnType<typeof createLayers>;

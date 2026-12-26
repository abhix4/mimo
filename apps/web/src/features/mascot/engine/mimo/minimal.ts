/** Rest dimensions in the SVG's local coordinates, with the floor at y = 0. */
export const mimoGeometry = {
  bodyScale: 1.23,
  shoulder: { x: 28, y: -79 },
  arm: { length: 25, tip: 16, cheekAngle: 3.52, contactStart: .7 },
  head: { y: -144, stretch: 100, scale: .95 },
  sideTorsoScale: .18,
  sideHeadScale: .18,
} as const;

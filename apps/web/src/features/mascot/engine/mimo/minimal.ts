export const mimoPalette = {
  fur: '#F0BFA3', furLight: '#F7D4BC', furShade: '#DDA789',
  body: '#D69C77', bodyShade: '#C58A65', bodyLight: '#E2B18C',
  cream: '#FFF1E1', creamShade: '#F8E4CE',
  earPink: '#F39189', earLight: '#F7B0A2', blush: '#F3A398',
  ink: '#4D3027', gold: '#F4C34E', lavender: '#B67DAA',
};

/** Rest dimensions in local coordinates, with the floor at y = 0. */
export const mimoGeometry = {
  height: 270,
  shoulder: { x: 33, y: -73 },
  head: { y: -122, stretch: 84 },
  sideTorsoScale: .18,
  sideHeadScale: .18,
} as const;

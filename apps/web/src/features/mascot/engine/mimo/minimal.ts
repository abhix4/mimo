export const mimoPalette = {
  fur: '#F6C4AE', furLight: '#FBD3BE', furShade: '#E8AA91',
  body: '#D48D6B', bodyShade: '#BE7656', bodyLight: '#E2A17E',
  cream: '#FFF9F2', creamShade: '#FCE5D6',
  earPink: '#FA8177', earLight: '#FF9B92', blush: '#FFA298',
  ink: '#392323', gold: '#F4C34E', lavender: '#B67DAA',
};

/** Rest dimensions in local coordinates, with the floor at y = 0. */
export const mimoGeometry = {
  height: 270,
  shoulder: { x: 28, y: -79 },
  // Idle frame 1: floor y=252, chin y=222, eyes y=208, ear tips y=176 on the sheet.
  head: { y: -148, stretch: 106, scale: .88 },
  bodyScale: 1.23,
  sideTorsoScale: .18,
  sideHeadScale: .18,
} as const;

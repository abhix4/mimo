/** Morph corresponding Bézier knots. The SVG stores each target beside its rest path. */
export function bindContour(rest: string, variants: Record<string, string>) {
  const tokenize = (path: string) => path.match(/[a-z]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi) ?? [];
  const tokens = tokenize(rest);
  const origin = tokens.map(Number);
  const deltas = Object.entries(variants).map(([key, path]) => {
    const target = tokenize(path);
    if (target.length !== tokens.length || target.some((token, i) =>
      Number.isNaN(origin[i]) ? token !== tokens[i] : !Number.isFinite(Number(token)))) {
      throw new Error(`Incompatible Mimo contour for ${key}`);
    }
    return { key, offsets: target.map((n, i) => Number(n) - origin[i]) };
  });
  const output = [...tokens];
  let previous = deltas.map(() => 0);
  let result = rest;
  return (weights: Record<string, number>) => {
    const values = deltas.map(({ key }) => weights[key] ?? 0);
    if (values.every((weight, i) => previous[i] === weight)) return result;
    previous = values;
    for (let i = 0; i < tokens.length; i++) {
      if (Number.isNaN(origin[i])) continue;
      let value = origin[i];
      for (let j = 0; j < deltas.length; j++) value += deltas[j].offsets[i] * values[j];
      output[i] = String(Math.round(value * 1000) / 1000);
    }
    result = output.join(' ');
    return result;
  };
}

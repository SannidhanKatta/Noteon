/** The first version saved an icon as its code points, like "1f4a5" or "269c-fe0f". This turns those back into the emoji. */
export function iconOf(saved?: string) {
  if (!saved || !/^[0-9a-f]{2,6}(-[0-9a-f]{2,6})*$/i.test(saved)) return saved;
  const points = saved.split("-").map((p) => parseInt(p, 16));
  return points.every((p) => p <= 0x10ffff) ? String.fromCodePoint(...points) : undefined;
}

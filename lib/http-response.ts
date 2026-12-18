export const json = (data: unknown, status = 200, maxAge = 0) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": maxAge ? `public, max-age=${maxAge}, stale-while-revalidate=${maxAge * 4}` : "no-store" },
  });

export const bad = (error: string, status = 400) => json({ error }, status);

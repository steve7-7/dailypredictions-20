// Same-origin ESPN event summary proxy (venue, predictor, last 5 games, injuries, odds).
// Keep imports out of this handler: Vite also loads it from its Node config.
interface RequestLike {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}
interface ResponseLike {
  status(code: number): ResponseLike;
  setHeader(name: string, value: string): ResponseLike;
  json(body: unknown): unknown;
}

const ESPN_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'Mozilla/5.0 (compatible; ScorePredicted/1.0)',
};

export default async function summary(req: RequestLike, res: ResponseLike) {
  if (req.method !== 'GET') {
    return res.setHeader('Allow', 'GET').status(405).json({ error: 'Method not allowed' });
  }
  const league = req.query?.league;
  const event = req.query?.event;
  if (
    typeof league !== 'string' ||
    !/^(soccer|basketball|football|baseball|hockey|tennis|golf|mma|racing)\/[a-z0-9][a-z0-9._-]{0,79}$/.test(league) ||
    typeof event !== 'string' ||
    !/^\d{1,12}$/.test(event)
  ) {
    return res.status(400).json({ error: 'Invalid league or event id' });
  }
  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/${league}/summary?event=${encodeURIComponent(event)}`;
    const upstream = await fetch(url, {
      headers: ESPN_HEADERS,
      signal: AbortSignal.timeout(8_000),
    });
    if (upstream.status === 400 || upstream.status === 404) {
      return res.setHeader('Cache-Control', 'public, s-maxage=300').status(404).json({ error: 'Match not found' });
    }
    if (!upstream.ok) throw new Error('Summary unavailable');
    const payload: unknown = await upstream.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('Invalid summary');
    }
    return res
      .setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120')
      .status(200)
      .json(payload);
  } catch {
    return res.setHeader('Cache-Control', 'no-store').status(503).json({ error: 'Summary temporarily unavailable' });
  }
}

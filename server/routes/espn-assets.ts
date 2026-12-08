import { RequestHandler } from "express";

/**
 * ESPN artwork proxy for prediction cards.
 *
 * Resolves club crests (from ESPN's keyless team lists), a league logo and a
 * country flag for a competition. Every failure path answers `200` with what
 * it has — the cards fall back to initials/text, so a missing logo is a
 * cosmetic downgrade, never a broken board.
 *
 * GET /api/espn-assets?league=Premier%20League&country=England&teams=Arsenal,Chelsea
 * → { teams: { Arsenal: "https://a.espncdn.com/…", Chelsea: "…" },
 *     leagueLogo?: "…", leagueFlag?: "https://flagcdn.com/w40/gb.png" }
 */

/** Competition name (normalized) → ESPN soccer league slug. */
const LEAGUE_SLUGS: Record<string, string> = {
  "premier league": "eng.1",
  championship: "eng.2",
  "league one": "eng.3",
  "league two": "eng.4",
  "la liga": "esp.1",
  "segunda division": "esp.2",
  "serie a": "ita.1",
  "serie b": "ita.2",
  bundesliga: "ger.1",
  "2 bundesliga": "ger.2",
  "ligue 1": "fra.1",
  "ligue 2": "fra.2",
  eredivisie: "ned.1",
  "eerste divisie": "ned.2",
  "primeira liga": "por.1",
  "liga nos": "por.1",
  "scottish premiership": "sco.1",
  "scottish premier league": "sco.1",
  "super lig": "tur.1",
  "turkey super lig": "tur.1",
  "belgian pro league": "bel.1",
  "jupiler league": "bel.1",
  "austrian bundesliga": "aut.1",
  "swiss super league": "sui.1",
  "greek super league": "gre.1",
  "danish superliga": "den.1",
  allsvenskan: "swe.1",
  eliteserien: "nor.1",
  veikkausliiga: "fin.1",
  "liga mx": "mex.1",
  brasileirao: "bra.1",
  "campeonato brasileiro": "bra.1",
  "argentina liga": "arg.1",
  mls: "usa.1",
  "saudi pro league": "sau.1",
  "j1 league": "jpn.1",
  "chinese super league": "chn.1",
  "k league 1": "kor.1",
  "russian premier league": "rus.1",
  "ukrainian premier league": "ukr.1",
  "romanian liga 1": "rou.1",
  "czech first league": "cze.1",
  "israeli premier league": "isr.1",
  "egyptian premier league": "egy.1",
  "south african premiership": "rsa.1",
  "a league": "aus.1",
  "indian super league": "ind.1",
};

/** Country / cluster name (normalized) → flagcdn ISO code. */
const FLAG_CODES: Record<string, string> = {
  england: "gb",
  scotland: "gb",
  wales: "gb",
  "northern ireland": "gb",
  "united kingdom": "gb",
  spain: "es",
  italy: "it",
  germany: "de",
  france: "fr",
  netherlands: "nl",
  portugal: "pt",
  belgium: "be",
  turkey: "tr",
  turkiye: "tr",
  brazil: "br",
  argentina: "ar",
  mexico: "mx",
  usa: "us",
  "united states": "us",
  canada: "ca",
  japan: "jp",
  china: "cn",
  "south korea": "kr",
  russia: "ru",
  ukraine: "ua",
  czechia: "cze",
  "czech republic": "cze",
  romania: "ro",
  greece: "gr",
  denmark: "dk",
  sweden: "se",
  norway: "no",
  finland: "fi",
  ireland: "ie",
  switzerland: "ch",
  austria: "at",
  poland: "pl",
  "saudi arabia": "sa",
  egypt: "eg",
  nigeria: "ng",
  "south africa": "za",
  australia: "au",
  india: "in",
  israel: "il",
  europe: "eu",
};

interface LeagueArtwork {
  at: number;
  /** normalized team name → crest URL, for the whole league. */
  available: Map<string, string>;
  leagueLogo?: string;
}

const ARTWORK_TTL = 24 * 60 * 60 * 1000;
const artworkCache = new Map<string, LeagueArtwork>();

/** Lowercase, strip diacritics/punctuation, collapse whitespace. */
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function sanitize(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[^\w\s.&-]/g, " ").trim().slice(0, maxLength);
}

async function fetchLeagueArtwork(slug: string): Promise<LeagueArtwork> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`${response.status}`);
    const payload = await response.json();

    // ESPN lists every team of the league with its crest; match locally so
    // one request covers all the cards on the board.
    const available = new Map<string, string>();
    let leagueLogo: string | undefined;
    for (const sport of payload?.sports ?? []) {
      for (const league of sport?.leagues ?? []) {
        const leagueLogoHref = league?.logos?.[0]?.href;
        if (typeof leagueLogoHref === "string") leagueLogo = leagueLogoHref;
        for (const entry of league?.teams ?? []) {
          const team = entry?.team;
          const name = team?.displayName ?? team?.shortDisplayName;
          const logo = team?.logos?.[0]?.href;
          if (typeof name === "string" && typeof logo === "string") {
            available.set(normalize(name), logo);
            for (const alt of team?.alternates ?? []) {
              if (typeof alt === "string") available.set(normalize(alt), logo);
            }
          }
        }
      }
    }

    return { at: Date.now(), available, leagueLogo };
  } finally {
    clearTimeout(timer);
  }
}

export const handleEspnAssets: RequestHandler = async (req, res) => {
  const league = sanitize(req.query.league, 80);
  const country = sanitize(req.query.country, 60);
  const teams = String(req.query.teams ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 30);

  const slug = league ? LEAGUE_SLUGS[normalize(league)] : undefined;
  const flagCode = country ? FLAG_CODES[normalize(country)] : undefined;

  let artwork: LeagueArtwork | undefined;
  if (slug) {
    const cached = artworkCache.get(slug);
    if (cached && Date.now() - cached.at < ARTWORK_TTL) {
      artwork = cached;
    } else {
      try {
        artwork = await fetchLeagueArtwork(slug);
        artworkCache.set(slug, artwork);
      } catch (error) {
        // ESPN unreachable: answer with the flag alone; cards fall back to
        // initials. Never surface a hard error for cosmetic data.
        console.warn(`espn-assets: ${slug} lookup failed`, error);
        artwork = { at: Date.now(), available: new Map() };
      }
    }
  }

  // Exact match first, then loose match, so "Manchester United FC" still
  // finds "Manchester United". Echoed back under the exact requested names
  // so the client reads its own team strings as keys.
  const resolved: Record<string, string> = {};
  if (artwork) {
    for (const name of teams) {
      const key = normalize(name);
      if (!key) continue;
      let hit = artwork.available.get(key);
      if (!hit) {
        for (const [candidate, logo] of artwork.available) {
          if (candidate.startsWith(key) || key.startsWith(candidate)) {
            hit = logo;
            break;
          }
        }
      }
      if (!hit) {
        for (const [candidate, logo] of artwork.available) {
          if (candidate.includes(key) || key.includes(candidate)) {
            hit = logo;
            break;
          }
        }
      }
      if (hit) resolved[name] = hit;
    }
  }

  res.json({
    teams: resolved,
    leagueLogo: artwork?.leagueLogo,
    leagueFlag: flagCode ? `https://flagcdn.com/w40/${flagCode}.png` : undefined,
  });
};

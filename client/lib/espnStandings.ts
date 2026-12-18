const ESPN_STANDINGS_BASE = "https://site.api.espn.com/apis/v2/sports";

export interface EspnStandingRow {
  id: string;
  rank: number | null;
  team: string;
  teamLogo?: string;
  group: string;
  wins: string;
  losses: string;
  draws?: string;
  ties?: string;
  points?: string;
  pct: string;
  gb: string;
  /** Percentage from 0 to 100, or null when ESPN did not supply one. */
  winPct: number | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function stat(entry: Record<string, unknown>, ...names: string[]) {
  const stats = Array.isArray(entry.stats) ? entry.stats : [];
  return stats.find(
    (item) =>
      isRecord(item) &&
      names.some((name) => item.name === name || item.abbreviation === name),
  ) as Record<string, unknown> | undefined;
}

function displayStat(
  entry: Record<string, unknown>,
  ...names: string[]
): string {
  const item = stat(entry, ...names);
  if (!item) return "—";
  return text(item.displayValue) || text(item.value) || "—";
}

function numericStat(
  entry: Record<string, unknown>,
  ...names: string[]
): number | null {
  const item = stat(entry, ...names);
  if (!item) return null;
  const raw =
    typeof item.value === "number"
      ? item.value
      : typeof item.value === "string" && item.value.trim()
        ? Number(item.value)
        : Number.NaN;
  if (Number.isFinite(raw)) return raw;
  const displayed = Number.parseFloat(text(item.displayValue));
  return Number.isFinite(displayed) ? displayed : null;
}

/** Convert ESPN's proportion (0.667) or percentage (66.7) without guessing. */
function winPercentage(entry: Record<string, unknown>): number | null {
  const item = stat(entry, "winPercent", "PCT");
  if (!item) return null;
  const display = text(item.displayValue).trim();
  const rawValue =
    typeof item.value === "number"
      ? item.value
      : typeof item.value === "string" && item.value.trim()
        ? Number(item.value)
        : Number.NaN;
  let value = display.includes("%")
    ? Number.parseFloat(display)
    : Number.isFinite(rawValue)
      ? rawValue
      : Number.parseFloat(display);
  if (!Number.isFinite(value)) return null;

  // ESPN normally supplies a proportion. A percent sign is explicit evidence
  // that the displayed number is already a percentage.
  if (!display.includes("%") && value >= 0 && value <= 1) value *= 100;
  return value >= 0 && value <= 100 ? value : null;
}

function teamLogo(team: Record<string, unknown>): string | undefined {
  if (typeof team.logo === "string" && team.logo) return team.logo;
  const logos = Array.isArray(team.logos) ? team.logos : [];
  const first = logos.find(isRecord);
  return first && typeof first.href === "string" ? first.href : undefined;
}

/** Flatten ESPN's league/conference children and remove repeated teams. */
export function parseEspnStandings(
  payload: unknown,
  leaguePath = "",
): EspnStandingRow[] {
  const rows: EspnStandingRow[] = [];
  const seen = new Set<string>();

  const visit = (node: unknown, parentGroup = "") => {
    if (Array.isArray(node)) {
      node.forEach((child) => visit(child, parentGroup));
      return;
    }
    if (!isRecord(node)) return;

    const hasEntries = Array.isArray(node.entries);
    const hasGroups = Array.isArray(node.children) || Boolean(node.standings);
    const group =
      !hasEntries &&
      hasGroups &&
      typeof node.name === "string" &&
      node.name.trim()
        ? node.name.trim()
        : parentGroup;

    if (Array.isArray(node.entries)) {
      node.entries.forEach((value) => {
        if (!isRecord(value) || !isRecord(value.team)) return;
        const team = value.team;
        const name = text(team.displayName) || text(team.name);
        if (!name.trim()) return;
        const id = text(team.id) || name.toLocaleLowerCase();
        if (seen.has(id)) return;
        seen.add(id);

        const rankValue =
          numericStat(value, "rank", "playoffSeed") ??
          (typeof value.rank === "number" ? value.rank : null) ??
          (typeof value.seed === "number" ? value.seed : null);
        const winPct = winPercentage(value);
        rows.push({
          id,
          rank:
            rankValue !== null && Number.isFinite(rankValue) ? rankValue : null,
          team: name,
          teamLogo: teamLogo(team),
          group,
          wins: displayStat(value, "wins"),
          losses: displayStat(value, "losses"),
          draws: leaguePath.startsWith("soccer/")
            ? displayStat(value, "ties")
            : undefined,
          ties: leaguePath.startsWith("football/")
            ? displayStat(value, "ties")
            : undefined,
          points: leaguePath.startsWith("soccer/")
            ? displayStat(value, "points")
            : undefined,
          pct:
            displayStat(value, "winPercent", "PCT") !== "—"
              ? displayStat(value, "winPercent", "PCT")
              : winPct !== null
                ? `${winPct.toFixed(1)}%`
                : "—",
          gb: displayStat(value, "gamesBehind", "GB"),
          winPct,
        });
      });
    }

    if (Array.isArray(node.children)) {
      node.children.forEach((child) => visit(child, group));
    }
    if (node.standings) visit(node.standings, group);
  };

  visit(payload);
  return rows;
}

export async function fetchEspnStandings(
  leaguePath: string,
  signal?: AbortSignal,
): Promise<EspnStandingRow[]> {
  if (
    !/^(basketball|football|soccer|baseball|hockey|tennis|mma)\/[a-z0-9][a-z0-9._-]{0,79}$/.test(
      leaguePath,
    )
  ) {
    throw new Error("Unsupported ESPN league path");
  }
  const response = await fetch(
    `${ESPN_STANDINGS_BASE}/${leaguePath}/standings`,
    { headers: { Accept: "application/json" }, signal },
  );
  if (!response.ok) {
    throw new Error(`ESPN standings returned HTTP ${response.status}`);
  }
  return parseEspnStandings(await response.json(), leaguePath);
}

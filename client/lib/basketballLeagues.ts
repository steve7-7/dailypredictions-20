export type BasketballRegion = "North America" | "Europe" | "Asia" | "Oceania" | "Americas" | "Africa" | "International";
export interface BasketballLeagueRef { id: string; name: string; short: string; country: string; region: BasketballRegion; providerId?: string; keywords?: string[]; ambiguousShort?: boolean; }

export const BASKETBALL_LEAGUES: BasketballLeagueRef[] = [
  { id:"nba", name:"NBA", short:"NBA", country:"United States", region:"North America", providerId:"7042", keywords:["nba scores","nba standings","nba schedule","nba live","nba playoffs","nba finals"] },
  { id:"wnba", name:"WNBA", short:"WNBA", country:"United States", region:"North America", keywords:["wnba scores","wnba standings","wnba schedule"] },
  { id:"nba-g-league", name:"NBA G League", short:"G League", country:"United States", region:"North America", keywords:["g league scores","nba g league standings"] },
  { id:"ncaa-basketball", name:"NCAA College Basketball", short:"NCAA", country:"United States", region:"North America", keywords:["college basketball scores","ncaa basketball standings","march madness","ncaa tournament"] },
  { id:"lnbp", name:"Liga Nacional de Baloncesto Profesional", short:"LNBP", country:"Mexico", region:"North America", keywords:["lnbp scores","mexico basketball league"] },
  { id:"cebl", name:"Canadian Elite Basketball League", short:"CEBL", country:"Canada", region:"North America", keywords:["cebl scores","canadian elite basketball league","canada basketball league"] },
  { id:"euroleague", name:"EuroLeague", short:"EuroLeague", country:"Europe", region:"Europe", providerId:"9001", keywords:["euroleague scores","euroleague standings","euroleague final four","euroleague basketball"] },
  { id:"eurocup", name:"EuroCup", short:"EuroCup", country:"Europe", region:"Europe", keywords:["eurocup scores","eurocup standings"] },
  { id:"basketball-champions-league", name:"Basketball Champions League", short:"BCL", country:"Europe", region:"Europe", keywords:["basketball champions league scores","bcl standings"] },
  { id:"liga-acb", name:"Liga ACB", short:"ACB", country:"Spain", region:"Europe", providerId:"8090", keywords:["liga acb scores","acb standings","liga endesa","spanish basketball league"] },
  { id:"bsl-turkey", name:"Basketbol Süper Ligi", short:"BSL", country:"Turkey", region:"Europe", keywords:["turkish basketball league","bsl scores","basketbol super ligi standings"] },
  { id:"lba-italy", name:"Lega Basket Serie A", short:"LBA", country:"Italy", region:"Europe", keywords:["lba scores","lega basket serie a","italian basketball league"] },
  { id:"bbl-germany", name:"Basketball Bundesliga", short:"BBL", country:"Germany", region:"Europe", keywords:["bbl scores","german basketball league","basketball bundesliga standings"] },
  { id:"lnb-pro-a", name:"LNB Pro A", short:"Pro A", country:"France", region:"Europe", keywords:["lnb pro a scores","french basketball league","betclic elite"] },
  { id:"greek-basket-league", name:"Greek Basket League", short:"GBL", country:"Greece", region:"Europe", keywords:["greek basketball league","gbl scores","basket league greece"] },
  { id:"lkl-lithuania", name:"Lietuvos Krepšinio Lyga", short:"LKL", country:"Lithuania", region:"Europe", keywords:["lkl scores","lithuanian basketball league","lkl standings"] },
  { id:"aba-league", name:"Adriatic League", short:"ABA", country:"Adriatic region", region:"Europe", keywords:["aba league scores","adriatic league standings","liga aba"] },
  { id:"vtb-united-league", name:"VTB United League", short:"VTB", country:"Russia", region:"Europe", keywords:["vtb united league scores","vtb standings"] },
  { id:"basketball-africa-league", name:"Basketball Africa League", short:"BAL", country:"Africa", region:"Africa", keywords:["bal scores","basketball africa league standings"] },
  { id:"lnb-argentina", name:"Liga Nacional de Básquet", short:"LNB", country:"Argentina", region:"Americas", keywords:["argentina basketball league","lnb scores","liga nacional de basquet standings"] },
  { id:"nbb-brazil", name:"Novo Basquete Brasil", short:"NBB", country:"Brazil", region:"Americas", keywords:["nbb scores","brazil basketball league","novo basquete brasil standings"] },
  { id:"lpb-venezuela", name:"Liga Profesional de Baloncesto", short:"LPB", country:"Venezuela", region:"Americas", keywords:["venezuela basketball league","lpb scores"] },
  { id:"cba-china", name:"Chinese Basketball Association", short:"CBA", country:"China", region:"Asia", ambiguousShort:true, keywords:["chinese basketball association scores","cba china scores","china basketball league","cba standings china"] },
  { id:"b-league-japan", name:"B.League", short:"B.League", country:"Japan", region:"Asia", keywords:["b league japan","japanese basketball league","b.league scores"] },
  { id:"pba-philippines", name:"Philippine Basketball Association", short:"PBA", country:"Philippines", region:"Asia", keywords:["pba scores","philippine basketball association","pba standings"] },
  { id:"kbl-korea", name:"Korean Basketball League", short:"KBL", country:"South Korea", region:"Asia", keywords:["kbl scores","korean basketball league standings"] },
  { id:"nbl-australia", name:"National Basketball League", short:"NBL", country:"Australia", region:"Oceania", ambiguousShort:true, keywords:["nbl australia scores","australian basketball league","nbl australia standings"] },
];
export const BASKETBALL_REGIONS: BasketballRegion[] = ["North America","Europe","Americas","Asia","Oceania","Africa","International"];
export function findBasketballLeague(id: string | null | undefined): BasketballLeagueRef | null { return id ? BASKETBALL_LEAGUES.find((league) => league.id === id) ?? null : null; }
export function basketballLeaguesIn(region: BasketballRegion): BasketballLeagueRef[] { return BASKETBALL_LEAGUES.filter((league) => league.region === region); }
export function basketballKeywords(): string[] {
  const base = ["basketball scores","basketball live scores","basketball standings","basketball schedule","basketball results","NBA scores","NBA live scores","NBA standings","NBA scores today","EuroLeague scores","EuroLeague standings","college basketball scores","live basketball scoreboard","basketball scores today"];
  const terms = [...base, ...BASKETBALL_LEAGUES.flatMap((league) => [league.name, ...(league.ambiguousShort ? [] : [`${league.short} scores`, `${league.short} standings`]), ...(league.keywords ?? [])])];
  return [...new Map(terms.map((term) => [term.trim().toLowerCase(), term.trim()])).values()];
}

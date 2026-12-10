export type GameId =
  | "tapper"
  | "paperboy"
  | "qbert"
  | "defender"
  | "donkeykong"
  | "frogger"
  | "pacman"
  | "digdug"
  | "centipede"
  | "burgertime"
  | "joust"
  | "robotron";

export interface ArcadeGameMeta {
  id: GameId;
  number: number;
  title: string;
  shortTag: string;
  year: number;
  academyModule: number;
  moduleTitle: string;
  tagline: string;
  mapsFeature: string;
  built: boolean;
}

export const ARCADE_CATALOG: readonly ArcadeGameMeta[] = [
  {
    id: "tapper",
    number: 1,
    title: "TAPPER",
    shortTag: "TAP",
    year: 1983,
    academyModule: 1,
    moduleTitle: "GBP Foundations",
    tagline: "Slide glowing 5-star reviews down 4 Google Maps ranking lanes.",
    mapsFeature: "4 Ranking Tier Lanes & Gold Map Pins",
    built: true,
  },
  {
    id: "paperboy",
    number: 2,
    title: "PAPERBOY",
    shortTag: "PAP",
    year: 1984,
    academyModule: 2,
    moduleTitle: "Citations & NAP",
    tagline: "BMX down real local streets tossing clean NAP citations into verified mailboxes.",
    mapsFeature: "Live Google Maps Street & Storefront Route",
    built: true,
  },
  {
    id: "qbert",
    number: 3,
    title: "Q*BERT",
    shortTag: "QBT",
    year: 1982,
    academyModule: 3,
    moduleTitle: "Geo-Grid Dominance",
    tagline: "Flip a 7x7 isometric Geo-Grid from red (#20+) to green (#1 Map Pack).",
    mapsFeature: "Neighborhood Geo-Grid Map Overlay",
    built: false,
  },
  {
    id: "defender",
    number: 4,
    title: "DEFENDER",
    shortTag: "DEF",
    year: 1981,
    academyModule: 4,
    moduleTitle: "Spam Fighting",
    tagline: "Blast keyword-stuffing UFOs & Spam Bosses with 5-Star Spread & EMP Filter.",
    mapsFeature: "Places API Local Skyline Generator",
    built: true,
  },
  {
    id: "donkeykong",
    number: 5,
    title: "DONKEY KONG",
    shortTag: "DKG",
    year: 1981,
    academyModule: 5,
    moduleTitle: "Multi-Location Mastery",
    tagline: "Climb the franchise tower, stomp Duplicate bugs & outrun Suspension lava.",
    mapsFeature: "Multi-Location Franchise Clusters",
    built: true,
  },
  {
    id: "frogger",
    number: 6,
    title: "FROGGER",
    shortTag: "FRG",
    year: 1981,
    academyModule: 6,
    moduleTitle: "Customer Journey & Directions",
    tagline: "Sprint the Maps boulevard leaping Competitor Ads & 404 Crates for Gold Pins.",
    mapsFeature: "Real Route Legs & Street Traffic",
    built: true,
  },
  {
    id: "pacman",
    number: 7,
    title: "PAC-MAN",
    shortTag: "PAC",
    year: 1980,
    academyModule: 7,
    moduleTitle: "Local Radius Sweep",
    tagline: "Gobble local keywords & 5-Star Power Pellets in a city street grid maze.",
    mapsFeature: "Google Maps Street Grid Maze",
    built: true,
  },
  {
    id: "digdug",
    number: 8,
    title: "DIG DUG",
    shortTag: "DIG",
    year: 1982,
    academyModule: 8,
    moduleTitle: "Deep Technical & Schema Audit",
    tagline: "Smash armored Duplicate GMB & Bad Schema layers with 5-Star Audit Balls.",
    mapsFeature: "Subterranean Business District Layer",
    built: true,
  },
  {
    id: "centipede",
    number: 9,
    title: "CENTIPEDE",
    shortTag: "CEN",
    year: 1980,
    academyModule: 9,
    moduleTitle: "Review Bomb Defence",
    tagline: "Phase-dash past Fake 1-Star Review bombs & grab Verified 5-Star Shields.",
    mapsFeature: "Category Review Shield Signals",
    built: true,
  },
  {
    id: "burgertime",
    number: 10,
    title: "BURGERTIME",
    shortTag: "BRG",
    year: 1982,
    academyModule: 10,
    moduleTitle: "Profile Completeness Stack",
    tagline: "Stack Categories, Hours, Photos, Q&A & Services while dodging Unverified Edits.",
    mapsFeature: "Places Category Completeness Builder",
    built: false,
  },
  {
    id: "joust",
    number: 11,
    title: "JOUST",
    shortTag: "JST",
    year: 1982,
    academyModule: 11,
    moduleTitle: "Map Pack Bidding & Authority",
    tagline: "Flap above rival agencies in a vertical map-pin arena to drop rival pins.",
    mapsFeature: "Rival Agency Map-Pin Arena",
    built: false,
  },
  {
    id: "robotron",
    number: 12,
    title: "ROBOTRON: 2084",
    shortTag: "ROB",
    year: 1982,
    academyModule: 12,
    moduleTitle: "Automated AI Protection",
    tagline: "Twin-stick chaos defending your brand network from Algo Updates & Scrapers.",
    mapsFeature: "Multi-Location Brand Node Network",
    built: false,
  },
];

export function getGameMeta(id: GameId): ArcadeGameMeta {
  return ARCADE_CATALOG.find((g) => g.id === id) || ARCADE_CATALOG[0];
}

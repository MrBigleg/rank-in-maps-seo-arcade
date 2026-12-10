import type { SpriteGrid } from "../../shared/sprites";

// Agent Gabriel riding his Navy/Teal/Gold BMX Bike (14x16 @ scale 2 => 28x32)
export const BMX_RIDE_1: SpriteGrid = [
  ".....KKKK.....",
  "....KCCCCK....",
  "....KSSSSK....",
  "...KNNYYNNK...",
  "..KNNWCCWNK...",
  "..KNNNNNNNK...",
  "...KYYKKK.....",
  "..KggK.KCCK...",
  ".KggK..KCCK...",
  ".KggK.KCCK....",
  "..KK..KCK.....",
  ".....KggK.....",
  "....KggK......",
  "....KggK......",
  ".....KK.......",
  "..............",
];

export const BMX_RIDE_2: SpriteGrid = [
  "..............",
  ".....KKKK.....",
  "....KCCCCK....",
  "....KSSSSK....",
  "...KNNYYNNK...",
  "..KNNWCCWNK...",
  "..KNNNNNNNK...",
  "...KYYKKK.....",
  "..KgKK.KCCK...",
  ".KgKK..KCCK...",
  ".KgKK.KCCK....",
  "..KK..KCK.....",
  ".....KgKK.....",
  "....KgKK......",
  "....KgKK......",
  ".....KK.......",
];

export const BMX_THROW: SpriteGrid = [
  ".....KKKK.....",
  "....KCCCCK....",
  "....KSSSSK....",
  ".KKKNNYYNNK...",
  "KSSNNWCCWNK...",
  "..KNNNNNNNK...",
  "...KYYKKK.....",
  "..KggK.KCCK...",
  ".KggK..KCCK...",
  ".KggK.KCCK....",
  "..KK..KCK.....",
  ".....KggK.....",
  "....KggK......",
  "....KggK......",
  ".....KK.......",
  "..............",
];

export const BMX_CRASHED: SpriteGrid = [
  "..Y........Y..",
  "....KCCCCK....",
  "...KSSWWSSK...",
  "..KNNWCCWNNK..",
  ".KggKNNNNKggK.",
  "KggK..YY..KggK",
  ".KK..KCCK..KK.",
  "....KCCCCK....",
  "..............",
];

// Clean NAP Citation Roll (glowing golden-teal scroll) (7x7 @ scale 2)
export const CITATION_ROLL_1: SpriteGrid = [
  "..yWWy.",
  ".KWWWWK",
  "KWYCCWK",
  "KWYCCWK",
  ".KYYYYK",
  "..KKKK.",
  ".......",
];

export const CITATION_ROLL_2: SpriteGrid = [
  ".y.WW.y",
  ".KYYYYK",
  "KWCYYWK",
  "KWWCCWK",
  ".KWWWWK",
  "..KKKK.",
  ".......",
];

// Verified Teal/Gold Mailbox (closed vs flag-up delivered!) (9x12 @ scale 2)
export const MAILBOX_VERIFIED_OPEN: SpriteGrid = [
  "..KKKKK..",
  ".KCCCCCK.",
  "KCWWWWCK.",
  "KCCYYCCK.",
  "KCCCCCCK.",
  ".KKKKKK..",
  "...KDK...",
  "...KDK...",
  "...KDK...",
  "...KDK...",
  "..KDDDK..",
  "..KKKKK..",
];

export const MAILBOX_VERIFIED_DELIVERED: SpriteGrid = [
  "......KYK",
  "..KKKKKYK",
  ".KYYYYYK.",
  "KYyWWyYK.",
  "KYYYYYYK.",
  ".KKKKKK..",
  "...KDK...",
  "...KDK...",
  "...KDK...",
  "...KDK...",
  "..KDDDK..",
  "..KKKKK..",
];

export const MAILBOX_UNVERIFIED: SpriteGrid = [
  "..KKKKK..",
  ".KRRRRRK.",
  "KRBBBBBR.",
  "KRRRRRRK.",
  ".KKKKKK..",
  "...KBK...",
  "...KBK...",
  "...KBK...",
  "...KBK...",
  "..KBBBK..",
  "..KKKKK..",
  ".........",
];

// "Permanently Closed" Roadblock Barricade (15x10 @ scale 2 => 30x20)
export const ROADBLOCK_SPRITE: SpriteGrid = [
  "..KRRK...KRRK..",
  ".KYYYYKKKYYYYK.",
  "KRRYYRRYYRRYYRK",
  "KYYRRYYRRYYRRYK",
  "KRRRRRRRRRRRRRK",
  ".KKKKKKKKKKKKK.",
  "..KBBK...KBBK..",
  "..KBBK...KBBK..",
  ".KBBBBK.KBBBBK.",
  ".KKKKKK.KKKKKK.",
];

// Rogue Update Van ("ALGO VAN") (14x18 @ scale 2 => 28x36)
export const ROGUE_VAN_SPRITE: SpriteGrid = [
  "...KKKKKKKK...",
  "..KMMMMMMMMK..",
  ".KMmRRYYRRmMK.",
  ".KMMMMMMMMMMK.",
  ".KMKeeeeeeKMK.",
  ".KMKeeeeeeKMK.",
  ".KMMMMMMMMMMK.",
  ".KMmWWWWWWmMK.",
  ".KMMMMMMMMMMK.",
  "KKMMMMMMMMMMKK",
  "KKMYYMMMMYYMKK",
  ".KMMMMMMMMMMK.",
  ".KMMRRRRRRMMK.",
  ".KMMMMMMMMMMK.",
  "KKMMMMMMMMMMKK",
  "KKMMMMMMMMMMKK",
  "..KKKKKKKKKK..",
  "..............",
];

// 404 Pothole / Broken Link Grate (12x8 @ scale 2)
export const POTHOLE_SPRITE: SpriteGrid = [
  "..KKKKKKKK..",
  ".KBBKBBKBBK.",
  "KBBKRRKRRKBK",
  "KBKRRRRRRKBK",
  "KBBKBBKBBKBK",
  ".KKKKKKKKKK.",
  "............",
  "............",
];

// Local Spam Dog darting across sidewalk (10x8 @ scale 2)
export const SPAM_DOG_1: SpriteGrid = [
  "......KKK.",
  ".....KRRRK",
  ".K..KRRRRK",
  "KRRKRRRRK.",
  ".KRRRRRRK.",
  ".KRRK.KRRK",
  ".KKK...KKK",
  "..........",
];

export const SPAM_DOG_2: SpriteGrid = [
  "......KKK.",
  ".....KRRRK",
  "..K.KRRRRK",
  ".KRRRRRRK.",
  ".KRRRRRRK.",
  "..KRRKRRK.",
  "..KKK.KKK.",
  "..........",
];

// Citation Refill Bundle (+6 NAPs) (10x9 @ scale 2)
export const CITATION_BUNDLE: SpriteGrid = [
  "..yKKKKy..",
  ".KWWWWWWK.",
  "KWYYCCYYWK",
  "KWWWWWWWWK",
  "KWYYCCYYWK",
  "KGGGGGGGGK",
  ".KKKKKKKK.",
  "..y....y..",
  "..........",
];

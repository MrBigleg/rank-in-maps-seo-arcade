import type { SpriteGrid } from "../../shared/sprites";
import type { CustomerKind } from "./types";

export const GABRIEL_IDLE: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  ".KNNNWCCWYNK..",
  ".KSNNWCCWNNK..",
  ".KSNNWCCWNNK..",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
];

export const GABRIEL_POUR: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "..KNNNWWNNK...",
  ".KKNNWCCWNNK..",
  "KSSNNWCCWYNK..",
  "KK.NNWCCWNNK..",
  "...NNWCCWNNK..",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
];

export const GABRIEL_RUN_1: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  ".KSNNWCCWYNK..",
  ".KKNNWCCWNSK..",
  "...NNWCCWNKK..",
  "..KNNNNNNNK...",
  ".KNNK...KNNK..",
  "KNNK.....KNNK.",
  "KKK.......KKK.",
  "..............",
  "..............",
];

export const GABRIEL_RUN_2: SpriteGrid = [
  "..............",
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  "..KNNWCCWYNK..",
  "..KNNWCCWNNK..",
  "...KNNNNNK....",
  "...KNN.NNK....",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
  "..............",
];

export const GABRIEL_SHOCKED: SpriteGrid = [
  "..Y.KKKKKK.Y..",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSWKSKWSSK..",
  "..KSSSKKSSSK..",
  "...KSSKKSSK...",
  ".K.KNNWWNNK.K.",
  "KSKNNWCCWNNKSK",
  ".KKNNWCCWYNKK.",
  "...NNWCCWNN...",
  "...NNWCCWNN...",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
  "..............",
];

export const REVIEW_MUG_1: SpriteGrid = [
  "..yWWWWy..",
  ".KWWWWWWK.",
  ".KYYYYYYK.",
  ".KYyYYyYKK",
  ".KYYyYYYKK",
  ".KYyYYyYKK",
  ".KGGGGGGKK",
  ".KGGYYGGK.",
  ".KDDDDDDK.",
  "..KKKKKK..",
];

export const REVIEW_MUG_2: SpriteGrid = [
  ".y.WWWW.y.",
  ".KWWWWWWK.",
  ".KYYyYYYK.",
  ".KYYYYYYKK",
  ".KYyWWyYKK",
  ".KYYYYYYKK",
  ".KGGGGGGKK",
  ".KGGyYGGK.",
  ".KDDDDDDK.",
  "..KKKKKK..",
];

const SHOPPER_WALK_1: SpriteGrid = [
  "...KKKKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKYGK",
  "..KnnKKnnKYYK",
  ".KnnK..KnnKK.",
  ".KnnK..KnnK..",
  ".KKK....KKK..",
  ".............",
];

const SHOPPER_WALK_2: SpriteGrid = [
  ".............",
  "...KKKKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKYGK",
  "...KnnKnnKYYK",
  "...KnnKnnKK..",
  "..KKK..KKK...",
  ".............",
];

const SHOPPER_HAPPY: SpriteGrid = [
  "...Y.KKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKGGK",
  ".KnnK..KnnKK.",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

const DINER_WALK_1: SpriteGrid = [
  "..KWWWWWWK...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  ".KKOWWWOKKK..",
  "..KOWWWOK....",
  "..KnnKKnnK...",
  ".KnnK..KnnK..",
  ".KnnK..KnnK..",
  ".KKK....KKK..",
  ".............",
];

const DINER_WALK_2: SpriteGrid = [
  ".............",
  "..KWWWWWWK...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  ".KKOWWWOKKK..",
  "..KOWWWOK....",
  "...KnnKnnK...",
  "...KnnKnnK...",
  "..KKK..KKK...",
  ".............",
];

const DINER_HAPPY: SpriteGrid = [
  "..YWWWWWWY...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  "..KOWWWOK....",
  "..KOWWWOK....",
  ".KnnK..KnnK..",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

const CLIENT_WALK_1: SpriteGrid = [
  "...KKKKKK....",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  ".KKEWrrWEKD..",
  "..KEEEEEEKDDK",
  "..KnnKKnnKDYK",
  ".KnnK..KnnKDK",
  ".KnnK..KnnKK.",
  ".KKK....KKK..",
  ".............",
];

const CLIENT_WALK_2: SpriteGrid = [
  ".............",
  "...KKKKKK....",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  ".KKEWrrWEKD..",
  "..KEEEEEEKDDK",
  "...KnnKnnKDYK",
  "...KnnKnnKDK.",
  "..KKK..KKK...",
  ".............",
];

const CLIENT_HAPPY: SpriteGrid = [
  "..Y.KKKK.Y...",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  "..KEWrrWEK...",
  "..KEEEEEEK...",
  ".KnnK..KnnK..",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

export function getCustomerSprite(
  kind: CustomerKind,
  frame: number,
  happy: boolean
): SpriteGrid {
  if (kind === "shopper") {
    if (happy) return SHOPPER_HAPPY;
    return frame % 2 === 0 ? SHOPPER_WALK_1 : SHOPPER_WALK_2;
  }
  if (kind === "diner") {
    if (happy) return DINER_HAPPY;
    return frame % 2 === 0 ? DINER_WALK_1 : DINER_WALK_2;
  }
  if (happy) return CLIENT_HAPPY;
  return frame % 2 === 0 ? CLIENT_WALK_1 : CLIENT_WALK_2;
}

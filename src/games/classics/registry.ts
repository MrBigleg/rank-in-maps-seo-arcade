import type { ClassicCartDefinition, ClassicGameId } from "./types";
import { DEFENDER_CART } from "./carts/defenderCart";
import { DONKEY_KONG_CART } from "./carts/donkeyKongCart";
import { FROGGER_CART } from "./carts/froggerCart";
import { PACMAN_CART } from "./carts/pacmanCart";
import { DIG_DUG_CART } from "./carts/digdugCart";
import { CENTIPEDE_CART } from "./carts/centipedeCart";

export const CLASSIC_CARTS: Record<ClassicGameId, ClassicCartDefinition> = {
  defender: DEFENDER_CART,
  donkeykong: DONKEY_KONG_CART,
  frogger: FROGGER_CART,
  pacman: PACMAN_CART,
  digdug: DIG_DUG_CART,
  centipede: CENTIPEDE_CART,
};

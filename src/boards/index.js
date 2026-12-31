/**
 * 収録機種の一覧（画面に並ぶ順）
 */

import { gen1LensATypeBoard, gen1RollATypeBoard } from "./gen1-atype.js";
import { gen1CTypeBoard } from "./gen1-ctype.js";
import { gen1RollsignBoard } from "./gen1-rollsign.js";
import { gen1MeishinBoard } from "./gen1-meishin.js";
import { gen2IncandescentBoard } from "./gen2-incandescent.js";
import { gen3TibHorizontalBoard } from "./gen3-tib-horizontal.js";
import { gen3Nhl5Board } from "./gen3-nhl5.js";
import { gen3SibVerticalBoard } from "./gen3-sib-vertical.js";
import { gen3GraphicBoard } from "./gen3-graphic.js";
import { gen3Bl13Board } from "./gen3-bl13.js";

export const BOARD_LIST = [
  gen1RollsignBoard,
  gen1CTypeBoard,
  gen1RollATypeBoard,
  gen1LensATypeBoard,
  gen1MeishinBoard,
  gen2IncandescentBoard,
  gen3TibHorizontalBoard,
  gen3Nhl5Board,
  gen3SibVerticalBoard,
  gen3GraphicBoard,
  gen3Bl13Board,
];

export const BOARDS_BY_ID = Object.fromEntries(BOARD_LIST.map((b) => [b.id, b]));

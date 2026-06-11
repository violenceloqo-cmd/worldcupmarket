import type { MarketCategory } from "@prisma/client";

export const CATEGORY_LABELS: Record<MarketCategory, string> = {
  MATCH_WINNER: "Match Winner",
  TOURNAMENT_WINNER: "Tournament Winner",
  GOALS: "Goals",
  ASSISTS: "Assists",
  PLAYER_PERFORMANCE: "Player Performance",
  TEAM_PERFORMANCE: "Team Performance",
  TRANSFERS: "Transfers",
  INJURIES: "Injuries",
  RECORDS: "Records",
  SPECIAL: "Special Markets",
};

export const CATEGORIES = Object.entries(CATEGORY_LABELS).map(
  ([value, label]) => ({ value: value as MarketCategory, label })
);

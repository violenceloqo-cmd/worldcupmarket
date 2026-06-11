import { z } from "zod";

export const tradeSchema = z.object({
  marketId: z.string().min(1),
  side: z.enum(["YES", "NO"]),
  action: z.enum(["BUY", "SELL"]),
  amount: z.number().positive(),
  currency: z.enum(["SOL", "USDC"]),
});

export const quoteSchema = tradeSchema.omit({ currency: true }).extend({
  currency: z.enum(["SOL", "USDC"]).optional(),
});

export const proposalSchema = z.object({
  question: z.string().min(10).max(200),
  description: z.string().min(20).max(5000),
  category: z.enum([
    "MATCH_WINNER",
    "TOURNAMENT_WINNER",
    "GOALS",
    "ASSISTS",
    "PLAYER_PERFORMANCE",
    "TEAM_PERFORMANCE",
    "TRANSFERS",
    "INJURIES",
    "RECORDS",
    "SPECIAL",
  ]),
  resolutionCriteria: z.string().min(20).max(5000),
  resolutionSource: z.string().url(),
  closesAt: z.coerce.date().refine((d) => d > new Date(), "Closing date must be in the future"),
  initialLiquidity: z.number().min(100),
  currency: z.enum(["SOL", "USDC"]).default("USDC"),
});

export const withdrawalSchema = z.object({
  currency: z.enum(["SOL", "USDC"]),
  amount: z.number().positive(),
  destinationWallet: z.string().min(32).max(44),
});

export const resolveSchema = z.object({
  outcome: z.enum(["YES", "NO", "INVALID"]),
});

export const commentSchema = z.object({
  body: z.string().min(1).max(2000),
  parentId: z.string().optional(),
});

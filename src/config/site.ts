export const siteConfig = {
  name: "WorldCup Markets",
  description:
    "Football prediction markets. Trade probabilities, not bets — starting with the 2026 FIFA World Cup.",
  url: process.env.AUTH_URL ?? "http://localhost:3000",
  tagline: "Trade probabilities, not bets.",
  links: {
    x: "https://x.com/WCPMSOL",
  },
};

export const PLATFORM_FEE_BPS = 200;
export const MIN_TRADE_SOL = 0.01;
export const MIN_TRADE_USDC = 1;

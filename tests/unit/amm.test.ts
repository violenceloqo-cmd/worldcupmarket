import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import { yesPrice, noPrice, quoteBuy, quoteSell } from "@/lib/amm/cpmm";

const pool = { yesPool: 1000, noPool: 1000, feeBps: 200 };

describe("CPMM pricing", () => {
  it("balanced pool prices at 50/50", () => {
    expect(yesPrice(1000, 1000).toNumber()).toBeCloseTo(0.5);
    expect(noPrice(1000, 1000).toNumber()).toBeCloseTo(0.5);
  });

  it("yes + no prices sum to 1", () => {
    const y = yesPrice(300, 1700);
    const n = noPrice(300, 1700);
    expect(y.add(n).toNumber()).toBeCloseTo(1);
  });

  it("scarce YES pool means expensive YES", () => {
    expect(yesPrice(200, 1800).toNumber()).toBeCloseTo(0.9);
  });
});

describe("quoteBuy", () => {
  it("buying YES moves YES price up", () => {
    const q = quoteBuy(pool, "YES", 100);
    const newPrice = yesPrice(q.newYesPool, q.newNoPool);
    expect(newPrice.toNumber()).toBeGreaterThan(0.5);
    expect(parseFloat(q.shares)).toBeGreaterThan(0);
  });

  it("preserves the invariant k", () => {
    const q = quoteBuy(pool, "YES", 250);
    const k = new Decimal(q.newYesPool).mul(q.newNoPool);
    expect(k.toNumber()).toBeCloseTo(1_000_000, 0);
  });

  it("charges the configured fee", () => {
    const q = quoteBuy(pool, "NO", 100);
    expect(parseFloat(q.fee)).toBeCloseTo(2);
  });

  it("avg price exceeds spot price (slippage)", () => {
    const q = quoteBuy(pool, "YES", 500);
    expect(parseFloat(q.avgPrice)).toBeGreaterThan(0.5);
    expect(parseFloat(q.priceImpact)).toBeGreaterThan(0);
  });

  it("shares received exceed amount spent at sub-1 prices", () => {
    const q = quoteBuy(pool, "YES", 10);
    expect(parseFloat(q.shares)).toBeGreaterThan(10);
    expect(parseFloat(q.shares)).toBeLessThan(20);
  });

  it("rejects non-positive amounts", () => {
    expect(() => quoteBuy(pool, "YES", 0)).toThrow();
    expect(() => quoteBuy(pool, "YES", -5)).toThrow();
  });
});

describe("quoteSell", () => {
  it("round trip buy then sell loses only fees and slippage", () => {
    const buy = quoteBuy(pool, "YES", 100);
    const after = {
      yesPool: buy.newYesPool,
      noPool: buy.newNoPool,
      feeBps: 200,
    };
    const sell = quoteSell(after, "YES", buy.shares);
    const recovered = parseFloat(sell.total);
    expect(recovered).toBeLessThan(100);
    expect(recovered).toBeGreaterThan(90);
  });

  it("preserves invariant after sell", () => {
    const buy = quoteBuy(pool, "NO", 200);
    const after = { yesPool: buy.newYesPool, noPool: buy.newNoPool, feeBps: 200 };
    const kBefore = new Decimal(after.yesPool).mul(after.noPool);
    const sell = quoteSell(after, "NO", 50);
    const kAfter = new Decimal(sell.newYesPool).mul(sell.newNoPool);
    expect(kAfter.toNumber()).toBeCloseTo(kBefore.toNumber(), 0);
  });

  it("rejects non-positive shares", () => {
    expect(() => quoteSell(pool, "YES", 0)).toThrow();
  });
});

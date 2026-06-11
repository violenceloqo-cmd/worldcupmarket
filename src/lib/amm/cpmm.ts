import Decimal from "decimal.js";

Decimal.set({ precision: 30 });

export interface PoolState {
  yesPool: Decimal.Value;
  noPool: Decimal.Value;
  feeBps: number;
}

export interface Quote {
  side: "YES" | "NO";
  action: "BUY" | "SELL";
  /** Amount of currency spent (BUY) or shares sold (SELL) */
  input: string;
  shares: string;
  avgPrice: string;
  fee: string;
  /** Currency received for SELL, total cost incl. fee for BUY */
  total: string;
  newYesPool: string;
  newNoPool: string;
  priceImpact: string;
}

/** price of YES = noPool / (yesPool + noPool) */
export function yesPrice(yesPool: Decimal.Value, noPool: Decimal.Value): Decimal {
  const yes = new Decimal(yesPool);
  const no = new Decimal(noPool);
  return no.div(yes.add(no));
}

export function noPrice(yesPool: Decimal.Value, noPool: Decimal.Value): Decimal {
  return new Decimal(1).sub(yesPrice(yesPool, noPool));
}

/**
 * Quote buying outcome shares with `amount` of currency.
 *
 * CPMM mechanics for binary outcome markets: the buyer's payment is added to
 * both virtual pools (it mints 1 YES + 1 NO per unit), then the buyer receives
 * shares of the chosen side such that yesPool * noPool = k is restored.
 * shares_out = side_pool_after_mint - k / other_pool_after_mint
 */
export function quoteBuy(pool: PoolState, side: "YES" | "NO", amount: Decimal.Value): Quote {
  const amt = new Decimal(amount);
  if (amt.lte(0)) throw new Error("Amount must be positive");

  const yes = new Decimal(pool.yesPool);
  const no = new Decimal(pool.noPool);
  const k = yes.mul(no);

  const fee = amt.mul(pool.feeBps).div(10_000);
  const net = amt.sub(fee);

  const yesAfterMint = yes.add(net);
  const noAfterMint = no.add(net);

  let shares: Decimal;
  let newYes: Decimal;
  let newNo: Decimal;

  if (side === "YES") {
    newNo = noAfterMint;
    newYes = k.div(newNo);
    shares = yesAfterMint.sub(newYes);
  } else {
    newYes = yesAfterMint;
    newNo = k.div(newYes);
    shares = noAfterMint.sub(newNo);
  }

  const avgPrice = net.div(shares);
  const spotBefore = side === "YES" ? yesPrice(yes, no) : noPrice(yes, no);
  const priceImpact = avgPrice.sub(spotBefore).div(spotBefore);

  return {
    side,
    action: "BUY",
    input: amt.toFixed(6),
    shares: shares.toFixed(6),
    avgPrice: avgPrice.toFixed(6),
    fee: fee.toFixed(6),
    total: amt.toFixed(6),
    newYesPool: newYes.toFixed(6),
    newNoPool: newNo.toFixed(6),
    priceImpact: priceImpact.toFixed(6),
  };
}

/**
 * Quote selling `shares` of an outcome back to the pool.
 * Inverse of buy: find the currency payout c such that after returning shares
 * and burning c complete sets, the invariant is restored.
 *
 * For selling YES: (yes + s - c)(no - c) = k  → solve quadratic for c.
 */
export function quoteSell(pool: PoolState, side: "YES" | "NO", sharesIn: Decimal.Value): Quote {
  const s = new Decimal(sharesIn);
  if (s.lte(0)) throw new Error("Shares must be positive");

  const yes = new Decimal(pool.yesPool);
  const no = new Decimal(pool.noPool);
  const k = yes.mul(no);

  // Solve (a + s - c)(b - c) = k where a = side pool, b = other pool
  const a = side === "YES" ? yes : no;
  const b = side === "YES" ? no : yes;

  // c^2 - (a + s + b)c + (a + s)b - k = 0
  const sum = a.add(s).add(b);
  const prod = a.add(s).mul(b).sub(k);
  const disc = sum.mul(sum).sub(prod.mul(4));
  const c = sum.sub(disc.sqrt()).div(2);

  if (c.lte(0) || c.gte(b)) throw new Error("Insufficient pool liquidity for sale");

  const fee = c.mul(pool.feeBps).div(10_000);
  const payout = c.sub(fee);

  const newSidePool = a.add(s).sub(c);
  const newOtherPool = b.sub(c);
  const newYes = side === "YES" ? newSidePool : newOtherPool;
  const newNo = side === "YES" ? newOtherPool : newSidePool;

  const avgPrice = c.div(s);

  return {
    side,
    action: "SELL",
    input: s.toFixed(6),
    shares: s.toFixed(6),
    avgPrice: avgPrice.toFixed(6),
    fee: fee.toFixed(6),
    total: payout.toFixed(6),
    newYesPool: newYes.toFixed(6),
    newNoPool: newNo.toFixed(6),
    priceImpact: "0",
  };
}

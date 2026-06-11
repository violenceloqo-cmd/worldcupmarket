import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";

let connection: Connection | null = null;

export function getConnection(): Connection {
  if (!connection) {
    connection = new Connection(
      process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
      "confirmed"
    );
  }
  return connection;
}

export function getEscrowKeypair(): Keypair {
  const key = process.env.ESCROW_WALLET_PRIVATE_KEY;
  if (!key) throw new Error("ESCROW_WALLET_PRIVATE_KEY not configured");
  return Keypair.fromSecretKey(bs58.decode(key));
}

export function getEscrowAddress(): PublicKey {
  const addr = process.env.ESCROW_WALLET_ADDRESS;
  if (addr) return new PublicKey(addr);
  return getEscrowKeypair().publicKey;
}

export const USDC_MINT = new PublicKey(
  process.env.USDC_MINT ?? "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
);

import nacl from "tweetnacl";
import bs58 from "bs58";

/** Verify an ed25519 signature produced by a Solana wallet over a plain text message. */
export function verifyWalletSignature(
  publicKey: string,
  message: string,
  signature: string
): boolean {
  try {
    return nacl.sign.detached.verify(
      new TextEncoder().encode(message),
      bs58.decode(signature),
      bs58.decode(publicKey)
    );
  } catch {
    return false;
  }
}

export function buildSignInMessage(nonce: string): string {
  return `Sign in to WorldCup Markets\n\nThis signature proves wallet ownership. It does not authorize any transaction.\n\nNonce: ${nonce}`;
}

import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const PASSWORD_KEY_LENGTH = 64;

export function hashOpaqueToken(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function createOpaqueToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const derived = scryptSync(password, salt, PASSWORD_KEY_LENGTH).toString("base64url");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, digest] = storedHash.split(":");

  if (algorithm !== "scrypt" || !salt || !digest) {
    return false;
  }

  const expected = Buffer.from(digest, "base64url");
  const actual = scryptSync(password, salt, expected.length);

  if (actual.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(actual, expected);
}

export function generateWireGuardKeyPair() {
  const { privateKey, publicKey } = generateKeyPairSync("x25519");
  const privateJwk = privateKey.export({ format: "jwk" }) as { d?: string };
  const publicJwk = publicKey.export({ format: "jwk" }) as { x?: string };

  if (!privateJwk.d || !publicJwk.x) {
    throw new Error("Unable to export X25519 key material.");
  }

  return {
    privateKey: Buffer.from(privateJwk.d, "base64url").toString("base64"),
    publicKey: Buffer.from(publicJwk.x, "base64url").toString("base64"),
  };
}

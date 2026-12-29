import jwt from "jsonwebtoken";

export type SessionPayload = {
  username: string;
  role: "admin" | "user";
  name: string;
  email: string;
  photoURL?: string;
};

const SECRET = () => {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET belum diset di .env.local");
  return s;
};

export function signSession(payload: SessionPayload) {
  return jwt.sign(payload, SECRET(), { expiresIn: "7d" });
}

export function verifySession(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, SECRET()) as SessionPayload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = "session_v2";

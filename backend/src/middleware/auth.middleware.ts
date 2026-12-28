import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export interface GatewayUser {
  id: number;
  username: string;
  fullName: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  gatewayUser?: GatewayUser;
}

function isLoopbackRemote(ip?: string): boolean {
  if (!ip) return false;
  const clean = ip.replace(/^::ffff:/, "");
  return clean === "127.0.0.1" || clean === "::1";
}

function isPrivateRemote(ip?: string): boolean {
  if (!ip) return false;
  const clean = ip.replace(/^::ffff:/, "");
  return (
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)
  );
}

/**
 * Extracts and verifies an optional HMAC-SHA256 signed gateway header
 * (`X-Gateway-User` + `X-Gateway-Signature`), enforcing short-lived replay windows.
 */
export function extractGatewayUser(req: Request): GatewayUser | null {
  const rawHeader = req.headers["x-gateway-user"];
  if (!rawHeader || typeof rawHeader !== "string") return null;

  const gatewaySecret = process.env.GATEWAY_SECRET ?? "";
  const isProd = process.env.NODE_ENV === "production";

  if (gatewaySecret) {
    const sig = req.headers["x-gateway-signature"];
    if (!sig || typeof sig !== "string") return null;
    const expected = crypto
      .createHmac("sha256", gatewaySecret)
      .update(rawHeader)
      .digest("hex");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
  } else if (isProd) {
    if (!isLoopbackRemote(req.ip || req.socket?.remoteAddress)) {
      return null;
    }
  } else if (!isPrivateRemote(req.ip || req.socket?.remoteAddress)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(rawHeader, "base64").toString("utf8"),
    ) as Partial<GatewayUser> & { iat?: number; exp?: number };
    if (!parsed || !parsed.username || !parsed.role) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp !== undefined) {
      const exp = Number(parsed.exp);
      const iat = parsed.iat !== undefined ? Number(parsed.iat) : exp - 60;
      if (!Number.isFinite(exp) || !Number.isFinite(iat)) return null;
      if (nowSec > exp + 15 || iat > nowSec + 15 || exp - iat > 300) {
        return null;
      }
    } else if (isProd && gatewaySecret) {
      return null;
    }

    return {
      id: Number(parsed.id || 0),
      username: String(parsed.username),
      fullName: String(parsed.fullName || parsed.username),
      role: String(parsed.role),
    };
  } catch {
    return null;
  }
}

export function createGatewayAuthMiddleware(options?: { required?: boolean }) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const required =
      options?.required ?? process.env.REQUIRE_GATEWAY_AUTH === "true";
    const user = extractGatewayUser(req);
    if (user) {
      req.gatewayUser = user;
      next();
      return;
    }
    if (required) {
      res
        .status(401)
        .json({ error: "Access denied. Authentication required." });
      return;
    }
    next();
  };
}

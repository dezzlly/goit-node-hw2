// middleware/authenticate.ts
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

export interface AuthTokenPayload {
  sub: number;
  type: "access" | "refresh";
  jti: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token not provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET!,
    ) as unknown as AuthTokenPayload;

    if (payload.type !== "access") {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

export default authenticate;

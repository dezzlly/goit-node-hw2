import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import createHttpError from "http-errors";
import type { Request, Response } from "express";

import prisma from "../../prisma/client.ts";
import type { AuthTokenPayload } from "../middleware/authenticate.ts";
import type {
  RegisterBody,
  LoginBody,
  RefreshBody,
} from "../validators/auth.validator.ts";

const SALT_ROUNDS = 10;
const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";
const REFRESH_TOKEN_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

// ─── helpers ─────────────────────────────────────────────────────────────────

function generateTokenPair(userId: number) {
  const secret = process.env.JWT_SECRET!;

  const accessToken = jwt.sign(
    { sub: userId, type: "access", jti: crypto.randomUUID() },
    secret,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN },
  );

  const refreshToken = jwt.sign(
    { sub: userId, type: "refresh", jti: crypto.randomUUID() },
    secret,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN },
  );

  return { accessToken, refreshToken };
}

function toPublicUser(user: {
  id: number;
  username: string;
  email: string;
  name: string;
}) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
  };
}

// ─── controllers ─────────────────────────────────────────────────────────────

export async function register(
  req: Request<{}, {}, RegisterBody>,
  res: Response,
) {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });

  if (existingUser) {
    throw createHttpError(409, "Username or email already taken");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: { username, email, password: passwordHash, name },
  });

  const { accessToken, refreshToken } = generateTokenPair(user.id);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS),
    },
  });

  res.status(201).json({
    user: toPublicUser(user),
    accessToken,
    refreshToken,
  });
}

export async function login(
  req: Request<{}, {}, LoginBody>,
  res: Response,
) {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({ where: { username } });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw createHttpError(401, "Invalid credentials");
  }

  const { accessToken, refreshToken } = generateTokenPair(user.id);

  // token rotation: replace old refresh token with a new one
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS),
    },
  });

  res.status(200).json({
    user: toPublicUser(user),
    accessToken,
    refreshToken,
  });
}

export async function refresh(
  req: Request<{}, {}, RefreshBody>,
  res: Response,
) {
  const { refreshToken } = req.body;

  let payload: AuthTokenPayload;

  try {
    payload = jwt.verify(
      refreshToken,
      process.env.JWT_SECRET!,
    ) as unknown as AuthTokenPayload;
  } catch {
    throw createHttpError(401, "Invalid or expired refresh token");
  }

  if (payload.type !== "refresh") {
    throw createHttpError(401, "Invalid or expired refresh token");
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken) {
    throw createHttpError(401, "Invalid or expired refresh token");
  }

  const tokens = generateTokenPair(payload.sub);

  // atomic swap: delete old token and create new one in one transaction
  await prisma.$transaction([
    prisma.refreshToken.delete({ where: { id: storedToken.id } }),
    prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        userId: payload.sub,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_MS),
      },
    }),
  ]);

  res.status(200).json(tokens);
}

export async function logout(req: Request, res: Response) {
  await prisma.refreshToken.deleteMany({ where: { userId: req.user!.sub } });
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  res.status(200).json({
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
  });
}

import createHttpError from "http-errors";
import type { Request, Response } from "express";

import prisma from "../../prisma/client.ts";
import type {
  CreateAnnouncementBody,
  UpdateAnnouncementBody,
  GetAnnouncementQueryBody,
} from "../validators/announcements.validator.ts";

// include user without password for all responses
const includeAuthor = {
  user: {
    omit: { password: true },
  },
} as const;

// ─── controllers ─────────────────────────────────────────────────────────────

export async function getAll(req: Request, res: Response) {
  const {
    page = 1,
    sort,
    search,
  } = res.locals.query as GetAnnouncementQueryBody;

  const PER_PAGE = 10;
  const skip = (page - 1) * PER_PAGE;

  const where = search
    ? { title: { contains: search, mode: "insensitive" as const } }
    : {};

  const orderBy =
    sort === "oldest"
      ? { createdAt: "asc" as const }
      : { createdAt: "desc" as const };

  const [total, data] = await Promise.all([
    prisma.announcement.count({ where }),
    prisma.announcement.findMany({
      where,
      orderBy,
      skip,
      take: PER_PAGE,
      include: includeAuthor,
    }),
  ]);

  res.status(200).json({
    data,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / PER_PAGE),
      perPage: PER_PAGE,
    },
  });
}

export async function getOne(req: Request, res: Response) {
  const id = Number(req.params.id);

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: includeAuthor,
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  res.status(200).json(announcement);
}

export async function create(
  req: Request<{}, {}, CreateAnnouncementBody>,
  res: Response,
) {
  const userId = req.user!.sub;

  const announcement = await prisma.announcement.create({
    data: { ...req.body, userId },
    include: includeAuthor,
  });

  res.status(201).json(announcement);
}

export async function update(
  req: Request<any, any, UpdateAnnouncementBody>,
  res: Response,
) {
  const id = Number(req.params.id);
  const userId = req.user!.sub;

  const announcement = await prisma.announcement.findUnique({ where: { id } });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== userId) {
    throw createHttpError(403, "Access denied");
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: req.body,
    include: includeAuthor,
  });

  res.status(200).json(updated);
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const userId = req.user!.sub;

  const announcement = await prisma.announcement.findUnique({ where: { id } });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== userId) {
    throw createHttpError(403, "Access denied");
  }

  await prisma.announcement.delete({ where: { id } });

  res.status(204).end();
}

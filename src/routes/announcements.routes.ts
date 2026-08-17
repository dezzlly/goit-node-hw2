import { Router } from "express";

import authenticate from "../middleware/authenticate.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.ts";

import {
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  GetAnnouncementQuerySchema,
  AnnouncementParamsSchema,
} from "../validators/announcements.validator.ts";

import {
  getAll,
  getOne,
  create,
  update,
  remove,
} from "../controllers/announcements.controller.ts";

const router = Router();

// public routes
router.get("/", validateQuery(GetAnnouncementQuerySchema), getAll);
router.get("/:id", validateParams(AnnouncementParamsSchema), getOne);

// protected routes
router.post(
  "/",
  authenticate,
  validateBody(CreateAnnouncementSchema),
  create,
);

router.patch(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  validateBody(UpdateAnnouncementSchema),
  update,
);

router.delete(
  "/:id",
  authenticate,
  validateParams(AnnouncementParamsSchema),
  remove,
);

export default router;

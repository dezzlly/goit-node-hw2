import { Router } from "express";

import authenticate from "../middleware/authenticate.ts";
import { validateBody } from "../middleware/validate.ts";

import {
  RegisterSchema,
  LoginSchema,
  RefreshSchema,
} from "../validators/auth.validator.ts";

import {
  register,
  login,
  refresh,
  logout,
  me,
} from "../controllers/auth.controller.ts";

const router = Router();

// public routes
router.post("/register", validateBody(RegisterSchema), register);
router.post("/login", validateBody(LoginSchema), login);
router.post("/refresh", validateBody(RefreshSchema), refresh);

// protected routes
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, me);

export default router;

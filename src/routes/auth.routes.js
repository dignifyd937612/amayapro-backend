import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  login,
  logout,
  getCurrentAdmin,
} from "../controllers/auth.controller.js";

import { validateBody } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireTrustedOrigin } from "../middleware/origin.middleware.js";

import { loginSchema } from "../validators/auth.validator.js";

const router = Router();

// Login protection: maximum 5 requests per 15 minutes per IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

// Admin login.
router.post(
  "/login",
  requireTrustedOrigin,
  loginLimiter,
  validateBody(loginSchema),
  login,
);

// Current authenticated administrator.
router.get(
  "/me",
  requireAuth,
  getCurrentAdmin,
);

// Admin logout.
router.post(
  "/logout",
  requireTrustedOrigin,
  logout,
);

export default router;
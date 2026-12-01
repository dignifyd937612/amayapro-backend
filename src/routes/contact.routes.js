import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { createContact } from "../controllers/contact.controller.js";
import { validateBody } from "../middleware/validate.js";
import { contactFormSchema } from "../validators/contact.validator.js";

const router = Router();

// Limit contact submissions to 5 requests per 15 minutes per IP.
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many submissions. Please try again later.",
  },
});

router.post(
  "/",
  contactLimiter,
  validateBody(contactFormSchema),
  createContact,
);

export default router;
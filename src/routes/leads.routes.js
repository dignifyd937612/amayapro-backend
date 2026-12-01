import { Router } from "express";

import {
  getLeadAnalytics,  
  createLead,
  getLeads,
  getLeadById,
  updateLeadStatus,
  updateLead,
  archiveLead,
} from "../controllers/leads.controller.js";

import {
  archiveLeadSchema,
  leadListQuerySchema,
  updateLeadSchema,
  updateLeadStatusSchema,
  createLeadSchema,
} from "../validators/lead.validator.js";

import {
  validateBody,
  validateQuery,
} from "../middleware/validate.js";

import { requireAuth } from "../middleware/auth.middleware.js";
import { requireTrustedOrigin } from "../middleware/origin.middleware.js";


const router = Router();

// All lead endpoints require admin authentication.
router.use(requireAuth);

router.get("/analytics", getLeadAnalytics);

router.post(
  "/",
  requireTrustedOrigin,
  validateBody(createLeadSchema),
  createLead,
);

// GET lead collection.
router.get("/", validateQuery(leadListQuerySchema), getLeads);

// GET individual lead.
router.get("/:id", getLeadById);

// Update lead status.
router.patch(
  "/:id/status",
  requireTrustedOrigin,
  validateBody(updateLeadStatusSchema),
  updateLeadStatus,
);

// Add notes and follow-up date.
router.patch(
  "/:id",
  requireTrustedOrigin,
  validateBody(updateLeadSchema),
  updateLead,
);

// Archive or restore.
router.patch(
  "/:id/archive",
  requireTrustedOrigin,
  validateBody(archiveLeadSchema),
  archiveLead,
);

export default router;
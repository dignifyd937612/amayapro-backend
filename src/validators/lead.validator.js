
import { z } from "zod";

const leadStatuses = [
  "New",
  "Contacted",
  "Qualified",
  "Converted",
  "Lost",
];

const optionalTextField = (label) =>
  z.preprocess(
    (value) =>
      value == null ||
      (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    z
      .string()
      .trim()
      .max(100, `${label} cannot exceed 100 characters.`)
      .optional(),
  );

export const createLeadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),

    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .max(254)
      .transform((value) => value.toLowerCase()),

    phone: z
      .string()
      .trim()
      .min(8, "Phone number is too short.")
      .max(25, "Phone number is too long.")
      .transform((value) => value.replace(/[\s().-]/g, ""))
      .refine(
        (value) => /^\+?[1-9]\d{7,14}$/.test(value),
        "Enter a valid international phone number.",
      ),

    message: z
      .string()
      .trim()
      .min(10, "Message must contain at least 10 characters.")
      .max(3000, "Message cannot exceed 3000 characters."),

    organisationType: optionalTextField("Organisation Type"),

    enquiryType: optionalTextField("Enquiry Type"),
  })
  .strict();

export const leadListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).default(""),

    status: z.enum(leadStatuses).optional(),

    archive: z.enum(["active", "archived", "all"]).default("active"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),

    source: z.string().trim().max(120).optional(),
  })
  .strict();

export const updateLeadStatusSchema = z
  .object({
    status: z.enum(leadStatuses),
  })
  .strict();

export const updateLeadSchema = z
  .object({
    note: z.string().trim().min(1).max(2000).optional(),

    followUpAt: z
      .union([
        z.string().refine(
          (value) => !Number.isNaN(Date.parse(value)),
          "Invalid follow-up date.",
        ),
        z.null(),
      ])
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required.",
  );

export const archiveLeadSchema = z
  .object({
    isArchived: z.boolean(),
  })
  .strict();

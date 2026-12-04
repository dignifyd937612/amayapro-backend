
import { z } from "zod";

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

export const contactFormSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Name must contain at least 2 characters.")
            .max(80, "Name cannot exceed 80 characters.")
            .regex(
                /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u,
                "Please enter a valid name.",
            ),

        email: z
            .string()
            .trim()
            .toLowerCase()
            .max(254, "Email is too long.")
            .email("Please enter a valid email address."),

        phone: z
            .string()
            .trim()
            .min(8, "Phone number is too short.")
            .max(25, "Phone number is too long.")
            .transform((value) => value.replace(/[\s().-]/g, ""))
            .refine(
                (value) => /^\+?[1-9]\d{7,14}$/.test(value),
                "Please enter a valid international phone number.",
            ),

        message: z
            .string()
            .trim()
            .min(10, "Message must contain at least 10 characters.")
            .max(3000, "Message cannot exceed 3000 characters.")
            .refine(
                (value) =>
                    ![...value].some((character) => {
                        const code = character.codePointAt(0);

                        return (
                            (code >= 0 && code <= 8) ||
                            code === 11 ||
                            code === 12 ||
                            (code >= 14 && code <= 31) ||
                            code === 127
                        );
                    }),
                "Message contains unsupported characters.",
            ),

        organisationType: optionalTextField("Organisation Type"),

        enquiryType: optionalTextField("Enquiry Type"),
    })
    .strict();

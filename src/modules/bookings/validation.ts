import { z } from "zod";

export const CheckoutBookingSchema = z.object({
  serviceId: z.string().trim().min(1, "Service ID is missing."),
  providerId: z.string().trim().min(1, "Please select a service partner."),
  scheduledDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid service date."),
  timeSlot: z.string().trim().min(3, "Please select a preferred time slot."),
  customerName: z
    .string()
    .trim()
    .min(2, "Please enter your full name (minimum 2 characters).")
    .max(80, "Name must be under 80 characters."),
  customerPhone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 13;
      },
      { message: "Please enter a valid 10-digit Indian mobile number." }
    ),
  streetAddress: z
    .string()
    .trim()
    .min(8, "Please provide complete flat/house number, building, and sector.")
    .max(240, "Address is too long."),
  landmark: z.string().trim().max(120, "Landmark must be under 120 characters.").optional(),
  postalCode: z
    .string()
    .trim()
    .refine((val) => !val || /^[1-9][0-9]{5}$/.test(val), {
      message: "PIN code must be 6 digits (e.g. 201301).",
    })
    .optional(),
  city: z.string().trim().min(2).default("Noida"),
  customerNotes: z
    .string()
    .trim()
    .max(400, "Special instructions must be under 400 characters.")
    .optional(),
  paymentMethod: z.enum(["ONLINE", "CASH"]).default("ONLINE"),
});

export type CheckoutBookingInput = z.infer<typeof CheckoutBookingSchema>;

export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

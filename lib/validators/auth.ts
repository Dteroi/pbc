import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email()
  .transform((v) => v.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+254|0)\d{9}$/, "Invalid Kenyan phone number")
  .transform((v) =>
    v.startsWith("0") ? v.replace(/^0/, "+254") : v
  );

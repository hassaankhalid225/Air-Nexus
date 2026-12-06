import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").max(100),
});

export const newContractorSchema = z.object({
  contractorName: z.string().trim().min(2, "Enter the contractor's name").max(80),
  contractorEmail: z.string().trim().toLowerCase().email("Enter a valid email for the contractor's login"),
  contractorPhone: z.string().trim().max(20).optional(),
  contractorPassword: z.string().min(8, "Contractor's password needs at least 8 characters").max(100),
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** True for a well-formed uuid; anything else must not reach a Postgres uuid column (it throws). */
export const isUuid = (v: string) => UUID_RE.test(v);

const trim = (v: unknown) => (typeof v === "string" ? v.trim() : v);
// Blank or whitespace-only input must fail as "not a number" — z.coerce.number() would turn it into 0.
const blankToUndefined = (v: unknown) => (trim(v) === "" ? undefined : trim(v));

const wholeNumber = (label: string) =>
  z.preprocess(blankToUndefined, z.coerce.number({ message: `${label} must be a number` }).int(`${label} must be a whole number`));

const rupees = (label: string) =>
  z.preprocess(blankToUndefined, z.coerce.number({ message: `${label} must be a number` }).int(`${label} must be whole rupees`));

export const projectSchema = z.object({
  title: z.string().trim().min(3, "Give the project a name").max(80),
  location: z.string().trim().min(5, "Enter the site address").max(160),
  plotSize: z.string().trim().max(30).optional(),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(2, "Name each milestone").max(80),
        amount: rupees("Amount").pipe(z.number().min(1000, "At least Rs 1,000").max(500_000_000)),
      }),
    )
    .min(1, "Add at least one milestone")
    .max(12),
});

export const changeSchema = z.object({
  title: z.string().trim().min(4, "Describe the change in a few words").max(100),
  description: z.string().trim().min(10, "Explain what changes on site (10+ characters)").max(1000),
  category: z.enum(["owner_change", "contractor_error", "site_condition"], { message: "Choose who caused it" }),
  // Optional here: "" means "not priced yet" (owner raising a change); whitespace counts as "".
  amount: z.preprocess(trim, z.union([z.literal(""), rupees("Amount").pipe(z.number().min(-50_000_000).max(50_000_000))])).optional(),
  extraDays: z.preprocess(trim, z.union([z.literal(""), wholeNumber("Days").pipe(z.number().min(0, "Days can't be negative").max(365))])).optional(),
});

export const quoteSchema = z.object({
  amount: rupees("Amount").pipe(z.number().min(-50_000_000).max(50_000_000)),
  extraDays: wholeNumber("Days").pipe(z.number().min(0, "Days can't be negative").max(365)),
});

export const paymentSchema = z.object({
  amount: rupees("Amount").pipe(z.number().min(1, "Amount must be more than 0").max(500_000_000)),
  method: z.enum(["bank", "cash", "cheque"], { message: "Choose how it was paid" }),
  reference: z.string().trim().max(80).optional(),
  note: z.string().trim().max(200).optional(),
});

export type FormState = { ok: boolean; message?: string; fieldErrors?: Record<string, string[] | undefined> } | null;

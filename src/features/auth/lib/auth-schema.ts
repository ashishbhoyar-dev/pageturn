import { z } from "zod";

/**
 * Sign in / sign up validation and the saved-user shape.
 *
 * AUTH IS A MOCK. There is no server, so no password is checked, hashed or
 * stored: the forms validate the input, then the browser remembers only the
 * name and email as "signed in". A real integration must authenticate on the
 * server (OpenID Connect or SAML) and issue a secure, httpOnly session cookie.
 */

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(254, "Email is too long.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const signUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your name.")
      .max(100, "Name is too long."),
    email,
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match.",
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** What the browser remembers about the signed-in shopper. */
export const userSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().max(254).pipe(z.email()),
});

export type User = z.infer<typeof userSchema>;

/** Validates a saved user; anything unexpected means "signed out". */
export function parseUser(raw: unknown): User | null {
  const parsed = userSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** A display name for sign in, which has no name field: "ada.l@x.com" -> "Ada.l". */
export function nameFromEmail(address: string): string {
  const local = address.split("@")[0]?.trim() ?? "";
  if (!local) return "Reader";
  return local.charAt(0).toUpperCase() + local.slice(1, 100);
}

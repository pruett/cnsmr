import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema/better-auth";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg", // PostgreSQL
    schema: schema, // better-auth-related db schema
  }),

  logger: {
    level: "info",
  },

  // Base configuration
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,

  // Disable email/password since we're using magic link only
  emailAndPassword: {
    enabled: false,
  },

  // Magic Link Plugin
  plugins: [
    magicLink({
      // Send magic link email
      sendMagicLink: async ({ email, token, url }, request) => {
        console.log("inside sendMagicLink plugin");
        // TODO: Implement email sending logic
        // Example with Resend:
        // const { Resend } = await import('resend');
        // const resend = new Resend(process.env.RESEND_API_KEY);
        // await resend.emails.send({
        //   from: 'auth@yourdomain.com',
        //   to: email,
        //   subject: 'Sign in to CNSMR',
        //   html: `Click <a href="${url}">here</a> to sign in. This link expires in 5 minutes.`,
        // });

        console.log(`Magic link for ${email}: ${url}`);
        console.log(`Token: ${token}`);
      },

      // Configuration
      expiresIn: 300, // 5 minutes
      disableSignUp: false, // Allow new user registration via magic link
    }),
    nextCookies(), // make sure this is the last plugin in the array
  ],
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.User;

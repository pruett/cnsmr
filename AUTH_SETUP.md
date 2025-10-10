# Better Auth Magic Link Setup Guide

This document provides complete setup instructions for the magic link authentication system in your CNSMR application.

## ✅ Completed Setup

The following has been set up for you:

1. **Packages Installed**
   - `better-auth@1.3.27`
   - `@better-auth/cli@1.3.27`

2. **Files Created**
   - `src/lib/auth.ts` - Better Auth instance with Drizzle adapter and magic link plugin
   - `src/lib/auth-client.ts` - Client-side auth hooks
   - `src/app/api/auth/[...all]/route.ts` - Next.js API route handler
   - `src/app/auth/signin/page.tsx` - Sign-in page with magic link form
   - `src/db/schema/better-auth.ts` - Database schema (user, session, account, verification tables)

3. **Scripts Added**
   - `better-auth:generate` - Regenerate database schema if needed

## 🔧 Manual Steps Required

### Step 1: Update Environment Variables

Add the following to your `.env` file (see `.env.example` for template):

```bash
# Generate a secure secret (run this command):
# openssl rand -base64 32

BETTER_AUTH_SECRET=<your-generated-secret>
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
```

**For production**, change the URLs to your production domain:
```bash
BETTER_AUTH_URL=https://yourdomain.com
NEXT_PUBLIC_BETTER_AUTH_URL=https://yourdomain.com
```

### Step 2: Push Database Schema

Run the following command to create the authentication tables in your PostgreSQL database:

```bash
pnpm run db:push
```

**Note:** You may be prompted about adding a unique constraint to the `credential_status_entries` table. Select the default option "No, add the constraint without truncating the table" (just press Enter).

This will create the following tables:
- `user` - User accounts
- `session` - Active sessions
- `account` - OAuth accounts (not used for magic link but required by better-auth)
- `verification` - Magic link tokens

### Step 3: Configure Email Provider

Magic links require an email provider to send authentication emails. Choose one of the following options:

#### Option A: Resend (Recommended for simplicity)

1. Install Resend:
```bash
pnpm add resend
```

2. Get API key from [resend.com](https://resend.com)

3. Add to `.env`:
```bash
RESEND_API_KEY=re_xxxxxxxxxxxx
```

4. Update `src/lib/auth.ts` sendMagicLink function:
```typescript
import { Resend } from 'resend';

sendMagicLink: async ({ email, token, url }) => {
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: 'CNSMR <auth@yourdomain.com>',
    to: email,
    subject: 'Sign in to CNSMR',
    html: \`
      <h2>Sign in to CNSMR</h2>
      <p>Click the link below to sign in:</p>
      <a href="\${url}">Sign in to CNSMR</a>
      <p>This link expires in 5 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
    \`,
  });
},
```

#### Option B: SendGrid

1. Install SendGrid:
```bash
pnpm add @sendgrid/mail
```

2. Get API key from [sendgrid.com](https://sendgrid.com)

3. Add to `.env`:
```bash
SENDGRID_API_KEY=SG.xxxxxxxxxxxx
```

4. Update `src/lib/auth.ts` sendMagicLink function:
```typescript
import sgMail from '@sendgrid/mail';

sendMagicLink: async ({ email, token, url }) => {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
  await sgMail.send({
    to: email,
    from: 'auth@yourdomain.com',
    subject: 'Sign in to CNSMR',
    html: \`
      <h2>Sign in to CNSMR</h2>
      <p>Click the link below to sign in:</p>
      <a href="\${url}">Sign in to CNSMR</a>
      <p>This link expires in 5 minutes.</p>
    \`,
  });
},
```

#### Option C: Nodemailer (SMTP)

1. Install Nodemailer:
```bash
pnpm add nodemailer
pnpm add -D @types/nodemailer
```

2. Add to `.env`:
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

3. Update `src/lib/auth.ts` sendMagicLink function:
```typescript
import nodemailer from 'nodemailer';

sendMagicLink: async ({ email, token, url }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: email,
    subject: 'Sign in to CNSMR',
    html: \`
      <h2>Sign in to CNSMR</h2>
      <p>Click the link below to sign in:</p>
      <a href="\${url}">Sign in to CNSMR</a>
      <p>This link expires in 5 minutes.</p>
    \`,
  });
},
```

### Step 4: Test the Setup

1. Start the development server:
```bash
pnpm run dev
```

2. Navigate to: `http://localhost:3000/auth/signin`

3. Enter your email address and click "Send magic link"

4. Check your email for the magic link (or check console logs if email not configured yet)

5. Click the link to sign in

## 🔐 Using Authentication in Your App

### Server Components (Recommended for Next.js 15)

```typescript
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProtectedPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/signin");
  }

  return (
    <div>
      <h1>Welcome, {session.user.email}!</h1>
      <p>User ID: {session.user.id}</p>
    </div>
  );
}
```

### Server Actions

```typescript
"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function protectedAction() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Unauthorized");
  }

  // Your authenticated logic here
  return { userId: session.user.id };
}
```

### Client Components

```typescript
"use client";

import { authClient } from "@/lib/auth-client";
import { useEffect, useState } from "react";

export default function ProfileComponent() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authClient.getSession().then((data) => {
      setSession(data.data);
      setLoading(false);
    });
  }, []);

  const handleSignOut = async () => {
    await authClient.signOut();
    window.location.href = "/";
  };

  if (loading) return <div>Loading...</div>;
  if (!session) return <div>Not signed in</div>;

  return (
    <div>
      <p>Signed in as: {session.user.email}</p>
      <button onClick={handleSignOut}>Sign Out</button>
    </div>
  );
}
```

### Middleware (Route Protection)

Create `src/middleware.ts` to protect multiple routes:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function middleware(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return NextResponse.redirect(new URL("/auth/signin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  runtime: "nodejs",
  matcher: [
    "/dashboard/:path*",
    "/merchants/:path*",
    "/holders/:path*",
    // Add other protected routes
  ],
};
```

## 🚀 Production Deployment

Before deploying to production:

1. **Generate Production Secret**
   ```bash
   openssl rand -base64 32
   ```

2. **Update Environment Variables**
   - Set `BETTER_AUTH_URL` to your production domain
   - Set `NEXT_PUBLIC_BETTER_AUTH_URL` to your production domain
   - Use production email provider credentials

3. **Configure Email Domain**
   - Set up SPF and DKIM records for your email domain
   - Verify your sending domain with your email provider

4. **Run Database Migration**
   ```bash
   pnpm run db:push
   ```

5. **Security Checklist**
   - ✅ HTTPS enabled
   - ✅ Secure cookies (httpOnly, sameSite)
   - ✅ CSRF protection (built-in with better-auth)
   - ✅ Rate limiting (recommended to add)
   - ✅ Environment variables secured

## 📚 Additional Resources

- [Better Auth Documentation](https://www.better-auth.com/docs)
- [Magic Link Plugin Docs](https://www.better-auth.com/docs/plugins/magic-link)
- [Next.js Integration](https://www.better-auth.com/docs/integrations/next)
- [Drizzle Adapter](https://www.better-auth.com/docs/adapters/drizzle)

## 🐛 Troubleshooting

### Magic links not working
- Verify `BETTER_AUTH_URL` matches your app URL
- Check email provider configuration
- Ensure magic links haven't expired (5 minute default)
- Check browser console for errors

### Session not persisting
- Verify `BETTER_AUTH_SECRET` is set
- Check cookies are enabled in browser
- Ensure baseURL matches your app domain

### TypeScript errors
- Restart TypeScript server
- Check `@/*` path alias in `tsconfig.json`
- Run `pnpm install` to ensure all packages are installed

### Database connection issues
- Verify `DATABASE_URL` in `.env`
- Ensure PostgreSQL is running: `pnpm run db:up`
- Check database tables exist: `pnpm run db:studio`

## 🎯 Next Steps

Consider adding these features:

1. **Email Templates** - Create branded email templates
2. **Rate Limiting** - Prevent abuse of magic link endpoint
3. **Session Management UI** - Allow users to view/revoke active sessions
4. **Two-Factor Authentication** - Add additional security layer
5. **Social Login** - Add OAuth providers (Google, GitHub, etc.)
6. **User Profile** - Build user profile management pages

---

For questions or issues, please refer to the [Better Auth documentation](https://www.better-auth.com/docs) or open an issue in the project repository.

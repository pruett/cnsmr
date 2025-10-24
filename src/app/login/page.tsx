"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function Page() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error } = await authClient.signIn.magicLink({
        email,
        callbackURL: "/dashboard",
        newUserCallbackURL: "/welcome",
        errorCallbackURL: "/error",
      });
      // const result = await sendMagicLink(email);
      //
      console.log({ data, error });

      if (error) {
        setError(error.statusText || "Failed to send magic link");
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setError("An unexpected error occurred");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div>
        <div>
          <div>
            <h2>Check your email</h2>
            <p>
              We've sent a magic link to <strong>{email}</strong>
            </p>
            <p>
              Click the link in the email to sign in. The link expires in 5
              minutes.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div>
        <div>
          <h2>Welcome to CNSMR</h2>
          <p>Enter your email to get started</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={loading}
            />
          </div>

          {error && (
            <div>
              <div>{error}</div>
            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Sign up with magic link"}
          </button>
        </form>
      </div>
    </div>
  );
}

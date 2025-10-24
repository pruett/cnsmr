import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <h1>Welcome to CNSMR!</h1>
      <p>Thanks for signing up, {session.user.email}</p>
      {session.user.name && <p>Name: {session.user.name}</p>}
      <p>
        Your account was created on{" "}
        {new Date(session.user.createdAt).toLocaleDateString()}
      </p>
    </div>
  );
}

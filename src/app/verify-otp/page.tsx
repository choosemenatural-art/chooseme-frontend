import { redirect } from "next/navigation";

// Email sign-up is disabled: customers sign in (and sign up) with Google only.
export default function Page() {
  redirect("/sign-in");
}

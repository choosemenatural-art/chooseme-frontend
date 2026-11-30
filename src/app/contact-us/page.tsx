import { redirect } from "next/navigation";

// The Contact page has been removed; send visitors to the home page.
export default function Page() {
  redirect("/");
}

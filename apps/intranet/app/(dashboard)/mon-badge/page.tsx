import { redirect } from "next/navigation";

// Ancienne adresse : tout est réuni dans « Badges ».
export default function MonBadgePage() {
  redirect("/badges");
}

import { redirect } from "next/navigation";

// Les badges se consultent dans chaque département (responsables) ; chacun
// retrouve le sien dans « Mon badge ».
export default function BadgesPage() {
  redirect("/mon-badge");
}

import { redirect } from "next/navigation";

// Until the match picker lands (T3.3), the booth opens the football demo.
export default function BoothIndex() {
  redirect("/booth/football/2022-wc-final");
}

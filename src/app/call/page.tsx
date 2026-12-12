import { redirect } from "next/navigation";

// The call check is the Call tab of /check.
export default function CallPage() {
  redirect("/check?mode=call");
}

import type { Metadata } from "next";
import { ResetPassword } from "./ResetPassword";

export const metadata: Metadata = { title: "Reset password · Gym Tracker", referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return <ResetPassword />;
}

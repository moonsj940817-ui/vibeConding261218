import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "회원가입 | DemoBoard" };

export default function SignupPage() {
  return (
    <div className="py-10">
      <AuthForm mode="signup" />
    </div>
  );
}

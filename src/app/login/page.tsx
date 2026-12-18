import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "로그인 | DemoBoard" };

export default function LoginPage() {
  return (
    <div className="py-10">
      <AuthForm mode="login" />
    </div>
  );
}

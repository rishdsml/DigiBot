import type { Metadata } from "next";
import { SignUp } from "@/components/v2/SignUp";

export const metadata: Metadata = {
  title: "Get started · DigitalMantra AI Agent",
  description: "Sign in with your email or Google and connect your ad account.",
  robots: { index: false },
};

export default function SignUpPage() {
  return <SignUp />;
}
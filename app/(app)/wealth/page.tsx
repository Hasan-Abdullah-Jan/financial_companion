import type { Metadata } from "next";
import { Wealth } from "@/components/views/Wealth";

export const metadata: Metadata = { title: "Wealth" };

export default function Page() {
  return <Wealth />;
}

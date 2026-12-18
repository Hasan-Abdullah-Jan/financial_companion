import type { Metadata } from "next";
import { News } from "@/components/views/News";

export const metadata: Metadata = { title: "News" };

export default function Page() {
  return <News />;
}

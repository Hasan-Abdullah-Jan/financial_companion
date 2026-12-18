import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { Companion } from "@/components/views/Companion";

export const metadata: Metadata = { title: "Companion" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Companion />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { Markets } from "@/components/views/Markets";

export const metadata: Metadata = { title: "Markets" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Markets />
    </Suspense>
  );
}

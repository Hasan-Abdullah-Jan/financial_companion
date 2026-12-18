import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="text-sm text-muted">404</p>
      <h1 className="mt-2 text-2xl font-semibold">This page doesn&apos;t exist</h1>
      <Link href="/" className="mt-6 inline-block text-accent hover:underline">
        Back to overview
      </Link>
    </div>
  );
}

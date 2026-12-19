import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-4">
      <div><h1 className="text-2xl font-bold">Not found</h1><p className="mb-6 mt-2 text-soft">It may have been deleted.</p><Link href="/" className="btn">Go to Today</Link></div>
    </main>
  );
}

"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel max-w-xl p-7">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-soft">The database may be paused or out of reach. If you were saving something, check whether it was saved. If trying again does not help, open Supabase and check that the project is running.</p>
      <button className="btn mt-6" onClick={reset}>Try again</button>
    </div>
  );
}

export default function Loading() {
  return (
    <div aria-label="Loading" className="animate-pulse motion-reduce:animate-none">
      <div className="h-60 rounded-[20px] bg-[#C9D8DB]" />
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><div className="h-96 rounded-[16px] bg-line" /><div className="h-72 rounded-[16px] bg-line" /></div>
    </div>
  );
}

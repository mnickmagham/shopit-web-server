// Skeleton rows shaped like the real cart lines — the page already knows
// roughly how many items are coming (the cart array), so the skeleton never
// lies about the shape, only the content. Importer: app/cart/page.tsx.
export default function Loading() {
  return (
    <div className="w-full bg-white border border-[#d1d1d1] rounded-md overflow-hidden divide-y divide-[#f0f0f0]" aria-busy>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4 animate-pulse">
          <div className="w-[72px] h-[72px] rounded-md bg-[#f0f0f0] shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-[#f0f0f0] rounded w-2/3" />
            <div className="h-3 bg-[#f0f0f0] rounded w-1/4" />
          </div>
          <div className="w-28 h-9 bg-[#f0f0f0] rounded-md" />
        </div>
      ))}
    </div>
  );
}
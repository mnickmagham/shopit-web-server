// Loading shape for the product page while the fetch is in flight.
// Mirrors the real layout (title bar, image left, info right, sections)
// so the content doesn't jump when it arrives. Landing-page styling:
// rounded-xl cards, #eee borders, pulse instead of spinners.
export default function ProductSkeleton() {
  return (
    <div className="w-full md:w-4/5 mx-auto mt-14 animate-pulse" dir="rtl">
      {/* title bar */}
      <div className="flex justify-between items-center mb-10 border-b border-[#eee] pb-4 px-4">
        <div className="h-7 w-2/5 rounded-md bg-[#f0f0f0]" />
        <div className="h-6 w-16 rounded-md bg-[#f0f0f0]" />
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-10">
        {/* image plate */}
        <div className="w-full md:w-1/2 p-4">
          <div className="w-full aspect-square rounded-xl bg-[#f5f5f5]" />
        </div>

        {/* info column */}
        <div className="w-full md:w-1/2 flex flex-col gap-4 p-8">
          <div className="border-b border-[#eee] pb-4 flex justify-between">
            <div className="h-8 w-32 rounded-md bg-[#f0f0f0]" />
            <div className="h-5 w-20 rounded-md bg-[#f0f0f0]" />
          </div>
          <div className="border-b border-[#eee] pb-4 flex flex-col gap-2">
            <div className="h-4 w-3/4 rounded bg-[#f0f0f0]" />
            <div className="h-4 w-1/2 rounded bg-[#f0f0f0]" />
          </div>
          <div className="flex items-center gap-4 border-b border-[#eee] pb-4">
            <div className="h-11 w-32 rounded-md bg-[#f0f0f0]" />
            <div className="h-11 w-44 rounded-md bg-[#f0f0f0]" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-4 w-2/3 rounded bg-[#f0f0f0]" />
            <div className="h-4 w-1/3 rounded bg-[#f0f0f0]" />
          </div>
        </div>
      </div>

      {/* section tabs */}
      <div className="flex justify-center gap-10 border-b border-[#eee] pb-4 px-4">
        <div className="h-6 w-20 rounded bg-[#f0f0f0]" />
        <div className="h-6 w-20 rounded bg-[#f0f0f0]" />
        <div className="h-6 w-20 rounded bg-[#f0f0f0]" />
      </div>
    </div>
  );
}
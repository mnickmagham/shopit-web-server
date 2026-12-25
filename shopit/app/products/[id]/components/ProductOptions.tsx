// Product options as chips. The schema stores options as string[] — the
// old version rendered `option.name` on strings, which printed
// "⁕ undefined" for every entry. Now each option is a real chip in the
// landing page's pill language.
export default function ProductOptions({ options }: { options: string[] }) {
  if (!options || options.length === 0) return null;

  return (
    <div className="border-b border-[#eee] pb-4">
      <div className="text-xs font-bold text-[#888] mb-2">ویژگی‌ها</div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <span
            key={option}
            className="text-xs font-semibold text-[#555] bg-[#f6f6f6] border border-[#eee] rounded-full px-3 py-1"
          >
            {option}
          </span>
        ))}
      </div>
    </div>
  );
}
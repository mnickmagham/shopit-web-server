// Specs table on a landing-page card: rounded-xl container, hairline
// row separators, muted label column. The old version was bare bordered
// rows in an LTR block. Sole importer: [id]/page.tsx.
export default function ProductInfo({
  info,
}: {
  info: { infoTitle: string; info: string }[];
}) {
  if (!info || info.length === 0) {
    return (
      <div className="mt-8 p-4 sm:p-8" dir="rtl">
        <p className="text-sm text-[#999]">
          مشخصاتی برای این محصول ثبت نشده است.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 p-4 sm:p-8" dir="rtl">
      <div className="rounded-xl border border-[#eee] overflow-hidden">
        {info.map((row, i) => (
          <div
            key={row.infoTitle + i}
            className={`flex ${i > 0 ? "border-t border-[#eee]" : ""}`}
          >
            <div className="w-1/3 bg-[#fafafa] p-4 text-sm font-semibold text-[#555]">
              {row.infoTitle}
            </div>
            <div className="flex-1 p-4 text-sm text-[#444]">{row.info}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
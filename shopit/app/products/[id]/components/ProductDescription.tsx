// Description section: the text ONCE (the old version rendered it twice —
// title and subtitle were both {description}), in RTL like every other
// Persian block, on a landing-page-style card. Sole importer: [id]/page.tsx.
export default function ProductDescription({
  description,
  image,
}: {
  description: string;
  image: string;
}) {
  return (
    <div className="mt-8 p-4 sm:p-8" dir="rtl">
      <div className="rounded-xl border border-[#eee] bg-white p-6 sm:p-8 flex flex-col gap-6">
        {description ? (
          <p className="text-sm sm:text-base leading-8 text-[#444] whitespace-pre-line">
            {description}
          </p>
        ) : (
          <p className="text-sm text-[#999]">
            توضیحاتی برای این محصول ثبت نشده است.
          </p>
        )}
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            loading="lazy"
            className="w-full max-h-96 object-contain rounded-lg bg-[#fafafa]"
          />
        )}
      </div>
    </div>
  );
}
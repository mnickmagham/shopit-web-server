import ShareButton from "./ShareButton";

// Product title bar: name on the right (RTL), share chip on the left.
// The old version rendered the literal placeholder text "share icons".
export default function ProductTitle({ title }: { title: string }) {
  return (
    <div className="flex flex-row justify-between items-center gap-4 mb-10 border-b border-[#eee] pb-4 px-4">
      <h1 className="text-xl sm:text-2xl font-bold text-[#111]">{title}</h1>
      <ShareButton title={title} />
    </div>
  );
}
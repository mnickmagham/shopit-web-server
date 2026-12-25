"use client";

// Section tabs (description / specs / comments) — pill style from the
// landing page instead of bare underlined text. Typed section state, not
// the old loose string with an `any` setter. Sole importer: [id]/page.tsx.
type Section = "description" | "info" | "comments";

const TABS: { key: Section; label: string }[] = [
  { key: "description", label: "توضیحات" },
  { key: "info", label: "مشخصات" },
  { key: "comments", label: "نظرات" },
];

export default function SectionsBtn({
  section,
  setSection,
}: {
  section: Section;
  setSection: (s: Section) => void;
}) {
  return (
    <div
      className="flex justify-center items-center gap-2 sm:gap-3 border-b border-[#eee] pb-4 px-4"
      role="tablist"
      aria-label="بخش‌های محصول"
    >
      {TABS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={section === key}
          onClick={() => setSection(key)}
          className={`px-4 sm:px-6 py-2 rounded-full text-sm sm:text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fcb800]/60 ${
            section === key
              ? "bg-[#fcb800] text-black"
              : "text-[#666] hover:text-black hover:bg-[#f6f6f6]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
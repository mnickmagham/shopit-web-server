// The old filename was RefreashBtn.tsx (typo). Renamed; same button, retouched.
export default function RefreshBtn({
  onRefresh,
}: {
  onRefresh: () => void;
}) {
  return (
    <button
      type="button"
      className="h-11 px-6 rounded-md font-bold border border-[#d1d1d1] text-[#555] hover:bg-[#f7f7f8] transition-colors"
      onClick={onRefresh}
    >
      به‌روزرسانی سبد
    </button>
  );
}
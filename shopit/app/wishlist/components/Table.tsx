// Page header + column labels for the wishlist. The old version shipped a
// hidden column header row (hidden on mobile, decorative on desktop,
// misaligned with the actual rows). Now one honest header: title, with the
// list rendering rows inside a card below it.
// Importer: app/wishlist/page.tsx.
export default function Table() {
  return (
    <div className="md:text-5xl text-3xl font-bold text-center">
      علاقه مندی ها
    </div>
  );
}
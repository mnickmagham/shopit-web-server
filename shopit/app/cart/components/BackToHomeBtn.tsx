import Link from "next/link";

export default function BackToHomeBtn() {
  return (
    <Link
      className="h-11 px-6 rounded-md font-bold bg-[#fcb800] text-black hover:bg-[#e5a700] transition-colors flex items-center justify-center"
      href="/"
    >
      بازگشت به فروشگاه
    </Link>
  );
}

import Image from "next/image";
import SupportSvg from "@/svg/support.svg";
import Link from "next/link";

// Support tickets live behind the shared navbar, like cart and wishlist:
// the landing page and every page render <Navbar />, so one mount here
// covers both entry points. The /tickets page itself handles the
// not-signed-in state.
export default function SupportBtn() {
  return (
    <div className="w-7 sm:w-14">
      <Link href="/tickets" className="relative block">
        <Image src={SupportSvg} alt="support" width={30} height={30} />
      </Link>
    </div>
  );
}
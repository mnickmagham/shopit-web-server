import Image from "next/image";
export default function Headline({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: string;
}) {
  return (
    <div className="w-full">
      {/* Decorative icon: the title carries the meaning, so the image is
          hidden from assistive tech instead of repeating it. */}
      <div className="flex items-center gap-4 justify-center text-right ">
        <div aria-hidden="true">
          <Image src={icon} alt="" width={30} height={30} />
        </div>
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
      </div>
    </div>
  );
}

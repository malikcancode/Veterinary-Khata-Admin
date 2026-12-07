import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/brand/logo";

const SIZES = ["192", "512", "maskable"] as const;

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

/** App icons for the web manifest: the Veterinary Khata mark. */
export async function GET(_req: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params;
  const maskable = size === "maskable";
  const px = size === "192" ? 192 : 512;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoDataUri({ maskable })} width={px} height={px} alt="" />,
    { width: px, height: px },
  );
}

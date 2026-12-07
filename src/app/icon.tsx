import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/brand/logo";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Browser tab icon. */
export default function Icon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoDataUri()} width={64} height={64} alt="" />,
    size,
  );
}

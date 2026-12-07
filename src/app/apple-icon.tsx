import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/brand/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon on iPhone and iPad (full square; iOS rounds the corners). */
export default function AppleIcon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoDataUri({ maskable: true })}
      width={180}
      height={180}
      alt=""
    />,
    size,
  );
}

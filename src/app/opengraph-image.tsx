import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { seoConfig, siteConfig } from "@/config";

// The share preview for every page without its own image (product and
// collection pages use their photo). Built at build time: the bottle photo on
// the left, the logo and tagline on the brand green.
export const alt = seoConfig.ogImage.alt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PHOTO = { width: 620, height: 344 };
const PHOTO_SCALE = 1;

function dataUri(buffer: Buffer, type: string) {
  return `data:${type};base64,${buffer.toString("base64")}`;
}

export default async function OpengraphImage() {
  const publicDir = join(process.cwd(), "public");
  const [photo, logo] = await Promise.all([
    readFile(join(publicDir, seoConfig.ogImage.photo)).then((b) =>
      dataUri(b, "image/jpeg"),
    ),
    readFile(join(publicDir, siteConfig.brand.logo.darkPng)).then((b) =>
      dataUri(b, "image/png"),
    ),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 40,
        padding: "0 40px",
        background: "linear-gradient(135deg, #081B1A 0%, #243533 100%)",
        color: "#F6F4EE",
      }}
    >
      <img
        src={photo}
        alt=""
        width={PHOTO.width * PHOTO_SCALE}
        height={PHOTO.height * PHOTO_SCALE}
        style={{ borderRadius: 28, border: "2px solid rgba(189,162,61,0.6)" }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 22,
          flex: 1,
        }}
      >
        <img src={logo} alt="" width={440} height={161} />
        <div style={{ width: 96, height: 3, background: "#BDA23D" }} />
        <div style={{ fontSize: 30, color: "#E2C873", whiteSpace: "nowrap" }}>
          {siteConfig.tagline}
        </div>
        <div
          style={{
            fontSize: 17,
            letterSpacing: "0.08em",
            whiteSpace: "nowrap",
            textTransform: "uppercase",
            color: "rgba(246, 244, 238, 0.75)",
            textAlign: "center",
          }}
        >
          {seoConfig.ogImage.line}
        </div>
      </div>
    </div>,
    size,
  );
}

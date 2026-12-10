/* eslint-disable @next/next/no-img-element -- ImageResponse renders plain <img>, next/image does not apply */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { seoConfig, siteConfig } from "@/config";

export const ogCardSize = { width: 1200, height: 630 };

const PHOTO = { width: 620, height: 344 };

function dataUri(buffer: Buffer, type: string) {
  return `data:${type};base64,${buffer.toString("base64")}`;
}

type BrandCard = {
  headline: string;
  line: string;
  /** A gold pill above the headline (the coming soon card's launch date). */
  badge?: string;
};

/**
 * The 1200 × 630 share card: the bottle photo on the left, the logo, an
 * optional badge, headline and small line on the brand green.
 */
export async function brandCard({ headline, line, badge }: BrandCard) {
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
        width={PHOTO.width}
        height={PHOTO.height}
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
        {badge ? (
          <div
            style={{
              padding: "8px 22px",
              borderRadius: 999,
              border: "2px solid rgba(189,162,61,0.7)",
              background: "rgba(189,162,61,0.12)",
              fontSize: 22,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#E2C873",
              whiteSpace: "nowrap",
            }}
          >
            {badge}
          </div>
        ) : (
          <div style={{ width: 96, height: 3, background: "#BDA23D" }} />
        )}
        <div style={{ fontSize: 30, color: "#E2C873", whiteSpace: "nowrap" }}>
          {headline}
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
          {line}
        </div>
      </div>
    </div>,
    ogCardSize,
  );
}

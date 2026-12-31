import { ImageResponse } from "next/og";

/** PWA icon generated at runtime (soft-green G on dark), so no binary assets in git. */
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  if (raw !== "180" && raw !== "192" && raw !== "512") return new Response("Not found", { status: 404 });
  const size = Number(raw);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0d1512",
          color: "#88d6af",
          fontSize: size * 0.58,
          fontWeight: 700,
          fontFamily: "sans-serif",
        }}
      >
        G
      </div>
    ),
    { width: size, height: size },
  );
}

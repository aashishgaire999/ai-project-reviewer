import { BRAND } from "@/lib/brand";
import { ImageResponse } from "next/og";
import { LABELS, verdict } from "@/lib/report-format";
import { CATEGORIES } from "@/lib/review-types";
import { getSavedReview } from "@/lib/saved";

// The preview shown when a review link is pasted into chat or social apps.
// Images can't read CSS variables, so this uses the light theme's values.
const C = { bg: "#fbfbfd", text: "#1d1d1f", text2: "#6e6e73", hairline: "#e5e5ea", rings: ["#0071e3", "#2f8cf0", "#64aef7", "#9cccfb"] };

export const imageSize = { width: 1200, height: 630 };

export async function reviewImage(key: string) {
  const saved = await getSavedReview(key).catch(() => null);
  const label = saved?.subject.label ?? "Review not found";
  const score = saved?.review.score;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: C.bg, color: C.text, padding: 72, fontSize: 32 }}>
        <div style={{ display: "flex", color: C.text2 }}>{BRAND}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 600 }}>{label}</div>
          {saved && score !== undefined && (
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 16 }}>
              <span style={{ fontSize: 120, fontWeight: 600 }}>{score}</span>
              <span style={{ fontSize: 48, color: C.text2, marginLeft: 8 }}>/10 · {verdict(score)}</span>
            </div>
          )}
        </div>
        {saved ? (
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: `2px solid ${C.hairline}`, paddingTop: 24, fontSize: 28 }}>
            {CATEGORIES.map((c, i) => (
              <div key={c} style={{ display: "flex", alignItems: "center" }}>
                <div style={{ width: 16, height: 16, borderRadius: 8, background: C.rings[i], marginRight: 12 }} />
                <span style={{ color: C.text2 }}>{LABELS[c]}</span>
                <span style={{ marginLeft: 12, fontWeight: 600 }}>{saved.review.breakdown[c] ?? "—"}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex" }} />
        )}
      </div>
    ),
    { ...imageSize, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}

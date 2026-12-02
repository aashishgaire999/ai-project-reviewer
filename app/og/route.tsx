import { reviewImage } from "@/components/review-image";

// Preview image for a review page: /og?key=repo:owner/name
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!/^(repo|site):/.test(key)) return new Response("Missing key", { status: 400 });
  return reviewImage(key);
}

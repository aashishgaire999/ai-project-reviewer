import { reviewMetadata, SavedReviewPage } from "@/components/saved-review-page";
import { siteKeyFromPath } from "@/lib/paths";

type Props = { params: Promise<{ path: string[] }> };

export async function generateMetadata({ params }: Props) {
  const { path } = await params;
  return reviewMetadata(siteKeyFromPath(path));
}

export default async function SiteReviewPage({ params }: Props) {
  const { path } = await params;
  return <SavedReviewPage subjectKey={siteKeyFromPath(path)} />;
}

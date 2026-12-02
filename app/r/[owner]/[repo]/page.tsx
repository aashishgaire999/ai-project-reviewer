import { reviewMetadata, SavedReviewPage } from "@/components/saved-review-page";
import { repoKeyFromPath } from "@/lib/paths";

type Props = { params: Promise<{ owner: string; repo: string }> };

export async function generateMetadata({ params }: Props) {
  const { owner, repo } = await params;
  return reviewMetadata(repoKeyFromPath(owner, repo));
}

export default async function RepoReviewPage({ params }: Props) {
  const { owner, repo } = await params;
  return <SavedReviewPage subjectKey={repoKeyFromPath(owner, repo)} />;
}

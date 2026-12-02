import { cache } from "react";
import { sharedPipeline } from "./redis";
import { createStore } from "./store";
import type { SavedReview } from "./review-types";

const redis = sharedPipeline();
const store = redis ? createStore(redis) : null;

// True when reviews are stored, so they can be shared and get their own page.
export const storeEnabled = Boolean(store);

// One read per request, shared by a page, its metadata and its image.
// null means the review does not exist. If the store can't be read, this
// throws, so the page shows an error to retry instead of a false "not found".
export const getSavedReview = cache(async (key: string): Promise<SavedReview | null> => {
  if (!store) return null;
  try {
    return await store.get(key);
  } catch (e) {
    console.error("Reading a saved review failed", String(e).slice(0, 200));
    throw new Error("The review store could not be reached");
  }
});

export async function getBoard(limit = 12) {
  if (!store) return [];
  return store.board(limit).catch((e) => {
    console.error("Reading the board failed", String(e).slice(0, 200));
    return [];
  });
}

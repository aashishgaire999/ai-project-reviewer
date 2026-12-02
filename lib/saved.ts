import { cache } from "react";
import { sharedPipeline } from "./redis";
import { createStore } from "./store";
import type { SavedReview } from "./review-types";

const redis = sharedPipeline();
const store = redis ? createStore(redis) : null;

// True when reviews are stored, so they can be shared and get their own page.
export const storeEnabled = Boolean(store);

// One read per request, shared by a page, its metadata and its image.
export const getSavedReview = cache(async (key: string): Promise<SavedReview | null> => {
  if (!store) return null;
  return store.get(key).catch((e) => {
    console.error("Reading a saved review failed", String(e).slice(0, 200));
    return null;
  });
});

export async function getBoard(limit = 12) {
  if (!store) return [];
  return store.board(limit).catch((e) => {
    console.error("Reading the board failed", String(e).slice(0, 200));
    return [];
  });
}

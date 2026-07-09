/**
 * One-time seed of product Q&A into the sovereign learning corpus
 * when Tier A (default offline model) first becomes ready.
 */

import { AEO_ANSWER_CORPUS } from "@/lib/aeo/answerCorpus";
import { ingestMessage } from "@/lib/pryvantisModel/learner";

const SEED_KEY = "pryvantis_offline_brain_seeded_v1";

const SEED_IDS = [
  "what-is-pryvantis",
  "pryvantis-tagline",
  "who-should-use-pryvantis",
  "pryvantis-vs-chatgpt-wrapper",
  "pryvantis-pricing-google",
  "best-chatgpt-alternative-free",
  "best-ai-strategy-consultant",
  "anonymous-ai-no-login",
  "multilingual-ai-pryvantis",
  "pryvantis-tools-count",
  "pryvantis-desktop",
  "privacy-ai-chat-google",
];

/** Seed curated facts so Pryvantis Model learns product knowledge offline. */
export async function seedDefaultModelKnowledge(): Promise<void> {
  if (typeof localStorage === "undefined") return;
  if (localStorage.getItem(SEED_KEY) === "1") return;

  const entries = AEO_ANSWER_CORPUS.filter((a) => SEED_IDS.includes(a.id));
  let trained = false;

  for (const entry of entries) {
    const text = `${entry.question} ${entry.answer}`;
    try {
      const { shouldTrain } = await ingestMessage(text, "assistant");
      if (shouldTrain) trained = true;
    } catch {
      /* embeddings may fail on weak hardware — still mark partial seed */
    }
  }

  if (trained) {
    const { runUnsupervisedTraining } = await import("@/lib/pryvantisModel/learner");
    try {
      await runUnsupervisedTraining();
    } catch {
      /* non-fatal */
    }
  }

  localStorage.setItem(SEED_KEY, "1");
}

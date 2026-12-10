import { z } from "zod";

export const appWordListSchema = z
  .object({
    terms: z
      .array(
        z.object({
          preferred: z.string().min(1).max(100).describe("The term the app uses, for example \"Price list\"."),
          synonyms: z
            .array(z.string().min(1).max(100))
            .min(1)
            .max(50)
            .describe("Words the app does not use for that concept, for example [\"rate card\", \"tariff\"]."),
        }),
      )
      .max(500)
      .default([])
      .describe("One entry per concept the app names."),
    properNouns: z
      .array(z.string().min(1).max(100))
      .max(500)
      .default([])
      .describe("Optional. The app's own name and product names. The check keeps their capital letters."),
  })
  .describe("The app word list. It lives in the app repo, never in Polish.");

export type AppWordList = z.infer<typeof appWordListSchema>;

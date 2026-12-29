import { z } from "zod";

export const languageSchema = z.enum(["es", "en"]);

export type Language = z.infer<typeof languageSchema>;

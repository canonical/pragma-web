import { z } from "zod";

/** The rules a page and its action share, for the action form fixtures. */
export const contactSchema = z.object({
  name: z.string(),
  email: z.email("Enter a valid email"),
});

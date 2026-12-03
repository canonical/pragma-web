import { fail } from "@sveltejs/kit";
import {
  readContact,
  validateContact,
} from "../../../../domains/contact/validateContact.js";
import type { Actions } from "./$types";

/**
 * Validates the contact form with the rules the page checks before posting,
 * and answers with the values, and the errors when it is invalid. With
 * JavaScript the page posts here in place once its own check passes; without
 * it the browser posts here and the page redisplays the answer.
 */
export const actions: Actions = {
  default: async ({ request }) => {
    const values = readContact(await request.formData());
    const errors = validateContact(values);

    if (Object.keys(errors).length > 0) {
      return fail(400, { values, errors });
    }

    return { values };
  },
};

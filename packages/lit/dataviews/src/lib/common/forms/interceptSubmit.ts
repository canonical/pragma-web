/**
 * Cancel a form's own submission: it is the page's before scripts run, and
 * never after, when every edit applies as it is made.
 *
 * @param event - The form's `submit`.
 */
export default function interceptSubmit(event: Event): void {
  event.preventDefault();
}

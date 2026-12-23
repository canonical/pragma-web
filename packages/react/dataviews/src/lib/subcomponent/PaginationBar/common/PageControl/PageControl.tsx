import { isPlainClick } from "@canonical/dataviews-core/bindings";
import { Icon } from "@canonical/react-ds-global";
import type { ReactElement } from "react";
import { IconButtonStandIn } from "../../../../common/IconButtonStandIn/index.js";
import type { PageControlProps } from "./types.js";
import "@canonical/styles-dataviews/subcomponent/PaginationBar/common/PageControl/styles.css";

const componentCssClassName = "ds page-control";

/**
 * One way to another page: a link where the page is reachable, an icon
 * button otherwise.
 *
 * A link renders through the consumer's router link where one is given, and
 * a button with no destination is hidden until scripting is enabled.
 */
export default function PageControl({
  label,
  icon,
  className,
  destination,
  reachable,
  onNavigate,
  LinkComponent,
  ...rest
}: PageControlProps): ReactElement {
  if (reachable && destination !== null) {
    const linkClassName = [componentCssClassName, className]
      .filter(Boolean)
      .join(" ");
    // The icon names the link: the shared link contract carries no
    // attribute for a name, and the name from content reaches every router.
    const content = (
      <span className="icon">
        <Icon icon={icon} aria-label={label} />
      </span>
    );
    if (LinkComponent === "a") {
      return (
        <a
          {...rest}
          className={linkClassName}
          href={destination}
          onClick={(event) => {
            if (isPlainClick(event)) {
              event.preventDefault();
              onNavigate();
            }
          }}
        >
          {content}
        </a>
      );
    }
    return (
      <LinkComponent
        href={destination}
        className={linkClassName}
        aria-current={rest["aria-current"]}
      >
        {content}
      </LinkComponent>
    );
  }
  return (
    <IconButtonStandIn
      {...rest}
      type="button"
      importance="tertiary"
      icon={icon}
      className={[destination === null && "scripted", className]
        .filter(Boolean)
        .join(" ")}
      aria-label={label}
      disabled={!reachable}
      onClick={onNavigate}
    />
  );
}

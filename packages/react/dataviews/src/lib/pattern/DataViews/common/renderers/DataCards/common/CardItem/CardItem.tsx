import { Card } from "@canonical/react-ds-global";
import { CheckboxInput } from "@canonical/react-ds-global-form";
import { memo, type ReactElement, useContext, useId } from "react";
import {
  DataLabelsContext,
  MessagesContext,
} from "../../../../../../../common/index.js";
import { useDataViewsValue } from "../../../../../../../hooks/index.js";
import {
  readFieldName,
  spellFieldValue,
} from "../../../../../../../utils/index.js";
import { FieldValue } from "../FieldValue/index.js";
import type { CardItemProps } from "./types.js";

const componentCssClassName = "data-card";

/**
 * One record as the design system's card: the title field heads it and names
 * it, beside the record's selection checkbox, and the other fields are listed
 * beneath, each under its heading. A list item of the cards' list.
 *
 * Memoised: every prop it takes is held at a stable reference by the cards,
 * so a card re-renders for its own selection, for a name that changed, and
 * for a field list that changed, and for nothing else.
 *
 * @implements ds:global.component.card
 */
const CardItem = <TRow extends object>({
  provider,
  readApplicability,
  channels,
  title,
  details,
  selectable,
  nameRecord,
  className,
  ...rest
}: CardItemProps<TRow>): ReactElement => {
  const messages = useContext(MessagesContext);
  const names = useContext(DataLabelsContext);
  const selected = useDataViewsValue(channels.selected);
  // The name the caller gives the record, read from the record channel as
  // the name itself: a record replaced without changing what it is called
  // re-renders no card. The selector mints its value, which the channel hook
  // allows only because a name is a string: React compares the reads by
  // identity, and equal strings are identical.
  const named = useDataViewsValue(channels.record, {
    select: (record) => nameRecord(record, channels.id),
  });
  const titleField = readFieldName(title);
  const titleChannel = channels.fields[titleField];
  if (titleChannel === undefined) {
    // The scopes observe every field the cards show, the title's included.
    throw new Error(`no channel observes the field "${titleField}"`);
  }
  // A title the record's type does not carry names nothing.
  const applies = useDataViewsValue(channels.record, {
    select: (record) => readApplicability(titleField, record) === "applies",
  });
  const titleValue = useDataViewsValue(titleChannel);
  // Spelled as the title shows it, an option by its label.
  const spelled = spellFieldValue(titleField, titleValue, names);
  const titleId = useId();
  // Blank is no name at all: a label or a title holding empty text, or
  // none, leaves the card named by its identity rather than by nothing.
  const shown = applies && spelled !== null && spelled.trim() !== "";
  const titled = shown ? spelled : channels.id;
  const name =
    named === null ? titled : named.trim() === "" ? channels.id : named;
  return (
    <Card
      {...rest}
      role="listitem"
      // Named by the title it shows wherever that title is text, so a reader
      // hears the words on screen; by the caller's label where it gave one,
      // and by the record's identity where the title shows no text.
      {...(named === null && shown
        ? { "aria-labelledby": titleId }
        : { "aria-label": name })}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <Card.Header className="header">
        {selectable ? (
          <CheckboxInput
            checked={selected}
            aria-label={messages.selectRow(name)}
            onChange={() => {
              provider.store.visit.selection.toggle(channels.id);
            }}
          />
        ) : null}
        <span id={titleId} className="title">
          <FieldValue
            provider={provider}
            channels={channels}
            field={title}
            readApplicability={readApplicability}
          />
        </span>
      </Card.Header>
      {details.length === 0 ? null : (
        <Card.Content className="content">
          <dl className="fields">
            {details.map((field) => (
              <div key={field.id} className="field">
                <dt>{field.header}</dt>
                <dd>
                  <FieldValue
                    provider={provider}
                    channels={channels}
                    field={field}
                    readApplicability={readApplicability}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </Card.Content>
      )}
    </Card>
  );
};

export default memo(CardItem) as typeof CardItem;

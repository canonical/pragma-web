import readOwnerValue from "./readOwnerValue.js";
import type {
  FieldArray,
  FieldArrayItem,
  FormOwner,
  FormValues,
  Path,
} from "./types.js";

/**
 * Binds a list of repeated fields to the array at `name` in an owner, as
 * react-hook-form's `useFieldArray`. `items` gives each item a key that stays
 * with it across `move` and `remove`, for a keyed `{#each}`; the fields inside
 * are named by index:
 *
 * ```svelte
 * {#each contacts.items as item, index (item.key)}
 *   <Field inputType="email" name={`contacts.${index}.email`} label="Email" />
 * {/each}
 * ```
 *
 * Every change writes the whole array through `owner.setValue`, so the
 * owner's validation mode applies to it. A change made elsewhere, such as a
 * `reset`, keeps the keys of the items still in place and adds keys for new
 * ones.
 * @note Pure: the returned binding holds only its items' keys.
 */
export default function bindFieldArray<
  Values extends FormValues,
  Name extends Path<Values>,
>(
  owner: FormOwner<Values>,
  name: Name,
): FieldArray<FieldArrayItem<Values, Name>> {
  type Item = FieldArrayItem<Values, Name>;
  const keys: string[] = [];
  let nextKey = 0;

  /** Reads the array, and matches the keys to its length. */
  function readItems(): Item[] {
    const current: unknown = readOwnerValue(owner, name);
    const items = Array.isArray(current) ? (current as Item[]) : [];
    keys.length = Math.min(keys.length, items.length);
    while (keys.length < items.length) keys.push(String(nextKey++));
    return items;
  }

  /** Writes the array through the owner. */
  function write(items: Item[]): void {
    owner.setValue(name, items as never);
  }

  return {
    get items() {
      return readItems().map((value, index) => ({
        key: keys.at(index) as string,
        value,
      }));
    },
    append(value) {
      write([...readItems(), value]);
    },
    remove(index) {
      const items = readItems();
      keys.splice(index, 1);
      write(items.filter((_, at) => at !== index));
    },
    move(from, to) {
      const items = [...readItems()];
      const [item] = items.splice(from, 1);
      const [key] = keys.splice(from, 1);
      items.splice(to, 0, item as Item);
      keys.splice(to, 0, key as string);
      write(items);
    },
    replace(values) {
      keys.length = 0;
      write([...values]);
    },
  };
}

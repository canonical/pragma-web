/** Story fixtures for the combobox hook. */

export type Fruit = {
  readonly id: string;
  readonly name: string;
  readonly disabled?: boolean;
};

export type FruitGroup = {
  readonly label: string;
  readonly fruits: readonly Fruit[];
};

export const fruitGroups: readonly FruitGroup[] = [
  {
    label: "Berries",
    fruits: [
      { id: "blackberry", name: "Blackberry" },
      { id: "blueberry", name: "Blueberry" },
      { id: "strawberry", name: "Strawberry" },
    ],
  },
  {
    label: "Citrus",
    fruits: [
      { id: "grapefruit", name: "Grapefruit", disabled: true },
      { id: "lemon", name: "Lemon" },
      { id: "orange", name: "Orange" },
    ],
  },
];

export const fruits: readonly Fruit[] = fruitGroups.flatMap(
  (group) => group.fruits,
);

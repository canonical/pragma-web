/** The arguments of `useIconSymbol`: the name of the icon. */
export type UseIconSymbolProps = [icon: string];

/** The symbol an icon instance draws, and whether it stamps it. */
export type UseIconSymbolResult = {
  /** The id of the `<symbol>` the instance's `<use>` references. */
  symbolId: string;
  /** Whether the instance stamps the `<symbol>` itself. */
  isLeader: boolean;
};

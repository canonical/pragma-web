/**
 * The pages whose markup a server sends is compared with what React's sends:
 * one for each story without scripts at an address, by the query it stands on.
 */
export const goldenPages = {
  /** A composed table and its pagination, on the second page of three. */
  pagination: "page=2&size=5",
  /** Every kind of filter, each with a restriction. */
  filters:
    "name__notContains=db&owner__isSet=false&memory__gte=8+GiB&tags=ex-gpu&tags__isAny__1=ex-nvme",
  /** The bar with its chips, its disclosure of filters and its narrow sheet. */
  queryBar: "status=deployed&memory__gte=8192&memory__lte=65536&q=web",
};

/** The name of one such page. */
export type GoldenPage = keyof typeof goldenPages;

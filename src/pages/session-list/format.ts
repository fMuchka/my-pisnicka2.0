/** Picks the Czech plural form: 1 → one, 2–4 → few, else many. */
const plural = (count: number, one: string, few: string, many: string) => {
  if (count === 1) return one;
  if (count >= 2 && count <= 4) return few;
  return many;
};

export const formatClosedSessionCount = (count: number) =>
  `${count} ${plural(count, 'uzavřenou relaci', 'uzavřené relace', 'uzavřených relací')}`;

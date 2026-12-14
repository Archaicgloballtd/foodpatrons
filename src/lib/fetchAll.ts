// The database answers at most 1,000 rows per request, so a list of every
// restaurant has to be read in pages.
const PAGE = 1000;

/**
 * Reads every row of a query. `page` must build the query afresh each time,
 * in a stable order (end with .order("id")), and apply .range(from, to).
 */
export async function fetchAll<T, E>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: E | null }>,
): Promise<{ data: T[] | null; error: E | null }> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) return { data: null, error };
    all.push(...(data ?? []));
    if (!data || data.length < PAGE) return { data: all, error: null };
  }
}

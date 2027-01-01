import { fail } from '../shared/errors';
import { secret } from '../shared/secrets';
import type { Workspace } from '../workspace/workspace';

/**
 * Reads event `maxResults`, which Google limits to 1–2500. Defaults to 250.
 *
 * @throws {@link ApiError} 400 for a value outside the range.
 */
export function maxResults(url: URL) {
  return pageSize(url, 250, 2500);
}

function pageSize(url: URL, defaultSize: number, limit: number) {
  const raw = url.searchParams.get('maxResults');
  if (raw === null) return defaultSize;
  if (!/^\d+$/.test(raw) || +raw < 1 || +raw > limit)
    fail(`maxResults must be between 1 and ${limit}.`);
  return +raw;
}

/**
 * Pages `calendarList.list` with 100 entries by default and at most 250.
 *
 * A page token works only with the same query and the same workspace
 * revision, because the rows are recomputed for every page.
 *
 * @returns The page's `items` and, when more rows remain, `nextPageToken`.
 * @throws {@link ApiError} 410 `invalidPageToken` for an unknown or stale token.
 */
export function paging<T>(workspace: Workspace, url: URL, rows: T[]) {
  const size = pageSize(url, 100, 250);
  const keyUrl = new URL(url);
  keyUrl.searchParams.delete('pageToken');
  keyUrl.searchParams.sort();
  const key = keyUrl.pathname + keyUrl.search;
  let offset = 0;
  const token = url.searchParams.get('pageToken');
  if (token) {
    const page = workspace.pages.get(token);
    if (!page || page.key !== key || page.revision !== workspace.revision)
      fail('Invalid or stale page token.', 410, 'invalidPageToken');
    offset = page.offset;
  }
  let nextPageToken: string | undefined;
  if (offset + size < rows.length) {
    nextPageToken = secret();
    if (workspace.pages.size > 1000) workspace.pages.clear();
    workspace.pages.set(nextPageToken, {
      key,
      revision: workspace.revision,
      offset: offset + size,
    });
  }
  return {
    items: rows.slice(offset, offset + size),
    ...(nextPageToken ? { nextPageToken } : {}),
  };
}

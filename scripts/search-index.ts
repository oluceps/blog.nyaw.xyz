import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import matter from 'gray-matter';
import {
  MeiliSearch, MeiliSearchApiError, MeiliSearchRequestTimeOutError, type EnqueuedTaskPromise,
} from 'meilisearch';
import { allPosts } from '../.content-collections/generated/index.js';

const postsDir = join(import.meta.dirname, '../src/routes/(post)');

type IndexedPost = { id: string; path: string };

async function waitForSuccess(request: EnqueuedTaskPromise) {
  const task = await request.waitTask({ timeout: 30_000, interval: 500 });
  if (task.status !== 'succeeded') {
    throw new Error(`Task ${task.uid} ${task.status}: ${task.error?.code ?? task.type}`);
  }
}

async function syncSearch() {
  const apiKey = process.env.MS_KEY;
  if (!apiKey) throw new Error('MS_KEY is not set');
  if (!allPosts.length) throw new Error('No posts to index');

  const client = new MeiliSearch({ host: 'https://ms.nyaw.xyz', apiKey, timeout: 15_000 });
  const index = client.index('blog');
  const existing: IndexedPost[] = [];
  for (;;) {
    const page = await index.getDocuments<IndexedPost>({
      fields: ['id', 'path'], limit: 1000, offset: existing.length,
    });
    existing.push(...page.results);
    if (existing.length >= page.total) break;
  }

  // Preserve existing IDs. New posts get a repeatable, Meilisearch-safe ID on retries.
  const ids = new Map(existing.map(({ path, id }) => [path, id]));
  const documents = await Promise.all(allPosts.map(async entry => {
    const { _meta, chars: _chars, minutes: _minutes, updated: _updated, ...rest } = entry;
    const path = _meta.path;
    const source = await readFile(join(postsDir, _meta.filePath), 'utf8');
    return {
      ...rest,
      id: ids.get(path) ?? Buffer.from(path).toString('base64url'),
      path,
      content: matter(source).content,
    };
  }));

  // An accepted upload can still fail asynchronously. Never clear the live index.
  await waitForSuccess(index.addDocuments(documents));
  const current = new Set(documents.map(doc => doc.id));
  const stale = existing.map(doc => doc.id).filter(id => !current.has(id));
  if (stale.length) await waitForSuccess(index.deleteDocuments(stale));
  console.log(`Search index synced: ${documents.length} posts, ${stale.length} removed.`);
}

await syncSearch().catch((error: unknown) => {
  // SDK errors may contain the Authorization header in their request details.
  let reason = error instanceof Error ? error.message : 'Unknown error';
  if (error instanceof MeiliSearchApiError) {
    reason = `HTTP ${error.response.status} ${error.cause?.code ?? ''}`;
  } else if (error instanceof Error && error.cause instanceof MeiliSearchRequestTimeOutError) {
    reason = error.cause.message;
  }
  if (process.argv.includes('--best-effort')) {
    console.warn(`Search sync failed: ${reason}. Continuing build. Retry with pnpm search:sync.`);
  } else {
    console.error(`Search sync failed: ${reason}`);
    process.exitCode = 1;
  }
});

/**
 * Read-only: query one knowledge base with the production hybrid retrieval
 * (the same search the agent uses) and print the excerpts as JSON lines.
 *
 *   pnpm prod run scripts/knowledge-query.ts --base 7 --queries "q1|q2" [--top 6]
 */
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    base: { type: 'string' },
    queries: { type: 'string' },
    top: { type: 'string', default: '6' },
  },
});
if (!values.base || !/^\d+$/.test(values.base))
  throw new Error('--base attend un identifiant numérique');
if (!values.queries) throw new Error('--queries attend des questions séparées par |');

process.env.PAYLOAD_DB_PUSH = '0';
process.env.PAYLOAD_RUN_JOBS_IN_PROCESS = '0';
process.env.MASTRA_DISABLE_INIT = '1';
const [vector, retrieval, lexical, ingest] = await Promise.all([
  import('../src/lib/sources/knowledgeVector'),
  import('../src/lib/sources/knowledgeRetrieval'),
  import('../src/lib/sources/knowledgeLexical'),
  import('../src/jobs/knowledgeIngestRunner'),
]);

const vectorStore = vector.knowledgeVectorStore();
const deps = {
  vectorStore,
  lexicalStore: lexical.createKnowledgeLexicalStore(vectorStore),
  embedQuery: vector.embedKnowledgeQuery,
};
const source = {
  knowledgeBaseId: Number(values.base),
  indexName: ingest.knowledgeIndexName(values.base),
};
let exitCode = 0;
try {
  for (const query of values.queries
    .split('|')
    .map((q) => q.trim())
    .filter(Boolean)) {
    const items = await retrieval.retrieveKnowledgeEvidence({
      source,
      query,
      topK: Number(values.top),
      deps,
    });
    for (const { text, documentTitle, chunkIndex, headingPath, score } of items) {
      console.log(
        JSON.stringify({
          query,
          documentTitle,
          chunkIndex,
          headingPath,
          score,
          text,
        }),
      );
    }
  }
} catch (error) {
  console.error(error);
  exitCode = 1;
} finally {
  await vectorStore.disconnect?.();
}
process.exit(exitCode);

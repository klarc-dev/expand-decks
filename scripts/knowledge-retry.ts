/**
 * Requeue knowledge documents whose indexing failed, for one base or for all.
 * Same effect as the admin "Relancer l'indexation" button, in bulk.
 *
 *   pnpm prod run scripts/knowledge-retry.ts                  # dry run, every base
 *   pnpm prod run scripts/knowledge-retry.ts --base 7         # dry run, one base
 *   pnpm prod run scripts/knowledge-retry.ts --base 7 --apply
 *
 * Only queues: the workers run the ingestion. Embedding must never run in this
 * process, which shares the web container's memory limit.
 */
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: { base: { type: 'string' }, apply: { type: 'boolean', default: false } },
});
if (values.base !== undefined && !/^\d+$/.test(values.base)) {
  throw new Error(`--base attend un identifiant numérique (reçu ${values.base})`);
}

process.env.PAYLOAD_DB_PUSH = '0';
process.env.PAYLOAD_RUN_JOBS_IN_PROCESS = '0';
process.env.MASTRA_DISABLE_INIT = '1';
const [{ getPayload }, { default: config }, { closeScriptPayload }, { CTX }, { INDEXING_STATUS }] =
  await Promise.all([
    import('payload'),
    import('../src/payload.config'),
    import('./lib/payloadScript'),
    import('../src/lib/context'),
    import('../src/lib/status'),
  ]);
const { KNOWLEDGE_INGEST_TASK } = await import('../src/jobs/knowledgeIngest');
const payload = await getPayload({ config, disableOnInit: true, cron: false });
let exitCode = 0;

try {
  const failed = await payload.find({
    collection: 'knowledge-documents',
    where: {
      and: [
        { indexingStatus: { equals: INDEXING_STATUS.failed } },
        ...(values.base ? [{ knowledgeBase: { equals: Number(values.base) } }] : []),
      ],
    },
    limit: 500,
    depth: 0,
    sort: 'id',
    overrideAccess: true,
  });
  for (const document of failed.docs) {
    if (values.apply) {
      // Queue first: if the status patch fails the document stays `failed` and
      // retryable, and the per-document superseding key absorbs a duplicate.
      await payload.jobs.queue({
        task: KNOWLEDGE_INGEST_TASK,
        input: { documentId: String(document.id) },
      });
      await payload.update({
        collection: 'knowledge-documents',
        id: document.id,
        data: { indexingStatus: INDEXING_STATUS.pending, errorMessage: '' },
        overrideAccess: true,
        context: { [CTX.skipIngestQueue]: true, [CTX.trustedKnowledgeLifecycle]: true },
      });
    }
    console.log(
      `${values.apply ? 'Relancé' : 'À relancer'} #${document.id} ${document.filename} : ${document.errorMessage ?? ''}`,
    );
  }
  console.log(`${failed.docs.length} document(s) en échec${values.apply ? ' remis en file' : ''}.`);
} catch (error) {
  console.error(error);
  exitCode = 1;
} finally {
  await closeScriptPayload(payload);
}
process.exit(exitCode);

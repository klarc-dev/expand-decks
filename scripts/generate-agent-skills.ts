import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isAuthoringField, requiresAuthoringInput } from '../src/authoring/payloadSchema';
import { ALL_SPECS } from '../src/blocks/spec';
import type { Field } from 'payload';
import { z } from 'zod';
import { emitPayloadBlock } from '../src/blocks/spec/emit/emitPayloadBlock';
import { aiSchemaOf, type BlockSpec } from '../src/blocks/spec/dsl';
import { emitPromptSection, promptMetaOf } from '../src/blocks/spec/emit/emitPromptSection';
import {
  DOCUMENT_TEMPLATES,
  documentStructuralRulesPrompt,
  specsForDocumentTemplate,
} from '../src/documents/templates';
import {
  GATHER_INSTRUCTIONS,
  RESEARCH_INSTRUCTIONS,
  STRUCTURE_RESEARCH_INSTRUCTIONS,
  VISUAL_INSTRUCTIONS,
  DECK_PHASE_CONTRACTS,
  buildStructureInstructions,
  buildWriterInstructions,
} from '../src/agents/prompts/phases';
import { generateAuthoringContract, renderAuthoringTools } from './generate-authoring-contract';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUTS = {
  skill: path.join(ROOT, '.agents/skills/slides/SKILL.md'),
  schema: path.join(ROOT, '.agents/skills/slides/references/schema.md'),
  capabilities: path.join(ROOT, '.agents/skills/slides/references/capabilities.md'),
  catalogue: path.join(ROOT, '.agents/skills/slides/references/layout-prompts.md'),
  mastra: path.join(ROOT, '.agents/skills/slides/references/mastra-prompts.md'),
  tools: path.join(ROOT, '.agents/skills/slides/references/lobehub-tools.md'),
  openapi: path.join(ROOT, 'mcp-adapter/openapi.json'),
};

// Read the emitted admin fields (factories may expand) and the actual draft schema
// independently: nested Payload-only selections must not be advertised as AI input.
type DraftShape = {
  properties?: Record<string, DraftShape>;
  items?: DraftShape;
  maxLength?: number;
};
function authorFields(spec: BlockSpec) {
  const draft: DraftShape = spec.aiDraftable
    ? (z.toJSONSchema(aiSchemaOf(spec), { io: 'input' }) as DraftShape)
    : {};
  function walk(
    fields: Field[],
    shape: DraftShape | undefined,
    prefix = '',
  ): Array<{ path: string; field: Field; ai: boolean; maxLength?: number }> {
    return fields.flatMap((field) => {
      if (!isAuthoringField(field)) return [];
      const path = prefix + field.name;
      const input = shape?.properties?.[field.name];
      return [
        { path, field, ai: Boolean(input), maxLength: input?.maxLength },
        ...('fields' in field
          ? walk(
              field.fields,
              field.type === 'array' ? input?.items : input,
              path + (field.type === 'array' ? '[].' : '.'),
            )
          : []),
      ];
    });
  }
  return walk(emitPayloadBlock(spec).fields, draft);
}

function fieldLines({
  path,
  field,
  ai,
  maxLength,
}: ReturnType<typeof authorFields>[number]): string[] {
  const description =
    field.admin && 'description' in field.admin ? field.admin.description : undefined;
  const length =
    ('maxLength' in field && field.maxLength) || field.custom?.maxVisibleLength || maxLength;
  return [
    '- `' + path + '` (' + field.type + (ai ? ', draft + Payload)' : ', Payload only)'),
    requiresAuthoringInput(field) && '  - Required on create (or when adding a nested row)',
    'relationTo' in field && '  - Target collection: `' + String(field.relationTo) + '`',
    field.type === 'array' && '  - Rows: ' + (field.minRows ?? 0) + '–' + (field.maxRows ?? '∞'),
    length && '  - Maximum visible length: ' + length,
    'options' in field &&
      '  - Options: ' + field.options.map((o) => (typeof o === 'string' ? o : o.value)).join(', '),
    typeof description === 'string' && '  - Admin guidance: ' + description,
  ].filter((line): line is string => typeof line === 'string');
}

function renderCapabilities(): string {
  const rows = ALL_SPECS.map((spec) => {
    const roles = Object.entries(spec.layout?.fields ?? {})
      .filter(([, role]) => !role.startsWith('heading.'))
      .map(([field, role]) => field + ' (' + role + ')');
    const manual = authorFields(spec)
      .filter((f) => !f.ai)
      .map(({ path, field }) => path + ('relationTo' in field ? ' → ' + field.relationTo : ''));
    const label = promptMetaOf(spec)?.summary ?? spec.labels.singular;
    const link = `[${spec.blockType}](schema.md#${spec.blockType.toLowerCase()})`;
    const native = [...roles, ...(spec.footnotes ? ['footnotes (citations)'] : [])];
    return `| ${link} | ${label} | ${native.join(', ')} | ${manual.join(', ') || 'None'} |`;
  });
  return [
    '<!-- GENERATED FILE. Run pnpm generate:agent-skills. Do not edit manually. -->',
    '# Layout capability finder',
    '',
    'Choose by intent, then follow the layout link for field paths, options, limits, relationship targets and admin guidance. Check the template allowlist in [schema](schema.md#document-templates).',
    '',
    '| Layout | Use for | Native field (semantic role) | Set outside the AI draft |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    'Payload-only means the draft schema does not supply that path. Resolve real records or slide IDs after parsing the draft, preserve existing selections on edits, then validate the saved/rendered shape. A name or page number pasted into prose is not a relationship.',
    '',
  ].join('\n');
}

function blockSection(spec: BlockSpec): string {
  const meta = promptMetaOf(spec);
  const contract = spec.layout;
  return [
    `### \`${spec.blockType}\``,
    `- AI draftable: **${spec.aiDraftable ? 'yes' : 'no'}**`,
    `- Payload label: ${spec.labels.singular}`,
    contract ? `- Layout kind: \`${contract.kind}\`` : '',
    contract?.required?.length
      ? `- Required semantic roles: ${contract.required.map((role) => `\`${role}\``).join(', ')}`
      : '',
    contract?.capacities
      ? `- Collection capacities: ${Object.entries(contract.capacities)
          .map(([role, max]) => `${role} ≤ ${max}`)
          .join(', ')}`
      : '',
    contract?.supportsCitations ? '- Supports citations: yes' : '',
    contract?.media
      ? `- Media: ${contract.media.aspectRatio ?? 'unspecified'}; placements: ${contract.media.placements.join(', ')}`
      : '',
    meta ? `- Prompt summary: ${meta.summary}` : '',
    '',
    '**Fields:**',
    ...authorFields(spec).flatMap(fieldLines),
  ]
    .filter(Boolean)
    .join('\n');
}

function templateSection(template: (typeof DOCUMENT_TEMPLATES)[number]): string {
  const layouts = specsForDocumentTemplate(template).map((spec) => spec.blockType);
  return [
    `### ${template.label} (\`${template.id}\`)`,
    `- Canvas: ${template.canvas.width} × ${template.canvas.height} (${template.canvas.aspectRatio})`,
    `- Pages: ${template.pageCount.min}–${template.pageCount.max ?? 'unbounded'} authored; agent target ${template.agent.pageCount.min}–${template.agent.pageCount.max}`,
    `- Allowed layouts: ${layouts.map((layout) => `\`${layout}\``).join(', ')}`,
    `- Chrome: footer ${template.chrome.footer ? 'yes' : 'no'}, logo ${template.chrome.logo ? 'yes' : 'no'}, page numbers ${template.chrome.pageNumbers ? 'yes' : 'no'}`,
    `- Guidance: ${template.agent.guidance}`,
    '',
    '```text',
    documentStructuralRulesPrompt(template),
    '```',
  ].join('\n');
}

function renderSchemaReference(): string {
  return `<!-- GENERATED FILE. Run pnpm generate:agent-skills. Do not edit manually. -->
# Deck schema reference

This reference uses the same writable Payload block fields as the generated \`create_deck\` and \`manage_deck_slides\` input schemas, with draft and layout annotations. The live tool's published input schema is authoritative for the request envelope.

## Authoring invariants

- Block fields, Payload metadata, AI draftability, visible-text limits, prompt prose, semantic roles, and layout capacities come from the block-spec DSL.
- Use the exact \`blockType\` values below. Do not invent use-case-specific layouts or fields.
- Fields marked **Payload only** are set through the connector like any other field and may be required. Only the native AI draft leaves them empty.
- \`footnotes\` are generated as shared fields only for specs with citations enabled.

## Document templates

${DOCUMENT_TEMPLATES.map(templateSection).join('\n\n')}

## Layout blocks

${ALL_SPECS.map(blockSection).join('\n\n')}
`;
}

function renderPromptCatalogue(): string {
  const metas = ALL_SPECS.flatMap((spec) => {
    const meta = promptMetaOf(spec);
    return meta ? [meta] : [];
  });
  return `<!-- GENERATED FILE. Run pnpm generate:agent-skills. Do not edit manually. -->
# Runtime layout prompt catalogue

The following catalogue is emitted from the same \`PromptMeta\` records used by the in-app structure prompt. It is schema knowledge, not a replacement for the full Mastra workflow.

${metas.map(emitPromptSection).join('\n\n')}
`;
}

function renderMastraPrompts(): string {
  const template = DOCUMENT_TEMPLATES[0];
  const digest = (prompt: string) => createHash('sha256').update(prompt).digest('hex').slice(0, 12);
  const writerRows = ALL_SPECS.filter((spec) => spec.aiDraftable)
    .map(
      (spec) =>
        `| \`${spec.blockType}\` | \`writer:${spec.blockType}\` | \`${digest(buildWriterInstructions(spec.blockType, template))}\` |`,
    )
    .join('\n');
  const phaseSections = DECK_PHASE_CONTRACTS.map((phase, index) =>
    [
      `### ${index + 1}. ${phase.label}`,
      `- Runtime owner: \`${phase.runtimeOwner}\``,
      `- Prompt sources: ${phase.promptSources.map((source) => `\`${source}\``).join(', ')}`,
      `- Input: ${phase.input}`,
      `- Output: ${phase.output}`,
      '- Invariants:',
      ...phase.invariants.map((item) => `  - ${item}`),
      '- Review questions:',
      ...phase.reviewQuestions.map((item) => `  - ${item}`),
    ].join('\n'),
  ).join('\n\n');
  return `<!-- GENERATED FILE. Run pnpm generate:agent-skills. Do not edit manually. -->
# Mastra workflow contract

This is an actionable reference to the in-app Mastra deck workflow. It intentionally does **not** copy the full prompt text. The runtime prompt source remains authoritative; this file exposes each phase's purpose, contract, review questions, and a short fingerprint so drift is detectable.

Manual slide work can use these contracts as a review checklist, but it does not execute the workflow or gain its grounding, validation, repair, and visual-scoring behavior automatically.

## Workflow route

\`brief → gather → structure → per-slide writer → rubric validation → optional visual scoring → assemble\`

## Phase contracts

${phaseSections}

| Layout | Runtime job | Prompt fingerprint |
| --- | --- | --- |
${writerRows}

## Prompt drift fingerprints

These fingerprints make changes to the underlying prompts visible without copying large prompt bodies into the skill:

- Gather: \`${digest(GATHER_INSTRUCTIONS)}\`
- Research: \`${digest(RESEARCH_INSTRUCTIONS)}\`
- Structure: \`${digest(buildStructureInstructions(template))}\`
- Visual: \`${digest(VISUAL_INSTRUCTIONS)}\`

Writer fingerprints are listed in the layout table above.
`;
}

function renderSlidesSkill(): string {
  return `---
name: slides
description: Create, edit, build and export Slides decks through the Slides connector tools. Use when the user asks for a presentation, deck, slides, carousel, report or sales sheet, or wants an existing one changed or exported.
---

# Slides

Every action goes through the tools of the **Slides** connector, listed with their rules in the [tool reference](references/lobehub-tools.md). The connector is the only route to Slides: when its tools are missing or refuse access, tell the user and stop.

## Workflow

1. **Load the tools.** If the Slides tools are not in your tool list, activate the connector named \`slides\`. Done when \`list_decks\` answers.
2. **Find the deck.** For an existing deck, call \`list_decks\`, then \`get_deck\` and \`get_deck_slides\`. Done when you hold the deck ID and its slide \`revision\`, or know the deck is new.
3. **Write the slides.** Choose the template and one layout per slide with the [capability finder](references/capabilities.md). Take exact field names, required fields and limits from the [schema](references/schema.md), and the writing guidance of each layout from the [layout catalogue](references/layout-prompts.md). Bind people, media and navigation to their native fields. Done when every slide is a typed block with every required field set and every text within its limit.
4. **Save.** For a new deck, send one \`create_deck\` call with \`title\` and all \`slides\`. For an existing deck, send one \`manage_deck_slides\` call per slide (\`insert\`, \`update\` or \`move\`) with the latest \`revision\` as \`expectedRevision\`, and \`update_deck\` for the title, language and settings. Done when every call returned the saved deck or slide. After a refusal, correct the field it names and send again. After an unknown outcome, read the deck before sending anything again.
5. **Build and deliver.** Every save queues the native build. Call \`get_deck_outputs\` until \`status\` is \`success\` or \`failed\`. Done when the user has the deck ID, the status and every export link, or the failure reason. They open the links in a browser signed in to Slides.

## Other requests

- **AI draft from a brief or sources**: \`get_draft_sources\`, \`create_deck\` with empty \`slides\`, \`start_deck_draft\`, then \`get_deck_draft\` until the run ends. It spends model budget, so ask first. [What the draft does and how to review it](references/mastra-prompts.md).
- **One slide**: \`preview_slide\` to check it before saving, \`manage_slide_layout\` to change its layout, \`revise_slide\` to rewrite it with AI.
- **Images and files**: \`list_media\` to reuse an asset, \`upload_media\` to add one.
- **Grounding documents**: the knowledge base tools.
- **Brand and fonts**: \`list_brands\`, \`create_brand\` (admin only), \`list_fonts\`, \`update_brand\`.
- **Deletion**: the deletion tools return a confirmation link. Give it to the human, who confirms in Slides.

## Content rules

- Benefits describe outcomes, not mechanisms.
- Titles are concise plain text without ending punctuation or Markdown.
- Use the exact facts supplied by the brief or sources. Do not invent case-specific facts, dates, figures, citations, or URLs.
- Use \`table\` for multi-criterion comparisons, \`timeline\` for ordered phases, and \`mermaid\` for relationships or flows that a list cannot explain.
- Write each slide as visual structure that explains itself, with the outcome for the decision-maker before the mechanism.
- For Mermaid, fully label nodes, put a verb on every edge and use \`<br/>\` for line breaks.
`;
}

export const GENERATED_FILES: Record<string, string> = {
  [OUTPUTS.skill]: renderSlidesSkill(),
  [OUTPUTS.schema]: renderSchemaReference(),
  [OUTPUTS.capabilities]: renderCapabilities(),
  [OUTPUTS.catalogue]: renderPromptCatalogue(),
  [OUTPUTS.mastra]: renderMastraPrompts(),
  [OUTPUTS.tools]: renderAuthoringTools(),
  [OUTPUTS.openapi]: `${JSON.stringify(generateAuthoringContract(), null, 2)}\n`,
};

async function main() {
  const check = process.argv.includes('--check');
  for (const [filePath, content] of Object.entries(GENERATED_FILES)) {
    if (check) {
      let current = '';
      try {
        current = await readFile(filePath, 'utf8');
      } catch {
        throw new Error(`Missing generated output: ${path.relative(ROOT, filePath)}`);
      }
      if (current !== content)
        throw new Error(`Generated output is stale: ${path.relative(ROOT, filePath)}`);
      continue;
    }
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, content);
  }
  console.log(
    `${check ? 'Checked' : 'Generated'} ${Object.keys(GENERATED_FILES).length} deck authoring outputs.`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) await main();

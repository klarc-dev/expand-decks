---
name: slides
description: Create, edit, build and export Slides decks through the Slides connector tools. Use when the user asks for a presentation, deck, slides, carousel, report or sales sheet, or wants an existing one changed or exported.
---

# Slides

Every action goes through the tools of the **Slides** connector, listed with their rules in the [tool reference](references/lobehub-tools.md). The connector is the only route to Slides: when its tools are missing or refuse access, tell the user and stop.

## Workflow

1. **Load the tools.** If the Slides tools are not in your tool list, activate the connector named `slides`. Done when `list_decks` answers.
2. **Find the deck.** For an existing deck, call `list_decks`, then `get_deck` and `get_deck_slides`. Done when you hold the deck ID and its slide `revision`, or know the deck is new.
3. **Write the slides.** Choose the template and one layout per slide with the [capability finder](references/capabilities.md). Take exact field names, required fields and limits from the [schema](references/schema.md), and the writing guidance of each layout from the [layout catalogue](references/layout-prompts.md). Bind people, media and navigation to their native fields. Done when every slide is a typed block with every required field set and every text within its limit.
4. **Save.** For a new deck, send one `create_deck` call with `title` and all `slides`. For an existing deck, send one `manage_deck_slides` call per slide (`insert`, `update` or `move`) with the latest `revision` as `expectedRevision`, and `update_deck` for the title, language and settings. Done when every call returned the saved deck or slide. After a refusal, correct the field it names and send again. After an unknown outcome, read the deck before sending anything again.
5. **Build and deliver.** Every save queues the native build. Call `get_deck_outputs` until `status` is `success` or `failed`. Done when the user has the deck ID, the status and every export link, or the failure reason. They open the links in a browser signed in to Slides.

## Other requests

- **AI draft from a brief or sources**: `get_draft_sources`, `create_deck` with empty `slides`, `start_deck_draft`, then `get_deck_draft` until the run ends. It spends model budget, so ask first. [What the draft does and how to review it](references/mastra-prompts.md).
- **One slide**: `preview_slide` to check it before saving, `manage_slide_layout` to change its layout, `revise_slide` to rewrite it with AI.
- **Images and files**: `list_media` to reuse an asset, `upload_media` to add one.
- **Grounding documents**: the knowledge base tools.
- **Brand and fonts**: `list_brands`, `create_brand` (admin only), `list_fonts`, `update_brand`.
- **Deletion**: the deletion tools return a confirmation link. Give it to the human, who confirms in Slides.

## Content rules

- Benefits describe outcomes, not mechanisms.
- Titles are concise plain text without ending punctuation or Markdown.
- Use the exact facts supplied by the brief or sources. Do not invent case-specific facts, dates, figures, citations, or URLs.
- Use `table` for multi-criterion comparisons, `timeline` for ordered phases, and `mermaid` for relationships or flows that a list cannot explain.
- Write each slide as visual structure that explains itself, with the outcome for the decision-maker before the mechanism.
- For Mermaid, fully label nodes, put a verb on every edge and use `<br/>` for line breaks.

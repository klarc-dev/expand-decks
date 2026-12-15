import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getPayload } from 'payload';

import { COLLECTIONS } from '../../src/lib/collections';
import config from '../../src/payload.config';

const E2E_AUTHOR_AUTH_FILE = resolve('test-results/.auth/author.json');
const E2E_FIXTURES_FILE = resolve('test-results/.auth/fixtures.json');

type Fixtures = { slideCrudPresentationId: string };

async function fixtures(): Promise<Fixtures> {
  return JSON.parse(await readFile(E2E_FIXTURES_FILE, 'utf8')) as Fixtures;
}

/**
 * Add a section and open it. A new row is rendered collapsed, and it appears a
 * moment after the block is picked: an "Afficher tout" clicked before the row
 * exists expands nothing and leaves the fields hidden, so the expand is retried
 * until the row's fields are visible.
 */
async function addSection(page: Page, index: number) {
  await page.getByRole('button', { name: /(?:add|ajouter) slide/i }).click();
  await page.getByText('Section', { exact: true }).click();
  await expect(async () => {
    await page.getByRole('button', { name: 'Afficher tout', exact: true }).click();
    await expect(page.locator(`input[name="slides.${index}.number"]`)).toBeVisible({
      timeout: 1_000,
    });
  }).toPass({ timeout: 20_000 });
}

test.describe('Payload slide-block authoring UI', () => {
  test.use({ storageState: E2E_AUTHOR_AUTH_FILE });

  test('author adds, edits, and saves a section slide through the block editor', async ({
    page,
  }) => {
    // Three saves through the dev server's admin: the last one was still in
    // flight when the default 30s budget ran out on CI.
    test.setTimeout(120_000);
    const data = await fixtures();
    const presentationId = data.slideCrudPresentationId;
    // Start from an empty deck so a retry does not inherit the slides a
    // previous, interrupted attempt already saved.
    const payload = await getPayload({ config });
    await payload.update({
      collection: COLLECTIONS.presentations,
      id: presentationId,
      data: { slides: [] },
      overrideAccess: true,
      context: { skipBuildQueue: true },
    });
    await page.goto(`/admin/collections/presentations/${presentationId}`);

    await addSection(page, 0);

    const number = page.locator('input[name="slides.0.number"]');
    const title = page.locator('input[name="slides.0.title"]');
    await expect(number).toBeVisible();
    await expect(title).toBeVisible();
    await number.fill('01');
    await title.fill('E2E UI Section');

    const firstSave = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/presentations/${presentationId}`) &&
        response.request().method() === 'PATCH' &&
        response.status() === 200,
    );
    await page.getByRole('button', { name: /^(Save|Sauvegarder)$/ }).click();
    await firstSave;

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[name="slides.0.number"]')).toHaveValue('01');
    await expect(page.locator('input[name="slides.0.title"]')).toHaveValue('E2E UI Section');

    await addSection(page, 1);
    await page.locator('input[name="slides.1.number"]').fill('02');
    await page.locator('input[name="slides.1.title"]').fill('E2E UI Section Second');
    await page.getByRole('button', { name: /^(Save|Sauvegarder)$/ }).click();
    await expect(page.getByText(/successfully|succès|mise à jour/i).first()).toBeVisible();

    await page.locator('input[name="slides.0.title"]').fill('E2E UI Section Updated');
    const updated = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/presentations/${presentationId}`) &&
        response.request().method() === 'PATCH' &&
        response.status() === 200,
    );
    await page.getByRole('button', { name: /^(Save|Sauvegarder)$/ }).click();
    await updated;

    const stored = await page.evaluate(async (id) => {
      const response = await fetch(`/api/presentations/${id}?depth=0`);
      return { body: await response.json(), status: response.status };
    }, presentationId);
    expect(stored.status).toBe(200);
    expect(stored.body.slides).toHaveLength(2);
    expect(stored.body.slides[0]).toMatchObject({
      blockType: 'section',
      number: '01',
      title: 'E2E UI Section Updated',
    });
    expect(stored.body.slides[1]).toMatchObject({
      blockType: 'section',
      number: '02',
      title: 'E2E UI Section Second',
    });
  });
});

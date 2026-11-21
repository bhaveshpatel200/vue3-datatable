import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * Renders each scenario with v3 (from npm) and v4 (from source), does the same clicks on both, and
 * compares the screenshots. The v3 screenshot is the baseline, written fresh on every run.
 */

type Action = (page: Page) => Promise<void>;

interface Case {
    readonly name: string;
    readonly scenario: string;
    readonly action?: Action;
    readonly viewport?: { width: number; height: number };
}

const clickRowCheckboxes =
    (count: number): Action =>
    async (page) => {
        const boxes = page.locator('tbody input[type="checkbox"]');
        for (let index = 0; index < count; index += 1) await boxes.nth(index).click({ force: true });
    };

const CASES: readonly Case[] = [
    { name: 'default', scenario: 'default' },
    { name: 'plain', scenario: 'plain' },
    { name: 'bordered', scenario: 'bordered' },
    { name: 'compact', scenario: 'compact' },
    { name: 'all-skins', scenario: 'all-skins' },
    { name: 'sortable', scenario: 'sortable' },
    { name: 'filters', scenario: 'filters' },
    {
        name: 'filter-menu-open',
        scenario: 'filters',
        action: async (page) => {
            await page.locator('.bh-filter > button').nth(1).click();
        },
    },
    { name: 'checkbox-none', scenario: 'checkbox' },
    { name: 'checkbox-some', scenario: 'checkbox', action: clickRowCheckboxes(2) },
    {
        name: 'checkbox-all',
        scenario: 'checkbox',
        action: async (page) => {
            await page.locator('thead input[type="checkbox"]').click({ force: true });
        },
    },
    {
        name: 'sticky-scrolled',
        scenario: 'sticky',
        viewport: { width: 700, height: 700 },
        action: async (page) => {
            await page.locator('.bh-table-responsive').evaluate((element) => {
                element.scrollLeft = 150;
                element.scrollTop = 120;
            });
        },
    },
    { name: 'footer', scenario: 'footer' },
    { name: 'loading-empty', scenario: 'loading-empty' },
    { name: 'loading-rows', scenario: 'loading-rows' },
    { name: 'empty', scenario: 'empty' },
    { name: 'middle-page', scenario: 'middle-page' },
    { name: 'last-page', scenario: 'last-page' },
    { name: 'no-pagination', scenario: 'no-pagination' },
    {
        name: 'page-size-20',
        scenario: 'default',
        action: async (page) => {
            await page.locator('.bh-pagesize').selectOption('20');
        },
    },
    {
        name: 'next-page-clicked',
        scenario: 'default',
        action: async (page) => {
            await page.locator('.bh-page-item').nth(3).click();
        },
    },
];

async function capture(page: Page, version: 'v3' | 'v4', item: Case): Promise<Buffer> {
    await page.setViewportSize(item.viewport ?? { width: 1280, height: 900 });
    await page.goto(`/compare/${version}.html?s=${item.scenario}`);
    await page.locator('.bh-datatable').waitFor();
    await item.action?.(page);
    await page.evaluate(() => {
        // Freeze the loader's SVG animation and take focus and hover away, so both versions are captured in the same state.
        for (const svg of document.querySelectorAll('svg')) {
            svg.pauseAnimations();
            svg.setCurrentTime(0);
        }
        (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.mouse.move(0, 0);
    return page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
}

for (const item of CASES) {
    test(item.name, async ({ page }, testInfo) => {
        const baseline = await capture(page, 'v3', item);
        const path = testInfo.snapshotPath(`${item.name}.png`);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, baseline);
        const actual = await capture(page, 'v4', item);
        expect(actual).toMatchSnapshot(`${item.name}.png`);
    });
}

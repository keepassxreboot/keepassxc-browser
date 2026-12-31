import { test, expect } from '@playwright/test';

test('Test wrapper stays active when a page marks it inert', async ({ page }) => {
    await page.setContent('<!DOCTYPE html><html><body></body></html>');
    await page.addScriptTag({ path: 'keepassxc-browser/content/ui.js' });
    await page.addScriptTag({
        content: `
            window.__wrapperInertTest = (async () => {
                const wrapper = document.createElement('div');
                wrapper.style.all = 'unset';
                wrapper.setAttribute('inert', '');
                document.body.append(wrapper);

                kpxcUI.observeWrapper(wrapper);
                const clearedImmediately = !wrapper.hasAttribute('inert') && wrapper.inert === false;

                wrapper.setAttribute('inert', '');
                await new Promise((resolve) => setTimeout(resolve, 0));
                const clearedAfterMutation = !wrapper.hasAttribute('inert') && wrapper.inert === false;

                const other = document.createElement('div');
                other.setAttribute('inert', '');
                document.body.append(other);
                await new Promise((resolve) => setTimeout(resolve, 0));

                wrapper.style.display = 'none';
                await new Promise((resolve) => setTimeout(resolve, 0));

                return {
                    clearedImmediately,
                    clearedAfterMutation,
                    otherStaysInert: other.hasAttribute('inert'),
                    cssText: wrapper.style.cssText
                };
            })();
        `
    });

    const result = await page.evaluate(() => (window as unknown as {
        __wrapperInertTest: Promise<{
            clearedImmediately: boolean;
            clearedAfterMutation: boolean;
            otherStaysInert: boolean;
            cssText: string;
        }>;
    }).__wrapperInertTest);

    expect(result.clearedImmediately).toBe(true);
    expect(result.clearedAfterMutation).toBe(true);
    expect(result.otherStaysInert).toBe(true);
    expect(result.cssText).toBe('all: unset;');
});

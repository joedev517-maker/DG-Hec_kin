import { test, expect } from '@playwright/test';

const PAGES = ['/', '/a-propos', '/parcours', '/vision', '/realisations', '/actualites', '/agenda', '/discours', '/galerie', '/contact', '/confidentialite'];

test.describe('routes publiques', () => {
  for (const path of PAGES) {
    test(`${path} répond et possède un h1`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
    });
  }

  test('détail existant : 200 ; inexistant : vraie page 404', async ({ page }) => {
    expect((await page.goto('/actualites/article-de-test'))?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Article de test');
    const res = await page.goto('/actualites/inexistant');
    expect(res?.status()).toBe(404);
    await expect(page.getByText('Cette page est introuvable')).toBeVisible();
  });

  test('pas de défilement horizontal', async ({ page }) => {
    for (const path of ['/', '/a-propos', '/parcours', '/galerie', '/contact']) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
  });

  test('lien d’évitement et navigation au clavier', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused();
  });
});

test.describe('menu mobile', () => {
  test.skip(({ isMobile }) => !isMobile, 'mobile uniquement');
  test('ouverture, navigation, fermeture avec Échap', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /ouvrir/i }).click();
    await expect(page.locator('#nav-mobile')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav-mobile')).toBeHidden();
  });
});

test('security headers présents', async ({ request }) => {
  const res = await request.get('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
});

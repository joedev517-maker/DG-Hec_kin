import { test, expect } from '@playwright/test';

async function fill(page: import('@playwright/test').Page, email = 'jean@example.cd') {
  await page.getByLabel(/Nom complet/).fill('Jean Mukendi');
  await page.getByLabel(/Adresse e-mail/).fill(email);
  await page.getByLabel(/Objet/).fill('Demande de rendez-vous');
  await page.getByLabel(/Message \*/).fill('Bonjour, je souhaite solliciter un entretien avec le Directeur général.');
}

test.describe('formulaire de contact', () => {
  test('champs vides : erreurs affichées, aucun envoi', async ({ page }) => {
    let called = false;
    await page.route('**/api/contact', (r) => { called = true; r.abort(); });
    await page.goto('/contact');
    await page.getByRole('button', { name: /Envoyer le message/ }).click();
    await expect(page.getByText(/indiquer votre nom complet/)).toBeVisible();
    expect(called).toBe(false);
  });

  test('envoi réussi (après le délai anti-robot) et confirmation', async ({ page }) => {
    await page.goto('/contact');
    await fill(page);
    await page.waitForTimeout(3200); // délai minimal anti-robot
    await page.getByRole('button', { name: /Envoyer le message/ }).click();
    await expect(page.getByText('Message bien reçu.')).toBeVisible();
  });

  test('limite d’envoi atteinte : message d’erreur lisible', async ({ page }) => {
    await page.goto('/contact');
    await fill(page, 'limit@test.cd');
    await page.waitForTimeout(3200);
    await page.getByRole('button', { name: /Envoyer le message/ }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText(/Limite d’envoi/);
  });

  test('le champ leurre n’est pas atteignable au clavier', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('#website')).toHaveAttribute('tabindex', '-1');
  });
});

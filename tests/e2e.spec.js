import { test, expect } from '@playwright/test';

test('parcours principal GestÉtu en ligne et hors ligne', async ({ page, context }) => {
  await page.goto('/');

  // 8 étudiants initiaux
  const cartes = page.locator('#liste > li');
  await expect(cartes).toHaveCount(8);

  // Ajout de GL3-005 Nkouka Josué
  await page.click('.onglets a[href="#/ajout"]');
  await page.fill('#matricule', 'GL3-005');
  await page.fill('#nom', 'Nkouka');
  await page.fill('#prenom', 'Josué');
  await page.selectOption('#filiere', 'GL');
  await page.click('#formulaire button[type="submit"]');

  await expect(cartes).toHaveCount(9);

  // Recherche insensible à la casse
  await page.fill('#recherche', 'nkouka');
  await expect(cartes).toHaveCount(1);

  // Attendre que le Service Worker soit prêt
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  // Mode hors ligne et rechargement
  await context.setOffline(true);
  await page.reload();

  await expect(page.locator('#liste > li')).toHaveCount(9);
  await expect(page.locator('#reseau')).toHaveText('Hors ligne');
});

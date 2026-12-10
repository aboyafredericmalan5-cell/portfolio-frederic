import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const NAME = 'MALAN ABOYA FRÉDÉRIC';
const EMAIL = 'aboyafredericmalan5@gmail.com';
const PHONE = '0768083321';

test('portfolio personnalisé : contenu, filtres, thème et vrai PDF', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: `${NAME}.` })).toBeVisible();
  await expect(page).toHaveTitle(`Portfolio — ${NAME}`);
  await expect(page.locator('.hero-role')).toHaveCount(0);
  await expect(page.locator('#contact')).toContainText(EMAIL);
  await expect(page.locator('#contact').getByRole('link', { name: PHONE })).toHaveAttribute('href', `tel:${PHONE}`);
  await expect(page.locator('footer').getByRole('link', { name: PHONE })).toHaveAttribute('href', `tel:${PHONE}`);
  await expect(page.locator('.offline-banner')).toHaveCount(0);
  await expect(page.locator('.project-card')).toHaveCount(0);
  await expect(page.locator('#projets')).toContainText('Les projets seront bientôt présentés');
  await expect(page.locator('#formation')).toContainText('bientôt présentées');
  await expect(page.locator('body')).not.toContainText('API REST E-commerce');
  await expect(page.locator('body')).not.toContainText('Formation / École');

  await page.locator('#competences').getByRole('button', { name: 'Backend', exact: true }).click();
  await expect(page.locator('.skill-card').filter({ hasText: 'Python' })).toBeVisible();
  await expect(page.locator('.skill-card').filter({ hasText: 'React' })).toHaveCount(0);
  await expect(page.locator('#competences')).not.toContainText('%');

  const search = page.getByRole('searchbox', { name: 'Rechercher un projet' });
  await search.fill('introuvable');
  await expect(page.locator('#projets .empty-state')).toContainText('Les projets seront bientôt présentés');
  await search.fill('portfolio');
  await expect(page.locator('.project-card')).toHaveCount(0);

  await page.getByRole('button', { name: 'Basculer le thème' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Basculer le thème' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger mon CV (.pdf)' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('CV-MALAN-ABOYA-FREDERIC.pdf');
  expect((await readFile(await file.path())).subarray(0, 5).toString()).toBe('%PDF-');
  expect(errors).toEqual([]);
});

test('navigation et confidentialité adaptées au mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: `${NAME}.` })).toBeVisible();
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await expect(page.getByRole('link', { name: 'Projets', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Projets', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('link', { name: 'Confidentialité', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Politique de confidentialité' })).toBeVisible();
  await expect(page.locator('main')).toContainText(EMAIL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('link', { name: 'Retour au portfolio' }).click();
  await expect(page.getByRole('heading', { name: `${NAME}.` })).toBeVisible();
});

test('pages légales accessibles, informations honnêtes et retour au site', async ({ page }) => {
  await page.goto('/mentions-legales');
  await expect(page.getByRole('heading', { name: 'Mentions légales' })).toBeVisible();
  await expect(page.locator('main')).toContainText(NAME);
  await expect(page.locator('main')).toContainText(EMAIL);
  await expect(page.locator('main')).toContainText('coordonnées de l’hébergeur doivent être renseignées');
  await page.getByRole('link', { name: 'politique de confidentialité', exact: false }).first().click();
  await expect(page.getByRole('heading', { name: 'Politique de confidentialité' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Les messages sont conservés jusqu’à leur suppression');
  await page.getByRole('button', { name: 'Basculer le thème' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('contact conservé sans prétendre que le SMTP est configuré', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#contact');
  await contact.getByLabel('Nom *').fill('Visiteur E2E');
  await contact.getByLabel('Email *').fill('visiteur@e2e.test');
  await contact.getByLabel('Objet').fill('Bonjour');
  await contact.getByLabel('Message *').fill('Un message de test isolé.');
  const reply = page.waitForResponse((response) => response.url().endsWith('/api/messages') && response.request().method() === 'POST');
  await contact.getByRole('button', { name: 'Envoyer le message' }).click();
  const response = await reply;
  expect(response.status()).toBe(201);
  expect((await response.json()).notification_sent).toBe(false);
  await expect(contact.locator('.alert-warning')).toContainText('message est enregistré');
  await expect(contact.locator('.alert-warning')).toContainText('écrivez');
  await expect(contact.getByLabel('Message *')).toHaveValue('');
  await expect(contact.getByRole('link', { name: EMAIL })).toHaveAttribute('href', `mailto:${EMAIL}`);
});

test('bouton WhatsApp flottant présent sur toutes les pages', async ({ page }) => {
  for (const path of ['/', '/mentions-legales', '/confidentialite']) {
    await page.goto(path);
    const link = page.getByRole('link', { name: 'Contacter MALAN ABOYA FRÉDÉRIC sur WhatsApp' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\/225759268945\?text=/);
    await expect(link).toHaveAttribute('target', '_blank');
  }

  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/');
  const box = await page.locator('.whatsapp-button').boundingBox();
  expect(box).not.toBeNull();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test('une panne du formulaire conserve les données et propose l’email direct', async ({ page }) => {
  await page.goto('/');
  await page.route('**/api/messages', (route) => route.abort());
  const contact = page.locator('#contact');
  await contact.getByLabel('Nom *').fill('Visiteur');
  await contact.getByLabel('Email *').fill('visiteur@example.test');
  await contact.getByLabel('Message *').fill('Texte à conserver');
  await contact.getByRole('button', { name: 'Envoyer le message' }).click();
  await expect(contact.getByRole('alert')).toContainText(EMAIL);
  await expect(contact.getByLabel('Message *')).toHaveValue('Texte à conserver');
});

test('le contenu de secours utilise la même identité et aucun faux projet', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('.offline-banner')).toContainText('copie locale');
  await expect(page.getByRole('heading', { name: `${NAME}.` })).toBeVisible();
  await expect(page.locator('#contact')).toContainText(EMAIL);
  await expect(page.locator('#contact').getByRole('link', { name: PHONE })).toHaveAttribute('href', `tel:${PHONE}`);
  await expect(page.locator('.project-card')).toHaveCount(0);
  await expect(page.locator('#formation')).toContainText('bientôt présentées');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger mon CV (.pdf)' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

test('administration supprimée, y compris avec un ancien jeton', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('admin_token', 'ancien-jeton'));
  for (const path of ['/admin', '/admin/login']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.admin-layout')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: `${NAME}.` })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('admin_token'))).toBeNull();
  }
  expect((await page.request.post('/api/auth/login', { data: {} })).status()).toBe(404);
  expect((await page.request.get('/api/messages', { headers: { Authorization: 'Bearer ancien-jeton' } })).status()).toBe(405);
  expect((await page.request.post('/api/projects', { data: { title: 'Interdit' } })).status()).toBe(405);
});

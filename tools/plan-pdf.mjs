// Prints docs/architectural-plan.html to an A2 landscape PDF using the installed Edge/Chrome.
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chrome/Edge found - set CHROME_PATH');
const html = fileURLToPath(new URL('../docs/architectural-plan.html', import.meta.url));
const out = fileURLToPath(new URL('../docs/architectural-plan.pdf', import.meta.url));
const browser = await puppeteer.launch({ executablePath, headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(html).href, { waitUntil: 'load' });
await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
await browser.close();
console.log('docs/architectural-plan.pdf written');

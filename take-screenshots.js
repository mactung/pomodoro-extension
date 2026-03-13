import puppeteer from 'puppeteer';
import { exec } from 'child_process';
import path from 'path';

const outDir = './store-assets';

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log('Starting preview server...');
  const server = exec('npm run preview');
  await delay(3000); // wait for server to start

  console.log('Launching browser...');
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  // Set exactly 1280x800
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });

  console.log('Navigating to http://localhost:4173');
  await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });
  await delay(1000);

  // 1. Main Timer
  await page.screenshot({ path: `${outDir}/screenshot-1-main-timer.png` });
  console.log('Saved screenshot-1');

  // 2. Report Modal
  await page.evaluate(() => {
    const navItems = document.querySelectorAll('.nav-item');
    if (navItems.length > 0) navItems[0].click(); // Report
  });
  await delay(500);
  await page.screenshot({ path: `${outDir}/screenshot-2-report.png` });
  console.log('Saved screenshot-2');
  
  // Close report modal
  await page.evaluate(() => {
    const closeBtn = document.querySelector('.close-btn');
    if (closeBtn) closeBtn.click();
  });
  await delay(500);

  // 3. Focus Sounds
  await page.screenshot({ path: `${outDir}/screenshot-3-focus-sounds.png` });
  console.log('Saved screenshot-3');

  // 4. Blocker
  await page.evaluate(() => {
    const blockSection = document.querySelector('.card:last-child');
    if (blockSection) blockSection.scrollIntoView();
  });
  await delay(500);
  await page.screenshot({ path: `${outDir}/screenshot-4-blocker.png` });
  console.log('Saved screenshot-4');

  // 5. Themes
  // Toggle Theme
  await page.evaluate(() => {
    const navItems = document.querySelectorAll('.nav-item');
    if (navItems.length > 1) navItems[1].click(); // Theme toggle
  });
  await delay(500);
  await page.screenshot({ path: `${outDir}/screenshot-5-themes.png` });
  console.log('Saved screenshot-5');

  await browser.close();
  server.kill();
  console.log('Done!');
}

run().catch(console.error);

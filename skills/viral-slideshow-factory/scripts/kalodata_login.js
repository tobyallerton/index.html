// Logs into Kalodata with an emailed code (no password needed) and keeps the session in the saved profile.
// Usage (cloud: through run-chrome.sh): run-chrome.sh kalodata_login.js [--shot /tmp/k.png]
// Email comes from KALODATA_EMAIL, falling back to SOCIAL1_EMAIL.
// Prints NEEDS_CODE, then waits up to 10 minutes for the code in ~/.tiktok-shop-slideshows/kalodata_code.txt.
// Ends with LOGGED_IN, ALREADY_LOGGED_IN, or FAILED: <reason>.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { openProfile, arg, sleep } = require('./lib');

const HOME = process.env.SLIDESHOW_HOME || path.join(os.homedir(), '.tiktok-shop-slideshows');
const CODE = path.join(HOME, 'kalodata_code.txt');

(async () => {
  const email = process.env.KALODATA_EMAIL || process.env.SOCIAL1_EMAIL;
  if (!email) { console.log('FAILED: set KALODATA_EMAIL (or SOCIAL1_EMAIL)'); process.exit(2); }
  const shot = arg('shot', '');
  const { ctx, page } = await openProfile('kalodata');
  try {
    await page.goto('https://www.kalodata.com/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(10000);
    if (!/\/login/.test(page.url())) { console.log('ALREADY_LOGGED_IN: ' + page.url()); return; }
    const codeTab = page.getByText('Log in with code', { exact: true }).first();
    if (await codeTab.isVisible().catch(() => false)) { await codeTab.click(); await sleep(1500); }
    await page.getByPlaceholder('Email').fill(email);
    try { fs.unlinkSync(CODE); } catch {}
    await page.getByText('Send code', { exact: true }).first().click();
    await sleep(4000);
    if (shot) await page.screenshot({ path: shot });
    console.log('NEEDS_CODE: ask the user for the code Kalodata just emailed, then write it to ' + CODE);
    let code = '';
    for (let i = 0; i < 300 && !code; i++) { await sleep(2000); try { code = fs.readFileSync(CODE, 'utf8').trim(); } catch {} }
    if (!code) { console.log('FAILED: no code within 10 minutes'); return; }
    await page.getByPlaceholder('Verification code').fill(code);
    const agree = page.locator('input.ant-checkbox-input').first();
    if (await agree.isVisible().catch(() => false) && !(await agree.isChecked().catch(() => true))) await agree.check().catch(() => {});
    await page.getByRole('button', { name: 'Log in', exact: true }).first().click();
    for (let i = 0; i < 20; i++) { await sleep(1500); if (!/\/login/.test(page.url())) break; }
    if (shot) await page.screenshot({ path: shot });
    if (/\/login/.test(page.url())) {
      const msg = await page.evaluate(() => document.body.innerText.match(/(invalid|incorrect|expired|wrong)[^\n]*/i)?.[0] || 'still on the login page');
      console.log('FAILED: ' + msg);
    } else console.log('LOGGED_IN: ' + page.url());
  } finally { await ctx.close(); }
})().catch(e => { console.log('FAILED: ' + e.message); process.exit(1); });

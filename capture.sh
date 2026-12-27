#!/usr/bin/env bash
set -euo pipefail

CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence directory}"
RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
export CAPTURE_URL CAPTURE_DIR RUNTIME_DIR
run() { /usr/bin/time -p "$@"; }

run mkdir -p "$CAPTURE_DIR"
run node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
let config;
try {
  config = require('node:fs').readFileSync(configPath, 'utf8');
  config = JSON.parse(config);
} catch (error) {
  console.error(`Capture setup defect: ${error.message}`);
  process.exit(1);
}
if (process.platform === 'linux') {
  try { process.env.DISPLAY ||= ':' + require('node:fs').readFileSync(join(runtime, 'display'), 'utf8').trim(); }
  catch (error) { console.error(`Browser display unavailable: ${error.message}`); process.exit(75); }
}
mkdirSync(output, { recursive: true });
let browser;
let exitCode = 0;
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    console.error(`Temporary browser launch failure: ${error.message}`);
    process.exitCode = 75;
  }
  if (browser) {
    for (const [name, width, height, mobile] of [
      ['desktop', 1440, 900, false],
      ['mobile', 390, 844, true]
    ]) {
      let page;
      try {
        page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
      } catch (error) {
        console.error(`Temporary browser page failure (${name}): ${error.message}`);
        exitCode = 75;
        break;
      }
      page.setDefaultTimeout(20000);
      const defects = [];
      page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`));
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).origin === new URL(url).origin) {
          defects.push(`HTTP ${response.status()}: ${response.url()}`);
        }
      });
      try {
        let response;
        try {
          response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
        } catch (error) {
          console.error(`Temporary navigation failure (${name}): ${error.message}`);
          exitCode = 75;
          await page.close().catch(() => {});
          break;
        }
        if (!response?.ok()) {
          const status = response?.status() ?? 0;
          const temporary = !response || [408, 429, 500, 502, 503, 504].includes(status);
          console.error(`Preview returned HTTP ${status} (${name}).`);
          exitCode = temporary ? 75 : 1;
          await page.close().catch(() => {});
          break;
        }
        try {
          await page.waitForFunction(() => {
            const canvas = document.querySelector('#game canvas');
            const hud = document.querySelector('#hud');
            const rect = canvas?.getBoundingClientRect();
            return !!canvas && canvas.width > 0 && canvas.height > 0 && !!rect && rect.width > 0 && rect.height > 0 &&
              !!hud && getComputedStyle(hud).display !== 'none' && document.body.innerText.includes('HORIZON');
          }, { timeout: 20000 });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(1200);
        } catch (error) {
          console.error(`Rendering defect (${name}): ${error.message}`);
          exitCode = 1;
          await page.close().catch(() => {});
          break;
        }
        if (defects.length) {
          console.error(`Rendering defect (${name}): ${defects.join('; ')}`);
          exitCode = 1;
          await page.close().catch(() => {});
          break;
        }
        try {
          await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 });
          console.log(`Captured ${name} at ${width}x${height}: ${join(output, `final-${name}.png`)}`);
        } catch (error) {
          console.error(`Temporary screenshot/browser failure (${name}): ${error.message}`);
          exitCode = 75;
          await page.close().catch(() => {});
          break;
        }
      } finally {
        if (page && !page.isClosed()) await page.close().catch(error => {
          console.error(`Temporary page close failure: ${error.message}`);
          exitCode ||= 75;
        });
      }
      if (exitCode) break;
    }
  }
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Temporary browser close failure: ${error.message}`); exitCode ||= 75; }
  }
}
process.exitCode ||= exitCode;
NODE

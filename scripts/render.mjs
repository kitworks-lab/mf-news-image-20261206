import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { validatePngBuffer } = require('../src/png-validator.ts');
const { ACCENT_HEX, PALETTE, POSTER_DATA } = require('../src/poster-data.ts');
const {
  renderHeroHormuzSvg,
  renderPanelArtwork,
  renderWorldMapSvg,
} = require('../src/poster-svg.ts');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const QA_DIR = path.resolve(REPO_ROOT, '..', 'qa');

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPosterHtml() {
  const heroSvg = renderHeroHormuzSvg(POSTER_DATA.lead.badge);
  const worldMapSvg = renderWorldMapSvg(POSTER_DATA.mapPins);

  const calloutsHtml = POSTER_DATA.flashCallouts
    .map((item) => {
      const color = ACCENT_HEX[item.accent];
      return `
        <article class="callout" data-check="callout-${item.id}">
          <div class="callout-meta">
            <span class="num-badge" style="background:${color}">${item.id}</span>
            <span class="region-tag" style="color:${color}">${escapeHtml(item.region)}</span>
          </div>
          <h3 class="callout-title">${escapeHtml(item.headline)}</h3>
          <p class="callout-summary">${escapeHtml(item.summary)}</p>
        </article>`;
    })
    .join(`
`);

  const panelsHtml = POSTER_DATA.panels
    .map((panel) => {
      const color = ACCENT_HEX[panel.accent];
      const svg = renderPanelArtwork(panel.artworkId);
      return `
        <article class="story-panel" data-check="panel-${panel.id}">
          <div class="panel-accent-bar" style="background:${color}"></div>
          <div class="panel-meta">
            <span class="num-badge" style="background:${color}">${panel.id}</span>
            <span class="region-tag" style="color:${color}">${escapeHtml(panel.region)}</span>
          </div>
          <div class="panel-art">${svg}</div>
          <h3 class="panel-title">${escapeHtml(panel.headline)}</h3>
          <p class="panel-caption">${escapeHtml(panel.caption)}</p>
        </article>`;
    })
    .join(`
`);

  const statsHtml = POSTER_DATA.keyFigures
    .map(
      (fig, idx) => `
      <div class="stat-item" data-check="stat-${idx}">
        <div class="stat-value" style="color:${fig.accent}">${escapeHtml(fig.value)}</div>
        <div class="stat-label">${escapeHtml(fig.label)}</div>
      </div>`,
    )
    .join(`
`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Sunday World Dispatch — 6 December 2026</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 1024px;
      height: 1024px;
      overflow: hidden;
      background: ${PALETTE.paper};
      color: ${PALETTE.ink};
      -webkit-font-smoothing: antialiased;
      text-rendering: geometricPrecision;
    }

    #poster {
      width: 1024px;
      height: 1024px;
      display: flex;
      flex-direction: column;
      background: ${PALETTE.paper};
      position: relative;
      overflow: hidden;
    }

    /* TIER 1: TOP MASTHEAD (104px exact) */
    .masthead {
      height: 104px;
      flex: 0 0 104px;
      display: flex;
      flex-direction: column;
    }

    .masthead-banner {
      height: 76px;
      flex: 0 0 76px;
      background: ${PALETTE.prussian};
      display: flex;
      align-items: stretch;
      justify-content: space-between;
      border-bottom: 2px solid #09172B;
    }

    .masthead-title-wrap {
      flex: 1;
      display: flex;
      align-items: center;
      padding: 0 22px;
      gap: 14px;
    }

    .masthead-ornament {
      width: 6px;
      height: 44px;
      background: ${PALETTE.goldLight};
      flex: 0 0 6px;
    }

    .masthead-title {
      font-family: Georgia, Cambria, 'Times New Roman', serif;
      font-size: 38px;
      font-weight: 700;
      letter-spacing: 0.03em;
      color: ${PALETTE.paper};
      line-height: 1.15;
      white-space: nowrap;
    }

    .date-block {
      width: 318px;
      flex: 0 0 318px;
      background: ${PALETTE.vermilion};
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border-left: 3px solid ${PALETTE.paper};
      padding: 0 12px;
    }

    .date-text {
      font-family: Bahnschrift, 'Segoe UI', Arial, sans-serif;
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 0.03em;
      color: #FFFFFF;
      line-height: 1.05;
      white-space: nowrap;
    }

    .sub-bar {
      height: 28px;
      flex: 0 0 28px;
      background: ${PALETTE.paperDeep};
      border-bottom: 1.5px solid ${PALETTE.prussian};
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: Bahnschrift, 'Segoe UI', Arial, sans-serif;
      font-size: 11.8px;
      font-weight: 700;
      letter-spacing: 0.13em;
      color: ${PALETTE.prussian};
      white-space: nowrap;
    }

    /* TIER 2: UPPER EDITORIAL SPREAD (368px exact) */
    .upper-spread {
      height: 368px;
      flex: 0 0 368px;
      padding: 8px 16px 7px 16px;
      display: grid;
      grid-template-columns: 572px 16px 404px;
      align-items: stretch;
      border-bottom: 2px solid ${PALETTE.prussian};
    }

    .v-divider {
      display: flex;
      justify-content: center;
    }

    .v-divider::after {
      content: '';
      width: 1px;
      height: 100%;
      background: ${PALETTE.rule};
    }

    .lead-feature {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }

    .lead-art {
      width: 572px;
      height: 222px;
      flex: 0 0 222px;
      line-height: 0;
    }

    .lead-art svg {
      display: block;
      width: 572px;
      height: 222px;
    }

    .lead-headline {
      margin-top: 8px;
      font-family: Georgia, Cambria, serif;
      font-size: 25px;
      font-weight: 700;
      line-height: 1.12;
      color: ${PALETTE.prussian};
      letter-spacing: -0.01em;
    }

    .lead-summary {
      margin-top: 6px;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 13.2px;
      font-weight: 500;
      line-height: 1.33;
      color: ${PALETTE.ink};
    }

    .right-column {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }

    .world-map-wrap {
      width: 404px;
      height: 184px;
      flex: 0 0 184px;
      line-height: 0;
    }

    .world-map-wrap svg {
      display: block;
      width: 404px;
      height: 184px;
    }

    .callouts {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      margin-top: 5px;
    }

    .callout {
      padding: 2px 0 2px 0;
      border-top: 1px solid ${PALETTE.rule};
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .callout:first-child {
      border-top: 1.5px solid ${PALETTE.prussian};
      padding-top: 3px;
    }

    .callout-meta, .panel-meta {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .num-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 17px;
      height: 14px;
      font-family: Bahnschrift, 'Segoe UI', Arial, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      color: #FFFFFF;
      flex: 0 0 auto;
    }

    .region-tag {
      font-family: Bahnschrift, 'Segoe UI', Arial, sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      line-height: 1.1;
      white-space: nowrap;
    }

    .callout-title {
      font-family: Georgia, Cambria, serif;
      font-size: 13.5px;
      font-weight: 700;
      line-height: 1.14;
      color: ${PALETTE.prussian};
      white-space: nowrap;
    }

    .callout-summary {
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 10.9px;
      font-weight: 500;
      line-height: 1.2;
      color: ${PALETTE.ink};
      white-space: nowrap;
    }

    /* TIER 3: MIDDLE ILLUSTRATED STORYBOARD GRID (436px exact) */
    .storyboard-section {
      height: 436px;
      flex: 0 0 436px;
      padding: 9px 16px 9px 16px;
      display: grid;
      grid-template-columns: repeat(3, 320px);
      grid-template-rows: repeat(2, 202px);
      column-gap: 16px;
      row-gap: 14px;
      background: ${PALETTE.paper};
      position: relative;
    }

    /* Crisp Swiss editorial column hairlines between the 3 columns */
    .storyboard-section::before,
    .storyboard-section::after {
      content: '';
      position: absolute;
      top: 10px;
      bottom: 10px;
      width: 1px;
      background: ${PALETTE.rule};
      pointer-events: none;
    }

    .storyboard-section::before {
      left: 344px;
    }

    .storyboard-section::after {
      left: 680px;
    }

    .story-panel {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      position: relative;
    }

    /* Thin horizontal divider above row 2 */
    .story-panel:nth-child(n+4)::before {
      content: '';
      position: absolute;
      top: -7px;
      left: 0;
      right: 0;
      height: 1px;
      background: ${PALETTE.rule};
    }

    .panel-accent-bar {
      height: 3px;
      width: 100%;
      flex: 0 0 3px;
      margin-bottom: 4px;
    }

    .panel-meta {
      margin-bottom: 4px;
    }

    .panel-art {
      width: 320px;
      height: 102px;
      flex: 0 0 102px;
      line-height: 0;
      margin-bottom: 5px;
    }

    .panel-art svg {
      display: block;
      width: 320px;
      height: 102px;
    }

    .panel-title {
      font-family: Georgia, Cambria, serif;
      font-size: 17px;
      font-weight: 700;
      line-height: 1.16;
      letter-spacing: -0.015em;
      color: ${PALETTE.prussian};
      margin-bottom: 3px;
      white-space: nowrap;
    }

    .panel-caption {
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 13px;
      font-weight: 500;
      line-height: 1.3;
      color: ${PALETTE.ink};
    }

    /* TIER 4: BOTTOM GLOBAL KEY-FIGURES BAR & COLOPHON (116px exact) */
    .footer-tier {
      height: 116px;
      flex: 0 0 116px;
      display: flex;
      flex-direction: column;
    }

    .stats-strip {
      height: 82px;
      flex: 0 0 82px;
      background: ${PALETTE.prussian};
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      border-top: 3px solid ${PALETTE.vermilion};
    }

    .stat-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 6px 12px;
      border-right: 1px solid rgba(250, 246, 238, 0.2);
      text-align: center;
    }

    .stat-item:last-child {
      border-right: none;
    }

    .stat-value {
      font-family: Bahnschrift, Georgia, serif;
      font-size: 25px;
      font-weight: 700;
      letter-spacing: 0.03em;
      line-height: 1.08;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .stat-label {
      margin-top: 4px;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 12px;
      font-weight: 600;
      color: #E2E8F0;
      line-height: 1.18;
      white-space: nowrap;
    }

    .colophon {
      height: 34px;
      flex: 0 0 34px;
      background: ${PALETTE.paperDeep};
      border-top: 1px solid #C8BDA7;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 14px;
      font-family: Bahnschrift, 'Segoe UI', Arial, sans-serif;
      font-size: 11.4px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: ${PALETTE.prussian};
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <main id="poster">
    <header class="masthead" data-check="masthead">
      <div class="masthead-banner">
        <div class="masthead-title-wrap">
          <div class="masthead-ornament"></div>
          <h1 class="masthead-title">${escapeHtml(POSTER_DATA.mastheadTitle)}</h1>
        </div>
        <div class="date-block" data-check="date-block">
          <div class="date-text">${escapeHtml(POSTER_DATA.dateLabel)}</div>
        </div>
      </div>
      <div class="sub-bar" data-check="sub-bar">${escapeHtml(POSTER_DATA.subBar)}</div>
    </header>

    <section class="upper-spread" data-check="upper-spread">
      <article class="lead-feature" data-check="lead-feature">
        <div class="lead-art">${heroSvg}</div>
        <h2 class="lead-headline">${escapeHtml(POSTER_DATA.lead.headline)}</h2>
        <p class="lead-summary">${escapeHtml(POSTER_DATA.lead.summary)}</p>
      </article>
      <div class="v-divider" aria-hidden="true"></div>
      <div class="right-column" data-check="right-column">
        <div class="world-map-wrap">${worldMapSvg}</div>
        <div class="callouts">
          ${calloutsHtml}
        </div>
      </div>
    </section>

    <section class="storyboard-section" data-check="storyboard">
      ${panelsHtml}
    </section>

    <footer class="footer-tier" data-check="footer-tier">
      <div class="stats-strip">
        ${statsHtml}
      </div>
      <div class="colophon" data-check="colophon">${escapeHtml(POSTER_DATA.colophon)}</div>
    </footer>
  </main>
</body>
</html>`;
}

async function fileExists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function findPlaywrightModule() {
  let dir = REPO_ROOT;
  for (let i = 0; i < 8; i += 1) {
    for (const pkg of ['playwright', 'playwright-core']) {
      const candidate = path.join(dir, 'node_modules', pkg, 'package.json');
      if (await fileExists(candidate)) {
        const req = createRequire(candidate);
        return req(path.join(dir, 'node_modules', pkg));
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error('Could not locate playwright or playwright-core in ancestor node_modules');
}

async function findChromiumExecutable() {
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const pwRoot = path.join(localAppData, 'ms-playwright');
    if (await fileExists(pwRoot)) {
      const entries = await readdir(pwRoot);
      const headlessDirs = entries
        .filter((e) => e.startsWith('chromium_headless_shell-'))
        .sort()
        .reverse();
      for (const dirName of headlessDirs) {
        for (const sub of [
          path.join(pwRoot, dirName, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
          path.join(pwRoot, dirName, 'chrome-win', 'headless_shell.exe'),
        ]) {
          if (await fileExists(sub)) return sub;
        }
      }
      const chromiumDirs = entries
        .filter((e) => e.startsWith('chromium-'))
        .sort()
        .reverse();
      for (const dirName of chromiumDirs) {
        for (const sub of [
          path.join(pwRoot, dirName, 'chrome-win64', 'chrome.exe'),
          path.join(pwRoot, dirName, 'chrome-win', 'chrome.exe'),
        ]) {
          if (await fileExists(sub)) return sub;
        }
      }
    }
  }

  const systemCandidates = [
    path.join('C:', 'Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join('C:', 'Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join('C:', 'Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ];
  for (const candidate of systemCandidates) {
    if (await fileExists(candidate)) return candidate;
  }
  return undefined;
}

async function main() {
  await mkdir(QA_DIR, { recursive: true });
  const htmlPath = path.join(QA_DIR, 'poster.html');
  const html = buildPosterHtml();
  await writeFile(htmlPath, html, 'utf8');

  const pw = await findPlaywrightModule();
  const executablePath = await findChromiumExecutable();

  const browser = await pw.chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 1024 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (url.startsWith('file://') || url.startsWith('data:')) {
        await route.continue();
      } else {
        externalRequests.push(url);
        await route.abort();
      }
    });

    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    const qaReport = await page.evaluate(() => {
      const poster = document.getElementById('poster');
      const posterRect = poster.getBoundingClientRect();

      const overflowIssues = [];
      const clippingIssues = [];
      const textSelectors = [
        '.masthead-title',
        '.date-text',
        '.sub-bar',
        '.lead-headline',
        '.lead-summary',
        '.callout-title',
        '.callout-summary',
        '.region-tag',
        '.panel-title',
        '.panel-caption',
        '.stat-value',
        '.stat-label',
        '.colophon',
      ];

      for (const sel of textSelectors) {
        for (const el of document.querySelectorAll(sel)) {
          const rect = el.getBoundingClientRect();
          const sw = el.scrollWidth;
          const cw = el.clientWidth;
          const sh = el.scrollHeight;
          const ch = el.clientHeight;
          if (sw > cw + 1) {
            overflowIssues.push({
              selector: sel,
              text: el.textContent?.trim().slice(0, 60),
              axis: 'x',
              scroll: sw,
              client: cw,
            });
          }
          if (sh > ch + 1) {
            overflowIssues.push({
              selector: sel,
              text: el.textContent?.trim().slice(0, 60),
              axis: 'y',
              scroll: sh,
              client: ch,
            });
          }
          if (
            rect.left < -0.5 ||
            rect.top < -0.5 ||
            rect.right > 1024.5 ||
            rect.bottom > 1024.5
          ) {
            clippingIssues.push({
              selector: sel,
              text: el.textContent?.trim().slice(0, 60),
              rect: {
                left: Number(rect.left.toFixed(1)),
                top: Number(rect.top.toFixed(1)),
                right: Number(rect.right.toFixed(1)),
                bottom: Number(rect.bottom.toFixed(1)),
              },
            });
          }
        }
      }

      // Check every major container for overflow/clipping
      const containerIssues = [];
      for (const el of document.querySelectorAll('[data-check]')) {
        const name = el.getAttribute('data-check');
        const rect = el.getBoundingClientRect();
        if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
          containerIssues.push({
            name,
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
          });
        }
        if (rect.right > 1024.5 || rect.bottom > 1024.5 || rect.left < -0.5 || rect.top < -0.5) {
          clippingIssues.push({
            selector: `[data-check="${name}"]`,
            rect: {
              left: Number(rect.left.toFixed(1)),
              top: Number(rect.top.toFixed(1)),
              right: Number(rect.right.toFixed(1)),
              bottom: Number(rect.bottom.toFixed(1)),
            },
          });
        }
      }

      // Check sibling overlaps within story panels and callouts
      const overlapIssues = [];
      const checkPair = (label, a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (overlapX > 0.5 && overlapY > 0.5) {
          overlapIssues.push({
            label,
            overlapX: Number(overlapX.toFixed(1)),
            overlapY: Number(overlapY.toFixed(1)),
          });
        }
      };

      const panels = [...document.querySelectorAll('.story-panel')];
      for (let i = 0; i < panels.length; i += 1) {
        const children = [...panels[i].children];
        for (let a = 0; a < children.length; a += 1) {
          for (let b = a + 1; b < children.length; b += 1) {
            checkPair(`panel-${i + 5} child ${a}/${b}`, children[a], children[b]);
          }
        }
        for (let j = i + 1; j < panels.length; j += 1) {
          checkPair(`panel-${i + 5} vs panel-${j + 5}`, panels[i], panels[j]);
        }
      }

      const callouts = [...document.querySelectorAll('.callout')];
      for (let i = 0; i < callouts.length; i += 1) {
        for (let j = i + 1; j < callouts.length; j += 1) {
          checkPair(`callout-${i + 2} vs callout-${j + 2}`, callouts[i], callouts[j]);
        }
      }

      // Check map pin pairwise distances
      const pins = [...document.querySelectorAll('.map-pin')].map((el) => ({
        id: Number(el.getAttribute('data-pin-id')),
        cx: Number(el.getAttribute('data-cx')),
        cy: Number(el.getAttribute('data-cy')),
      }));
      let minPinDist = Infinity;
      let closestPair = null;
      for (let i = 0; i < pins.length; i += 1) {
        for (let j = i + 1; j < pins.length; j += 1) {
          const d = Math.hypot(pins[i].cx - pins[j].cx, pins[i].cy - pins[j].cy);
          if (d < minPinDist) {
            minPinDist = d;
            closestPair = [pins[i].id, pins[j].id];
          }
        }
      }

      // Measure tier heights
      const tiers = {
        masthead: Math.round(document.querySelector('.masthead').getBoundingClientRect().height),
        upperSpread: Math.round(document.querySelector('.upper-spread').getBoundingClientRect().height),
        storyboard: Math.round(document.querySelector('.storyboard-section').getBoundingClientRect().height),
        footer: Math.round(document.querySelector('.footer-tier').getBoundingClientRect().height),
      };

      const leadSummaryEl = document.querySelector('.lead-summary');
      const leadSummaryStyle = getComputedStyle(leadSummaryEl);
      const leadSummaryLineHeight = parseFloat(leadSummaryStyle.lineHeight);
      const leadSummaryLines = Math.round(
        leadSummaryEl.getBoundingClientRect().height / leadSummaryLineHeight,
      );

      const panelBottomGaps = panels.map((panel, idx) => {
        const panelRect = panel.getBoundingClientRect();
        const captionRect = panel.querySelector('.panel-caption').getBoundingClientRect();
        return {
          panel: idx + 5,
          bottomGapPx: Number((panelRect.bottom - captionRect.bottom).toFixed(1)),
        };
      });

      return {
        posterBox: {
          width: Math.round(posterRect.width),
          height: Math.round(posterRect.height),
          scrollWidth: poster.scrollWidth,
          scrollHeight: poster.scrollHeight,
        },
        tiers,
        leadSummaryLines,
        panelBottomGaps,
        pinCount: pins.length,
        minPinDist: Number(minPinDist.toFixed(1)),
        closestPair,
        overflowIssues,
        containerIssues,
        clippingIssues,
        overlapIssues,
      };
    });

    const entryPath = path.join(REPO_ROOT, 'entry.png');
    await page.locator('#poster').screenshot({
      path: entryPath,
      type: 'png',
    });

    // Generate 300x300 downscaled preview in ../qa/preview-300.png + measure pixel stats
    const entryBytes = await readFile(entryPath);
    const pngInfo = validatePngBuffer(entryBytes);

    const dataUri = `data:image/png;base64,${entryBytes.toString('base64')}`;
    const previewPage = await context.newPage();
    await previewPage.setViewportSize({ width: 300, height: 300 });
    await previewPage.setContent(
      `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;"><canvas id="c" width="300" height="300"></canvas></body></html>`,
    );

    const pixelStats = await previewPage.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const c = document.getElementById('c');
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, 300, 300);

      // Compute luminance & color diversity on full 1024x1024 via offscreen canvas
      const full = document.createElement('canvas');
      full.width = img.width;
      full.height = img.height;
      const fctx = full.getContext('2d');
      fctx.drawImage(img, 0, 0);
      const data = fctx.getImageData(0, 0, img.width, img.height).data;

      let lumSum = 0;
      let darkPx = 0;
      let lightPx = 0;
      let accentPx = 0;
      const totalPx = img.width * img.height;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        lumSum += lum;
        if (lum < 85) darkPx += 1;
        else if (lum > 210) lightPx += 1;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (max - min > 45) accentPx += 1;
      }

      return {
        meanLuminance: Number((lumSum / totalPx).toFixed(1)),
        darkRatioPct: Number(((darkPx / totalPx) * 100).toFixed(1)),
        lightRatioPct: Number(((lightPx / totalPx) * 100).toFixed(1)),
        accentColorPct: Number(((accentPx / totalPx) * 100).toFixed(1)),
      };
    }, dataUri);

    const previewPath = path.join(QA_DIR, 'preview-300.png');
    await previewPage.locator('#c').screenshot({ path: previewPath, type: 'png' });

    const summary = {
      entryPath,
      previewPath,
      htmlPath,
      png: {
        width: pngInfo.width,
        height: pngInfo.height,
        byteLength: pngInfo.byteLength,
        idatCount: pngInfo.idatCount,
        chunks: pngInfo.chunks.map((c) => c.type),
      },
      qaReport,
      pixelStats,
      consoleErrors,
      pageErrors,
      externalRequests,
    };

    console.log(JSON.stringify(summary, null, 2));

    const failures = [];
    if (consoleErrors.length > 0) failures.push(`Console errors: ${consoleErrors.join('; ')}`);
    if (pageErrors.length > 0) failures.push(`Page errors: ${pageErrors.join('; ')}`);
    if (externalRequests.length > 0) {
      failures.push(`External requests attempted: ${externalRequests.join(', ')}`);
    }
    if (qaReport.posterBox.width !== 1024 || qaReport.posterBox.height !== 1024) {
      failures.push(`Poster box mismatch: ${JSON.stringify(qaReport.posterBox)}`);
    }
    if (qaReport.overflowIssues.length > 0) {
      failures.push(`Text overflow issues: ${JSON.stringify(qaReport.overflowIssues)}`);
    }
    if (qaReport.containerIssues.length > 0) {
      failures.push(`Container overflow issues: ${JSON.stringify(qaReport.containerIssues)}`);
    }
    if (qaReport.clippingIssues.length > 0) {
      failures.push(`Clipping issues: ${JSON.stringify(qaReport.clippingIssues)}`);
    }
    if (qaReport.overlapIssues.length > 0) {
      failures.push(`Overlap issues: ${JSON.stringify(qaReport.overlapIssues)}`);
    }
    if (qaReport.minPinDist < 18) {
      failures.push(
        `Map pins too close: minDist=${qaReport.minPinDist}px between pins ${qaReport.closestPair}`,
      );
    }

    if (failures.length > 0) {
      const sep = `${String.fromCharCode(10)}- `;
      throw new Error(`Render QA assertions failed:${sep}${failures.join(sep)}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

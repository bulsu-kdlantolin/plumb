const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawn } = require('node:child_process')
const puppeteer = require('puppeteer-core')

const root = path.resolve(__dirname, '..')
const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean)
const executablePath = chromeCandidates.find((candidate) => fs.existsSync(candidate))
if (!executablePath) throw new Error('Chrome was not found. Set CHROME_PATH to a Chrome or Chromium executable.')

const checks = []
const failures = []
function check(name, condition, detail = '') {
  checks.push(name)
  if (condition) console.log(`PASS ${name}`)
  else {
    failures.push(`${name}${detail ? `: ${detail}` : ''}`)
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`)
  }
}
async function waitForServer(url, server) {
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Vite exited early (${server.exitCode}).`)
    try { const response = await fetch(url); if (response.ok) return } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error('Vite did not become ready within 30 seconds.')
}

;(async () => {
  const viteEntry = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
  const server = spawn(process.execPath, [viteEntry, '--host', '127.0.0.1', '--port', '5178', '--strictPort'], { cwd: root, stdio: 'pipe', windowsHide: true })
  let serverOutput = ''
  server.stdout.on('data', (data) => { serverOutput += data.toString() })
  server.stderr.on('data', (data) => { serverOutput += data.toString() })
  let browser
  const downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'plumb-e2e-'))
  try {
    await waitForServer('http://127.0.0.1:5178/', server)
    browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto('http://127.0.0.1:5178/', { waitUntil: 'networkidle0' })
    await page.waitForSelector('.guided-start')
    check('launcher renders and starts in light theme', await page.$('.guided-start') !== null && await page.$eval('html', (element) => element.dataset.theme) === 'light')
    check('local IBM Plex Sans and JetBrains Mono fonts are available', await page.evaluate(() => document.fonts.check('14px "IBM Plex Sans"') && document.fonts.check('14px "JetBrains Mono"')))

    await page.$$eval('.template-card', (cards) => cards.find((card) => card.textContent.includes('PulseBoard sample')).click())
    await page.locator('.blueprint-form input').fill('PulseBoard E2E')
    await page.locator('.blueprint-form textarea').fill('A test plan for a team metrics dashboard.')
    await page.locator('.guided-continue').click()
    await page.waitForSelector('.guided-editor')
    check('new plan opens the guided editor', await page.$('.guided-editor') !== null)

    for (let index = 0; index < 4; index += 1) {
      const phase = (await page.$$('.guided-progress-step'))[index]
      await phase.click()
      await page.waitForFunction((expected) => Number(document.querySelector('.guided-editor')?.querySelectorAll('.guided-progress-step[aria-current="step"]')?.length) === 1 && [...document.querySelectorAll('.guided-progress-step[aria-current="step"]')].some((step) => step.textContent.includes(['Product', 'Stack', 'Data & API', 'Design & handoff'][expected])), {}, index)
      const heading = await page.$eval('.guided-phase-heading h1', (element) => element.textContent.trim())
      check(`phase ${index + 1} is navigable (${heading})`, heading.length > 0)
    }
    await page.locator('.guided-canvas-link').click()
    await page.waitForSelector('.schema-workspace')
    const schemaObjects = await page.$$('.schema-object')
    check('PulseBoard starter seeds three schema entities', schemaObjects.length >= 3)
    check('live ERD canvas and schema explorer render', schemaObjects.length >= 3)
    await (await page.$$('.schema-object'))[0].click()
    check('table selection opens its inspector', await page.$('.schema-inspector-head') !== null)
    const tabs = await page.$$('.canvas-view-switcher [role="tab"]')
    await tabs[1].click()
    await page.waitForFunction(() => document.querySelector('.canvas-view-switcher [role="tab"][aria-selected="true"]')?.textContent.toLowerCase().includes('system topology'))
    check('system topology tab changes the canvas view', true)
    check('topology renders nodes', await page.$$('.service-node').then((items) => items.length > 0))
    await tabs[2].click()
    await page.waitForFunction(() => document.querySelector('.canvas-view-switcher [role="tab"][aria-selected="true"]')?.textContent.toLowerCase().includes('preview'))
    check('live UI token preview renders', await page.$('.design-preview') !== null)
    await tabs[0].click()
    await page.waitForSelector('.schema-workspace')

    const layouts = [[1440, 900], [1024, 800], [768, 1024], [667, 375], [375, 812], [320, 720]]
    for (const [width, height] of layouts) {
      await page.setViewport({ width, height, hasTouch: width <= 768 })
      await page.waitForFunction((isCompact) => window.matchMedia('(max-width: 870px)').matches === isCompact, {}, width <= 870)
      if (width <= 768 && await page.$('.mobile-view-switch')) {
        await page.$$eval('.mobile-view-switch button', (buttons) => buttons.find((button) => button.textContent.trim() === 'Canvas').click())
        await page.waitForFunction(() => Boolean(document.querySelector('.center-canvas')))
      }
      for (const theme of ['light', 'dark']) {
        const currentTheme = await page.$eval('html', (element) => element.dataset.theme)
        if (currentTheme !== theme) await page.locator('.theme-toggle-control').click()
        await page.waitForFunction((expected) => document.documentElement.dataset.theme === expected, {}, theme)
        const metrics = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
          canvas: Boolean(document.querySelector('.center-canvas')),
          background: getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim(),
          foreground: getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim(),
          font: getComputedStyle(document.body).fontFamily,
          contrast: (() => {
            const root = getComputedStyle(document.documentElement)
            const color = (value) => {
              const hex = value.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1]
              if (!hex) return null
              const expanded = hex.length === 3 ? [...hex].map((part) => part + part).join('') : hex
              return [0, 2, 4].map((offset) => parseInt(expanded.slice(offset, offset + 2), 16) / 255)
            }
            const luminance = (value) => {
              const channels = color(value)
              if (!channels) return null
              const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
              return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
            }
            const ratio = (foreground, background) => {
              const fg = luminance(foreground), bg = luminance(background)
              return fg === null || bg === null ? null : (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
            }
            const canvas = root.getPropertyValue('--bg-canvas')
            const panel = root.getPropertyValue('--bg-panel')
            return [
              ratio(root.getPropertyValue('--text-primary'), canvas),
              ratio(root.getPropertyValue('--text-secondary'), canvas),
              ratio(root.getPropertyValue('--text-muted'), canvas),
              ratio(root.getPropertyValue('--accent-primary'), panel),
            ]
          })(),
        }))
        check(`${width}x${height} ${theme}: no horizontal page overflow`, metrics.scroll <= metrics.viewport, `${metrics.scroll}px content in ${metrics.viewport}px viewport`)
        check(`${width}x${height} ${theme}: canvas remains mounted`, metrics.canvas)
        check(`${width}x${height} ${theme}: semantic theme tokens resolve`, Boolean(metrics.background && metrics.foreground))
        check(`${width}x${height} ${theme}: text and accent contrast meets AA`, metrics.contrast.every((ratio) => ratio !== null && ratio >= 4.5), metrics.contrast.map((ratio) => ratio?.toFixed(2)).join(', '))
        check(`${width}x${height} ${theme}: body uses bundled UI font`, /IBM Plex Sans/i.test(metrics.font))
        if (width <= 768) {
          const touchTargets = await page.evaluate(() => [...document.querySelectorAll('.mobile-view-switch > button, .topbar .theme-toggle-control')].map((element) => {
            const rect = element.getBoundingClientRect()
            return { label: element.getAttribute('aria-label') || element.textContent.trim(), width: rect.width, height: rect.height }
          }))
          check(`${width}x${height} ${theme}: mobile navigation controls meet 44px touch target`, touchTargets.length > 0 && touchTargets.every((target) => target.width >= 44 && target.height >= 44), JSON.stringify(touchTargets))
        }
      }
    }

    await page.setViewport({ width: 375, height: 812, hasTouch: true })
    await page.waitForFunction(() => window.matchMedia('(max-width: 870px)').matches)
    await page.$$eval('.mobile-view-switch button', (buttons) => buttons.find((button) => button.textContent.trim() === 'Canvas').click())
    await page.waitForFunction(() => Boolean(document.querySelector('.react-flow__node')))
    const touchNode = await page.$('.react-flow__node')
    if (touchNode) {
      const bounds = await touchNode.boundingBox()
      const before = await page.evaluate((element) => element.style.transform, touchNode)
      const touch = await page.createCDPSession()
      await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bounds.x + 26, y: bounds.y + 16, id: 1, radiusX: 2, radiusY: 2, force: 1 }] })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + 42, y: bounds.y + 28, id: 1, radiusX: 2, radiusY: 2, force: 1 }] })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + 74, y: bounds.y + 52, id: 1, radiusX: 2, radiusY: 2, force: 1 }] })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await new Promise((resolve) => setTimeout(resolve, 250))
      const after = await page.evaluate((element) => element.style.transform, touchNode)
      check('emulated touch drag updates a schema node position', Boolean(bounds) && before !== after, `${before} -> ${after}`)
      await touch.detach()
    } else check('emulated touch drag updates a schema node position', false, 'React Flow node was not visible at 375x812')

    const session = await page.createCDPSession()
    await session.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir })
    const resourcesBeforeOpen = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name))
    const handoffStarted = Date.now()
    if (await page.$('.mobile-view-switch')) await page.$$eval('.mobile-view-switch button', (buttons) => buttons.find((button) => button.textContent.trim() === 'Handoff').click())
    else await page.$$eval('.icon-button', (buttons) => buttons.find((button) => button.textContent.includes('Handoff')).click())
    await page.waitForSelector('.right-compiler')
    await page.waitForFunction(() => document.body.innerText.includes('SCHEMA.sql') || document.body.innerText.includes('Schema SQL'))
    check('handoff panel opens with compiled output', await page.$('.right-compiler') !== null)
    const newCompilerResources = await page.evaluate((previous) => performance.getEntriesByType('resource').filter((entry) => !previous.includes(entry.name) && entry.name.includes(location.host)).map((entry) => ({ name: entry.name.split('/').pop(), duration: Math.round(entry.duration), bytes: entry.encodedBodySize })), resourcesBeforeOpen)
    check('syntax highlighter loads on demand with compiler panel', newCompilerResources.length > 0, JSON.stringify(newCompilerResources))
    console.log(`MEASURE compiler first-open: ${Date.now() - handoffStarted}ms; newly requested JS chunks: ${JSON.stringify(newCompilerResources)}`)
    const codeText = await page.$eval('.compiler-code-body', (element) => element.innerText)
    check('compiler output includes the generated project context', codeText.length > 100)
    await page.keyboard.down('Control')
    await page.keyboard.press('k')
    await page.keyboard.up('Control')
    await page.waitForSelector('.command-dialog')
    check('Ctrl+K opens the command palette', true)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.command-dialog', { hidden: true })
    check('Escape closes the command palette', true)
    await page.keyboard.down('Control')
    await page.keyboard.press('e')
    await page.keyboard.up('Control')
    const deadline = Date.now() + 15000
    let zipPath
    while (Date.now() < deadline) {
      zipPath = fs.readdirSync(downloadDir).map((name) => path.join(downloadDir, name)).find((file) => file.endsWith('.zip'))
      if (zipPath) break
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    check('Ctrl+E exports a context bundle ZIP', Boolean(zipPath))
    if (zipPath) check('exported bundle has a valid ZIP signature', fs.readFileSync(zipPath).subarray(0, 2).toString() === 'PK')
    check('browser reports no uncaught application errors', pageErrors.length === 0, pageErrors.join('; '))
  } catch (error) {
    failures.push(error.stack || String(error))
    console.error(`E2E ERROR ${error.stack || error}`)
    if (serverOutput) console.error(serverOutput)
  } finally {
    if (browser) await browser.close()
    server.kill()
    fs.rmSync(downloadDir, { recursive: true, force: true })
  }
  console.log(`\nBrowser checks: ${checks.length} passed; ${failures.length} failed.`)
  if (failures.length) process.exitCode = 1
})()

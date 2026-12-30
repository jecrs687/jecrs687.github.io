// Pass a Playwright Browser and a running Vite dev server. Nothing here
// requests imagery. Each panorama link opens only when a reviewer selects it.
import { gunzipSync } from 'node:zlib'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { reviewMalta } from './review-malta.mjs'

const output = '.playwright-mcp'
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const sheetName = start => 'world-walk400-' + start + '.png'

export async function districtReview(browser, url = 'http://127.0.0.1:3002') {
  const data = await readFile('public/world/malta/districts.json.gz')
  const streets = JSON.parse(gunzipSync(data)).streets.filter(p => p.name)
  const entries = []
  await mkdir(output, { recursive: true })
  for (let start = 0; start < streets.length; start += 16) {
    const file = sheetName(start + 1)
    const rows = streets.slice(start, start + 16).map((p, i) => {
      const number = start + i + 1
      const a = p.heading * Math.PI / 180
      const lat = (36.1 - p.z / 111000).toFixed(7)
      const lon = (14.15 + (p.x - 10000) / 90200).toFixed(7)
      const slug = p.town.toLowerCase().replace(/[^a-z]/g, '')
      const x = i % 4 * 100 / 3
      const y = Math.floor(i / 4) * 100 / 3
      const pano = 'https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=' +
        lat + ',' + lon + '&amp;heading=' + p.heading + '&amp;pitch=0'
      const label = escape(p.name)
      entries.push(`<article><a class="pic" aria-label="Open render sheet ${start + 1}" href="${file}"
        style="background-image:url(${file});background-position:${x}% ${y}%"></a>
        <small>${escape(p.town)} · ${number} · ${escape(p.kind)}</small><h2>${label}</h2>
        <a href="${pano}">Look for Street View</a> · <a href="${url}/?noaudio=1#street-${slug}-${p.osm}">Visit locally</a>
        </article>`)
      return [String(number), p.x, p.z, p.x + 6 * Math.sin(a), p.z - 6 * Math.cos(a)]
    })
    if (browser) await reviewMalta(browser, url, rows, join(output, file), true)
    const png = await readFile(join(output, file))
    if (png.readUInt32BE(16) !== 1664 || png.readUInt32BE(20) !== 1040) throw Error('Invalid sheet ' + file)
  }
  await writeFile(join(output, 'malta-streets.html'), `<!doctype html>
  <html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Malta street survey</title>
  <style>
  body{margin:3% auto;padding:0 4%;max-width:1480px;background:#f5f1e7;color:#163c39;font:16px/1.5 system-ui}
  main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,335px),1fr));gap:24px}
  header{display:flex;align-items:center;gap:14px;flex-wrap:wrap;position:sticky;top:0;background:#f5f1e7;padding:12px 0}
  h1{font:clamp(34px,6vw,74px)/1.1 Georgia;margin:14px 0}h2{margin:0;font-size:19px}
  a{color:#005d65;text-underline-offset:4px}p{max-width:77ch}
  input{font:inherit;color:inherit;border:1px solid #46716a;border-radius:9px;padding:9px 15px;max-width:93%}
  .pic{display:block;aspect-ratio:416/260;background-size:400% 400%;margin:0 0 8px;border-radius:8px;background-color:#d1ddcf}
  </style><a href="malta-review.html">Photo comparisons</a>
  <h1>Malta at street level</h1><p>One in-game sample for each named street or path in the three council areas. These are render checks. A panorama link can lead to an interior, a nearby street or an older photograph. Check the street and viewing direction before assigning a score.</p>
  <header><input type="search" aria-label="Filter by street or town" placeholder="Street or town"><output>${streets.length} views</output></header>
  <main>${entries.join('\n')}</main><p>Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · Malta Local Councils Units and Boundaries</p>
  <script>
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[’'\\u0300-\\u036f]/g,'')
  const items=[...document.querySelectorAll('article')].map(el=>[el,normalize(el.textContent)])
  document.querySelector('input').oninput=e=>{
    const q=normalize(e.target.value.trim())
    let n=0
    for(const [el,s] of items){el.hidden=!s.includes(q);if(!el.hidden)n++}
    document.querySelector('output').textContent=n+' views'
  }
  </script></html>`)
}

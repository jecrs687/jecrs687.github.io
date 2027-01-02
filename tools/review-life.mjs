// Run with a Playwright browser launched with --mute-audio and a Vite dev URL.
// Development exposes the classic script bindings used to drive a deterministic clock.
import assert from 'node:assert/strict'

export async function reviewLife(browser, url) {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1120, height: 740 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.addInitScript(() => {
      localStorage.setItem('emma-options', JSON.stringify({ music: 0, fx: 0 }))
      localStorage.setItem('emma-world', JSON.stringify({ mute: true, v: 2, done: ['dance'] }))
      localStorage.setItem('emma-online', '0')
      localStorage.setItem('emma-who', 'emma')
      window.AudioContext = window.webkitAudioContext = undefined
    })
    await page.goto(new URL('/?noaudio=1#tokyo', url).href)
    await page.waitForFunction(() => typeof ready !== 'undefined' && ready && !busy)
    const grades = await page.evaluate(() => {
      gl.lost = true
      startDance()
      let time = dance.t0
      dance.clock = () => time
      const grades = []
      for (const [i, delta, wrong] of [[0, -.08], [0, 0], [1, .081], [2, .19], [3, 0, true], [4, .191]]) {
        const note = dance.notes[i]
        time = dance.t0 + note.at + delta
        press(wrong ? (note.l + 1) % 4 : note.l)
        dancing()
        grades.push([$('combo').textContent, dance.score, dance.row])
      }
      return grades
    })
    assert.deepEqual(grades, [['Perfect', 100, 1], ['Perfect', 100, 1], ['OK', 170, 2],
      ['OK', 240, 3], ['Missed', 240, 0], ['Missed', 240, 0]])
    for (const [width, height] of [[1120, 740], [390, 844], [844, 390], [320, 568]]) {
      await page.setViewportSize({ width, height })
      for (const id of ['lane0', 'lane3', 'danceStop']) {
        const box = await page.locator('#' + id).boundingBox()
        assert.ok(box && box.height >= 44 && box.width >= 44 && box.x >= 0 && box.y >= 0 &&
          box.x + box.width <= width && box.y + box.height <= height, 'Unusable ' + id + ' at ' + width)
      }
    }
    const summary = await page.evaluate(() => {
      for (const n of dance.notes.slice(5)) {
        dance.clock = () => dance.t0 + n.at
        press(n.l)
      }
      dance.clock = () => dance.t0 + 40
      dancing()
      return [dance.perfect + dance.ok + dance.missed === dance.total, dance.missed, dance.ok,
        dance.on, $('lanes').childElementCount, $('prizeSub').textContent]
    })
    assert.deepEqual(summary.slice(0, 5), [true, 2, 2, false, 0])
    assert.match(summary[5], /Best combo/)
    // Use the shared chart locally without opening a multiplayer connection.
    await page.reload()
    await page.waitForFunction(() => typeof ready !== 'undefined' && ready && !busy)
    const lanes = await page.evaluate(() => {
      gl.lost = true
      startDance({ x: 121.3, y: 1.18, z: -5.5, az: 0, start: performance.now(), beats: 128,
        seed: 42, end(full) { window.roundEnded = full } })
      dance.clock = () => dance.t0 + dance.notes[0].at
      dancing()
      return dance.notes.slice(0, 2).map(n => n.l)
    })
    await page.locator('#lane' + lanes[0]).tap()
    await page.evaluate(() => { dance.clock = () => dance.t0 + dance.notes[1].at + .14 })
    await page.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'][lanes[1]])
    assert.deepEqual(await page.evaluate(() => [dance.perfect, dance.ok, dance.missed, dance.points]), [1, 1, 0, 2])
    await page.keyboard.press('Escape')
    assert.deepEqual(await page.evaluate(() => [dance.on, window.roundEnded, $('dance').hidden]), [false, false, true])
    await page.setViewportSize({ width: 1120, height: 740 })
    const actions = await page.evaluate(async () => {
      await malta.load()
      await maltaLines.load()
      setLevel(1)
      const events = new Set()
      const random = Math.random
      try {
        Math.random = mulberry32(9831)
        for (const id of ['paceville', 'beggars', 'triton', 'spinola', 'baystreet']) {
          history.replaceState(null, '', '#' + id)
          const to = await journeys.initial(null)
          put0(to)
          await settle(...to.at.slice(0, 2))
          U.uNight.value = 0
          // Request a known service instead of relying on a random bus to pass.
          if (id === 'beggars') {
            const stop = maltaLines.stopsNear(...to.at.slice(0, 2), 150).find(s => s.name === 'Qaliet')
            const service = maltaLines.departures(stop).find(d => d.line.number === '14')
            maltaTraffic.clear()
            maltaTransit.order(stop, service)
          }
          for (let i = 0; i < 1250; i++) {
            maltaLife.tick(.05)
            for (const update of ON.before) update(.05, i * .05)
            for (const w of maltaLife.actors) {
              if (!w.still.every(Number.isFinite)) throw Error('Invalid position at ' + id)
              if (w.trip.state === 'board' && (w.trip.vehicle.v > .12 || w.trip.vehicle.doors < .8)) throw Error('Boarding before bus stopped and doors opened')
              events.add(w.trip.kind + '.' + w.trip.state)
            }
          }
        }
      } finally { Math.random = random }
      return [...events]
    })
    for (const action of ['crossing.look', 'crossing.cross', 'pub.visit', 'pub.exit', 'food.order',
      'food.eat', 'driver.leave', 'driver.return', 'bus.board', 'bus.ride', 'bus.alight', 'shopping.browse'])
      assert.ok(actions.includes(action), 'Missing ' + action + ' in ' + actions)
    // Exercise the actual crowd update so clearing the visible list too early
    // cannot silently disable group dialogue.
    await page.goto(new URL('/?noaudio=1&chat=1#marytower', url).href)
    await page.waitForFunction(() => typeof ready !== 'undefined' && ready && !busy)
    const speakers = await page.evaluate(() => {
      gl.lost = true
      if (TALK.on) TALK.close()
      const names = new Set()
      for (let i = 0; i < 450; i++) {
        movePeople(.05, i * .05)
        if ($('say').classList.contains('on')) names.add($('say').textContent.split(' · ')[0])
      }
      return [...names]
    })
    assert.ok(speakers.length >= 2, 'No reply in the conversation')
    assert.deepEqual(errors, [])
    return { actions, summary }
  } finally { await page.close() }
}

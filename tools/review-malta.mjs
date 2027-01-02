// Use with a Playwright Browser and the Vite development server. Pass six
// camera rows from sample-malta-streets.py, or up to sixteen guide IDs.
export async function reviewMalta(browser, url, rows, path, survey = false) {
  const street = Array.isArray(rows[0])
  const singleView = street && rows[0].length > 5 && rows.length === 1
  const columns = singleView ? 1 : street && !survey ? 2 : 4
  const width = singleView ? 1440 : survey ? 416 : street ? 768 : 360
  const height = singleView ? 900 : survey ? 260 : street ? 480 : 240
  const viewport = { width: width * columns, height: height * (columns === 1 ? 1 : columns === 2 ? 3 : 4) }
  if (!rows.length || rows.length > (columns === 1 ? 1 : columns === 2 ? 6 : 16)) throw Error('Invalid sheet size')
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error' || m.text().includes('sign sheet is full')) errors.push(m.text()) })
    await page.addInitScript(() => {
      localStorage.setItem('emma-options', JSON.stringify({ music: 0, fx: 0 }))
      localStorage.setItem('emma-world', JSON.stringify({ mute: true }))
      window.AudioContext = window.webkitAudioContext = undefined
    })
    await page.goto(new URL('/#paceville', url).href)
    await page.waitForFunction(() => typeof ready !== 'undefined' && ready)
    await page.evaluate(async ({ rows, columns, width, height, street, survey }) => {
      gl.lost = true
      await malta.load()
      setLevel(1)
      const sheet = document.createElement('canvas')
      sheet.width = innerWidth
      sheet.height = innerHeight
      const g = sheet.getContext('2d')
      g.fillStyle = '#141414'
      g.fillRect(0, 0, innerWidth, innerHeight)
      for (const [i, row] of rows.entries()) {
        let destination
        const id = street ? row[0] : row
        if (street) {
          const [, x, z, tx, tz] = row
          destination = { id: 'malta/' + Math.round(x) + '/' + Math.round(z), name: id,
            at: [x, z, Math.atan2(tx - x, tz - z)] }
        } else {
          history.replaceState(null, '', '#' + id)
          destination = await journeys.initial(null)
          if (destination?.id !== id) throw Error('Unknown guide stop ' + id)
        }
        // Each photo represents a fresh arrival. Nearby cameras otherwise
        // inherit the last shot's sky while the light catches up.
        lightAt[0] = 1e9
        put0(destination)
        const [x, z] = destination.at
        if (survey) {
          // The review context has no animation loop. Drain terrain work
          // synchronously and fail if the next camera would see partial data.
          let remaining
          for (let k = 0; k < 100; k++) {
            remaining = stream(x, z, 90)
            if (!remaining && k > 1) break
          }
          if (remaining) throw Error('Unfinished streaming at ' + id)
        } else await settle(x, z)
        light(x, z)
        view.pick = 0
        camera(0, true)
        step(10 + i, .016)
        step(10.1 + i, .034)
        if (id === 'beggars') {
          // A low boundary wall can hide a door even without a collider.
          // Check the static meshes as well as three walkable tracks.
          const [px, pz, angle] = malta.pub
          const floor = groundH(px, pz)
          const direction = new THREE.Vector3(-Math.sin(angle), 0, -Math.cos(angle))
          scene.updateMatrixWorld(true)
          // Only the scenery: other meshes, such as the far city, keep their corners on the graphics card alone.
          // What stands before the camera has the material with a hole.
          const scenery = []
          scene.traverse(o => { if (o.visible && [MAT, MAT_HOLE].includes(o.material)) scenery.push(o) })
          for (const offset of [-.55, 0, .55]) {
            const [x, z] = turn(offset, 2.5, angle)
            for (const height of [.48, 1.05]) {
              const origin = new THREE.Vector3(px + x, floor + height, pz + z)
              const ray = new THREE.Raycaster(origin, direction, 0, 2.95)
              const [hit] = ray.intersectObjects(scenery, false)
              if (hit) throw Error('Beggars entrance obscured at ' + hit.point.toArray())
            }
            for (let i = -10; i <= 12; i++) {
              const [dx, dz] = turn(offset, i / 4, angle)
              const point = new THREE.Vector3(px + dx, floor, pz + dz)
              pushOut(point, floor, .3)
              if (Math.hypot(point.x - px - dx, point.z - pz - dz) > .01)
                throw Error('Beggars entrance blocked at ' + [offset, i / 4])
            }
          }
        }
        if (street) {
          const [, x, z, tx, tz, eye = 1.65, pitch, fov = 62] = row
          RIG.visible = shade.visible = false
          cam.clearViewOffset()
          cam.fov = fov
          cam.aspect = width / height
          cam.position.set(x, maltaStreets.arrivalY(x, z, groundH(x, z)) + eye, z)
          cam.lookAt(tx, pitch == null ? groundH(tx, tz) + 2.05 :
            cam.position.y + Math.hypot(tx - x, tz - z) * Math.tan(pitch * Math.PI / 180), tz)
          cam.updateProjectionMatrix()
          cam.updateMatrixWorld()
          uHole.value.w = 0
          sky.position.copy(cam.position)
          gl.shadowMap.needsUpdate = true
          for (const draw of ON.draw) draw(0, U.uTime.value)
          islandLight.draw()
          islandLight.draw()
        }
        if (gl.getContext().getError()) throw Error('WebGL error at ' + id)
        const left = (i % columns) * width
        const top = Math.floor(i / columns) * height
        g.drawImage(gl.domElement, left, top, width, height)
        g.fillStyle = '#141414'
        g.fillRect(left, top, 96, 20)
        g.fillStyle = 'white'
        g.font = '13px Arial'
        g.fillText(id, left + 5, top + 14)
      }
      sheet.style.cssText = 'position:fixed;inset:0;z-index:9999999'
      document.body.appendChild(sheet)
    }, { rows, columns, width, height, street, survey })
    await page.screenshot({ path })
    if (errors.length) throw Error(errors.join('\n'))
  } finally {
    await context.close()
  }
}

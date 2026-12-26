#!/usr/bin/env node
/* Films the city picture by picture, so the result is smooth whatever the speed of the machine.
   node tools/film.mjs <address of the explorer> <shots.json> <folder> [--size 1080x1920] [--fps 30] [--only name,name] [--stills 3]
   A shot: { name, s: seconds, hour: 20 or [19, 22], fov, from: [x, up, z], to: [x, up, z], look: [x, up, z], lookTo } moves in a line,
           { name, s, hour, fov, around: [x, up, z], r: [r0, r1], a: [degrees0, degrees1], h: [h0, h1] } turns around a point (0 = seen from the south, 90 = from the east).
   up and h are metres above the ground of the point aimed at. --stills n: only n pictures of each shot, to choose the views. Otherwise one <name>.mp4 per shot (needs ffmpeg). */
import puppeteer from 'puppeteer-core'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { slot } from './slots.mjs'
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] }, [w, h] = opt('size', '1080x1920').split('x').map(Number), fps = +opt('fps', 30), stills = +opt('stills', 0), only = opt('only', '').split(',').filter(Boolean)
const shots = JSON.parse(readFileSync(a[1], 'utf8')).filter(s => !only.length || only.includes(s.name)), dir = a[2]; mkdirSync(dir, { recursive: true }); await slot()
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 180000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', `--window-size=${w},${h}`] })
try {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('[pageerror]', String(e)))
  await p.goto(`${a[0]}?ui=0&q=${opt('q', 'ultra')}&hour=20&x=158&z=509`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction('window.__ready===true', { timeout: 90000 })
  await p.evaluate(() => {
    const c = window.city; c.stop(); window.controls.dispose(); c.engine.dynamic = false; const mix = (a, b, t) => a + (b - a) * t
    window.pose = (s, t) => { const e = s.ease === false ? t : t * t * (3 - 2 * t) * .35 + t * .65, cam = c.camera; let P, L; if (s.around) { const [x, up, z] = s.around, g = c.height(x, z), r = mix(s.r[0], s.r[1], e), q = mix(s.a[0], s.a[1], e) * Math.PI / 180; P = [x + Math.sin(q) * r, g + mix(s.h[0], s.h[1], e), z + Math.cos(q) * r]; L = [x, g + (s.up1 === undefined ? up : mix(up, s.up1, e)), z] } else { const at = v => [v[0], c.height(v[0], v[2]) + v[1], v[2]], A = at(s.from), B = at(s.to), C = at(s.look), D = at(s.lookTo ?? s.look); P = A.map((v, i) => mix(v, B[i], e)); L = C.map((v, i) => mix(v, D[i], e)) }
      cam.fov = Array.isArray(s.fov) ? mix(s.fov[0], s.fov[1], e) : s.fov ?? 50; cam.updateProjectionMatrix(); cam.position.set(...P); cam.up.set(0, 1, 0); cam.lookAt(...L); if (Array.isArray(s.hour)) c.hour = mix(s.hour[0], s.hour[1], e) }
    window.prep = async s => { c.hour = Array.isArray(s.hour) ? s.hour[0] : s.hour; const go = async t => { window.pose(s, t); const q = c.camera.position; await c.ready(q.x, q.z) }; await go(1); await go(.5); await go(0); for (let i = 0; i < 45; i++) { window.pose(s, 0); c.update(1 / 30); c.render(1 / 30); await new Promise(r => setTimeout(r, 12)) } }
    window.snap = async (s, t, dt, n) => { for (let i = 0; i < n; i++) { window.pose(s, t); c.update(dt); c.render(dt); if (i < n - 1) await new Promise(r => setTimeout(r, 12)) } const k = await new Promise(r => c.renderer.domElement.toBlob(r, 'image/jpeg', .96)), u = new Uint8Array(await k.arrayBuffer()); let o = ''; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(o) }
  })
  for (const s of shots) {
    const t0 = Date.now(); await p.evaluate(s => window.prep(s), s)
    if (stills) { for (let i = 0; i < stills; i++) writeFileSync(`${dir}/${s.name}-${i}.jpg`, Buffer.from(await p.evaluate((s, t) => window.snap(s, t, 1 / 30, 25), s, stills > 1 ? i / (stills - 1) : .5), 'base64')) }
    else { const n = Math.round(s.s * fps), f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '13', '-pix_fmt', 'yuv420p', `${dir}/${s.name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise(r => f.on('close', r)); for (let i = 0; i < n; i++) { const d = Buffer.from(await p.evaluate((s, t, dt) => window.snap(s, t, dt, 1), s, i / (n - 1), 1 / fps), 'base64'); if (!f.stdin.write(d)) await new Promise(r => f.stdin.once('drain', r)) } f.stdin.end(); await end }
    console.log(s.name, ((Date.now() - t0) / 1000).toFixed(1) + ' s')
  }
} finally { await Promise.race([b.close(), new Promise(r => setTimeout(r, 5000))]); b.process()?.kill('SIGKILL') }
process.exit(0)

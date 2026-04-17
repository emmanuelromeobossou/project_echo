#!/usr/bin/env node
/* Generates raster + tray-icon variants for the Echo logo.
   Usage: node generate.js
   Requires: sips, cwebp (macOS: built-in + `brew install webp`). */

const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const { execSync } = require('node:child_process')

const logosDir = __dirname
const master = path.join(logosDir, 'simple.jpeg')

// ---------- tiny PNG encoder (RGBA, no deps) ----------
function crc32(buf) {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  let crc = -1
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ t[(crc ^ buf[i]) & 0xff]
  return (crc ^ -1) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type)
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crc])
}
function encodePng(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    rgba.subarray(y * size * 4, (y + 1) * size * 4).copy(raw, y * (size * 4 + 1) + 1)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

// ---------- Echo mark renderer in a pixel buffer ----------
// Uses the same arc geometry as echo-mark.svg (256×256 canvas).
// For each output size S, scale = S/256.
function sampleDistanceToArc(x, y, cx, cy, r) {
  // distance from (x,y) to the *upper* half of circle (cx,cy,r): if y <= cy use euclidean, else +∞
  if (y > cy + 0.5) return Infinity
  const dx = x - cx, dy = y - cy
  return Math.abs(Math.sqrt(dx * dx + dy * dy) - r)
}
function renderMark(size, opts) {
  const { mono = false, color = null, alpha = 255 } = opts || {}
  const s = size / 256
  const cx = 128 * s, cy = 184 * s
  const arcs = [
    { r: 88 * s, w: 34 * s },
    { r: 48 * s, w: 22 * s },
    { r: 14 * s, w: 14 * s }
  ]
  // gradient sample (top-left deep navy -> bottom-right bright blue)
  function colorAt(x, y) {
    if (color) return color
    const u = Math.min(1, Math.max(0, (x / size) * 0.5 + (y / size) * 0.5))
    // 3-stop gradient: #1a2b4d -> #2a75bb -> #5cb4e6
    const stops = [
      [0, [0x1a, 0x2b, 0x4d]],
      [0.55, [0x2a, 0x75, 0xbb]],
      [1, [0x5c, 0xb4, 0xe6]]
    ]
    for (let i = 1; i < stops.length; i++) {
      if (u <= stops[i][0]) {
        const t = (u - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])
        const a = stops[i - 1][1], b = stops[i][1]
        return [
          Math.round(a[0] + (b[0] - a[0]) * t),
          Math.round(a[1] + (b[1] - a[1]) * t),
          Math.round(a[2] + (b[2] - a[2]) * t)
        ]
      }
    }
    return stops[stops.length - 1][1]
  }
  const rgba = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let coverage = 0
      for (const a of arcs) {
        const d = sampleDistanceToArc(x + 0.5, y + 0.5, cx, cy, a.r)
        const edge = Math.abs(d) - a.w / 2
        const aa = Math.max(0, Math.min(1, 0.5 - edge))
        if (aa > coverage) coverage = aa
      }
      const idx = (y * size + x) * 4
      if (coverage > 0) {
        const [r, g, b] = mono ? [0, 0, 0] : colorAt(x, y)
        rgba[idx] = r
        rgba[idx + 1] = g
        rgba[idx + 2] = b
        rgba[idx + 3] = Math.round(coverage * alpha)
      } else {
        rgba[idx + 3] = 0
      }
    }
  }
  return rgba
}

// ---------- actions ----------
const sizes = [16, 32, 48, 64, 128, 192, 256, 512, 1024]
const outDir = logosDir

console.log('[logo] rendering icon-only mark (gradient) at multiple sizes...')
for (const s of sizes) {
  const rgba = renderMark(s, {})
  fs.writeFileSync(path.join(outDir, `echo-mark-${s}.png`), encodePng(s, rgba))
}

console.log('[logo] rendering white (on dark) mark...')
for (const s of [64, 128, 256, 512]) {
  const rgba = renderMark(s, { color: [255, 255, 255] })
  fs.writeFileSync(path.join(outDir, `echo-mark-white-${s}.png`), encodePng(s, rgba))
}

console.log('[logo] rendering navy mark...')
for (const s of [64, 128, 256, 512]) {
  const rgba = renderMark(s, { color: [0x1a, 0x2b, 0x4d] })
  fs.writeFileSync(path.join(outDir, `echo-mark-navy-${s}.png`), encodePng(s, rgba))
}

console.log('[logo] tray icons (macOS template + colored variants)...')
// macOS template = pure black on transparent at 22 and 44 (@2x)
fs.writeFileSync(path.join(outDir, 'tray-iconTemplate.png'), encodePng(22, renderMark(22, { mono: true })))
fs.writeFileSync(path.join(outDir, 'tray-iconTemplate@2x.png'), encodePng(44, renderMark(44, { mono: true })))
// Colored (Windows / Linux)
fs.writeFileSync(path.join(outDir, 'tray-icon.png'), encodePng(32, renderMark(32, {})))
fs.writeFileSync(path.join(outDir, 'tray-icon@2x.png'), encodePng(64, renderMark(64, {})))

console.log('[logo] exporting full lockup (icon + wordmark) from simple.jpeg via sips...')
const lockupSizes = [256, 512, 1024]
for (const s of lockupSizes) {
  const out = path.join(outDir, `echo-lockup-${s}.png`)
  execSync(`sips -Z ${s} -s format png "${master}" --out "${out}"`, { stdio: 'pipe' })
}

console.log('[logo] generating WebP variants for the web...')
for (const s of [256, 512, 1024]) {
  const src = path.join(outDir, `echo-lockup-${s}.png`)
  const out = path.join(outDir, `echo-lockup-${s}.webp`)
  execSync(`cwebp -quiet -q 82 "${src}" -o "${out}"`)
}
for (const s of [128, 256, 512]) {
  const src = path.join(outDir, `echo-mark-${s}.png`)
  const out = path.join(outDir, `echo-mark-${s}.webp`)
  execSync(`cwebp -quiet -q 90 "${src}" -o "${out}"`)
}

console.log('[logo] favicon.ico (sips converts multi-res PNG to ICO via tiff-ico not trivial -- use PNG favicon)')
// modern browsers accept favicon.ico as a PNG disguised — we copy 32px PNG
fs.copyFileSync(path.join(outDir, 'echo-mark-32.png'), path.join(outDir, 'favicon.png'))

// ---------- Desktop app icons (.icns for macOS, .ico for Windows) ----------
const desktopAssets = path.resolve(logosDir, '..', 'desktop', 'assets')

function writeIco(targetPath, sizes) {
  // ICONDIR (6) + N × ICONDIRENTRY (16) + concatenated PNG blobs
  const images = sizes.map((s) => ({ size: s, png: encodePng(s, renderMark(s, {})) }))
  const headerSize = 6 + images.length * 16
  let offset = headerSize
  const entries = []
  for (const img of images) {
    const e = Buffer.alloc(16)
    e[0] = img.size >= 256 ? 0 : img.size           // width (0 means 256)
    e[1] = img.size >= 256 ? 0 : img.size           // height
    e[2] = 0                                         // color palette
    e[3] = 0                                         // reserved
    e.writeUInt16LE(1, 4)                            // planes
    e.writeUInt16LE(32, 6)                           // bpp
    e.writeUInt32LE(img.png.length, 8)               // image size
    e.writeUInt32LE(offset, 12)                      // image offset
    entries.push(e)
    offset += img.png.length
  }
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)                         // type 1 = icon
  header.writeUInt16LE(images.length, 4)
  fs.writeFileSync(targetPath, Buffer.concat([header, ...entries, ...images.map((i) => i.png)]))
}

if (fs.existsSync(desktopAssets)) {
  console.log('[logo] desktop .ico (Windows) + .icns (macOS)...')
  writeIco(path.join(desktopAssets, 'icon.ico'), [16, 32, 48, 64, 128, 256])

  const iconset = path.join(desktopAssets, 'icon.iconset')
  fs.rmSync(iconset, { recursive: true, force: true })
  fs.mkdirSync(iconset, { recursive: true })
  const icnsMap = [
    ['icon_16x16.png', 16], ['icon_16x16@2x.png', 32],
    ['icon_32x32.png', 32], ['icon_32x32@2x.png', 64],
    ['icon_128x128.png', 128], ['icon_128x128@2x.png', 256],
    ['icon_256x256.png', 256], ['icon_256x256@2x.png', 512],
    ['icon_512x512.png', 512], ['icon_512x512@2x.png', 1024]
  ]
  for (const [name, size] of icnsMap) {
    fs.writeFileSync(path.join(iconset, name), encodePng(size, renderMark(size, {})))
  }
  try {
    execSync(`iconutil -c icns "${iconset}" -o "${path.join(desktopAssets, 'icon.icns')}"`)
    fs.rmSync(iconset, { recursive: true, force: true })
  } catch (err) {
    console.warn('[logo] iconutil unavailable — .icns not generated:', err.message)
  }
}

// ---------- Mobile app icons (Android + iOS) ----------
const root = path.resolve(logosDir, '..')
const androidRes = path.join(root, 'mobile', 'android', 'app', 'src', 'main', 'res')
const iosIconDir = path.join(root, 'mobile', 'ios', 'Runner', 'Assets.xcassets', 'AppIcon.appiconset')

function writeSquare(targetPath, size) {
  fs.writeFileSync(targetPath, encodePng(size, renderMark(size, {})))
}

if (fs.existsSync(androidRes)) {
  console.log('[logo] Android launcher icons...')
  const androidMap = { 'mipmap-mdpi': 48, 'mipmap-hdpi': 72, 'mipmap-xhdpi': 96, 'mipmap-xxhdpi': 144, 'mipmap-xxxhdpi': 192 }
  for (const [bucket, size] of Object.entries(androidMap)) {
    const dir = path.join(androidRes, bucket)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    writeSquare(path.join(dir, 'ic_launcher.png'), size)
  }
}

if (fs.existsSync(iosIconDir)) {
  console.log('[logo] iOS AppIcon set...')
  const iosIcons = {
    'Icon-App-20x20@1x.png': 20, 'Icon-App-20x20@2x.png': 40, 'Icon-App-20x20@3x.png': 60,
    'Icon-App-29x29@1x.png': 29, 'Icon-App-29x29@2x.png': 58, 'Icon-App-29x29@3x.png': 87,
    'Icon-App-40x40@1x.png': 40, 'Icon-App-40x40@2x.png': 80, 'Icon-App-40x40@3x.png': 120,
    'Icon-App-60x60@2x.png': 120, 'Icon-App-60x60@3x.png': 180,
    'Icon-App-76x76@1x.png': 76, 'Icon-App-76x76@2x.png': 152,
    'Icon-App-83.5x83.5@2x.png': 167,
    'Icon-App-1024x1024@1x.png': 1024
  }
  // iOS App Store forbids transparency on 1024 icon — fill background with navy.
  for (const [name, size] of Object.entries(iosIcons)) {
    const rgba = renderMark(size, {})
    if (size >= 1024) {
      // Fill solid background behind the mark (top-left navy -> bottom-right bright blue)
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4
          if (rgba[idx + 3] === 0) {
            const u = (x / size) * 0.5 + (y / size) * 0.5
            const r = Math.round(0x1a + (0x5c - 0x1a) * u)
            const g = Math.round(0x2b + (0xb4 - 0x2b) * u)
            const b = Math.round(0x4d + (0xe6 - 0x4d) * u)
            rgba[idx] = r; rgba[idx + 1] = g; rgba[idx + 2] = b; rgba[idx + 3] = 255
          }
        }
      }
    }
    fs.writeFileSync(path.join(iosIconDir, name), encodePng(size, rgba))
  }
}

// ---------- Flutter-bundled assets (shown inside the app) ----------
const flutterAssets = path.join(root, 'mobile', 'assets', 'icons')
if (fs.existsSync(flutterAssets)) {
  console.log('[logo] Flutter bundled assets...')
  for (const s of [64, 128, 256, 512]) {
    fs.copyFileSync(path.join(outDir, `echo-mark-${s}.png`), path.join(flutterAssets, `echo-mark-${s}.png`))
  }
}

// ---------- iOS Widget asset ----------
const widgetAssetsRoot = path.join(root, 'mobile', 'ios', 'EchoWidget')
if (fs.existsSync(widgetAssetsRoot)) {
  console.log('[logo] iOS widget assets...')
  const wxc = path.join(widgetAssetsRoot, 'Assets.xcassets')
  const logoSet = path.join(wxc, 'EchoLogo.imageset')
  fs.mkdirSync(logoSet, { recursive: true })
  writeSquare(path.join(logoSet, 'echo-logo@1x.png'), 64)
  writeSquare(path.join(logoSet, 'echo-logo@2x.png'), 128)
  writeSquare(path.join(logoSet, 'echo-logo@3x.png'), 192)
  fs.writeFileSync(path.join(logoSet, 'Contents.json'), JSON.stringify({
    images: [
      { idiom: 'universal', filename: 'echo-logo@1x.png', scale: '1x' },
      { idiom: 'universal', filename: 'echo-logo@2x.png', scale: '2x' },
      { idiom: 'universal', filename: 'echo-logo@3x.png', scale: '3x' }
    ],
    info: { author: 'xcode', version: 1 }
  }, null, 2))
  fs.writeFileSync(path.join(wxc, 'Contents.json'), JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2))
  // Widget AccentColor placeholder so SwiftUI Color("BrandBlue") resolves
  const colorSet = path.join(wxc, 'BrandBlue.colorset')
  fs.mkdirSync(colorSet, { recursive: true })
  fs.writeFileSync(path.join(colorSet, 'Contents.json'), JSON.stringify({
    colors: [{
      idiom: 'universal',
      color: { 'color-space': 'srgb', components: { red: '0.165', green: '0.459', blue: '0.733', alpha: '1.000' } }
    }],
    info: { author: 'xcode', version: 1 }
  }, null, 2))
}

console.log('[logo] done.')

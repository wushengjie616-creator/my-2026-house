// Make the same production scene available as a double-clickable, offline preview.
import { readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const dist = new URL('../dist/', import.meta.url)
const read = (asset, encoding) => readFileSync(new URL(asset.replace(/^\//, ''), dist), encoding)
const mime = {
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
}
function embed(asset) {
  return 'data:' + mime[extname(asset)] + ';base64,' + read(asset).toString('base64')
}
function embedAssets(source) {
  return source.replace(/\/assets\/[\w.-]+\.(?:glb|png|jpe?g|webp|avif|svg)\b/g, embed)
}
const preview = read('index.html', 'utf8')
  .replace(/\s*<link\b[^>]*https:\/\/fonts\.[^>]*>/g, '')
  .replace('href="/favicon.svg"', () => 'href="' + embed('favicon.svg') + '"')
  .replace(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g, (_, path) =>
    '<style>' + embedAssets(read(path, 'utf8')) + '</style>')
  .replace(/<script\b[^>]*src="([^"]+\.js)"[^>]*><\/script>/g, (_, path) =>
    '<script type="module">' + embedAssets(read(path, 'utf8')).replace(/<\/script/gi, '<\\/script') + '</script>')
writeFileSync(new URL('cabin-preview.html', dist), preview)

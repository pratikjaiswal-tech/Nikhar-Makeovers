import { readFile, readdir } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// Inspect only the browser artifacts. Report filenames without printing matched material.
const root = fileURLToPath(new URL('../dist/', import.meta.url))
let inspected = 0
const flagged = []

function containsPrivilegedKey(source) {
  if (/\bsb_secret_[A-Za-z0-9_-]{8,}/.test(source)) return true
  for (const token of source.matchAll(/\beyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+\b/g)) {
    try {
      if (JSON.parse(Buffer.from(token[1], 'base64url').toString('utf8')).role === 'service_role') return true
    } catch { /* Text resembling a JWT can occur in vendor documentation. */ }
  }
  return /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(source)
}

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) await visit(path)
    else if (/\.(?:js|map|json|html)$/i.test(entry.name)) {
      inspected++
      if (containsPrivilegedKey(await readFile(path, 'utf8'))) flagged.push(relative(root, path))
    }
  }
}

await visit(root)
if (!inspected) throw new Error('No browser artifacts found. Run npm run build first.')
if (flagged.length) throw new Error(`Privileged key pattern in ${flagged.join(', ')}. Remove it and rotate the credential.`)
console.log(`Checked ${inspected} browser artifacts for privileged Supabase key and private key patterns.`)

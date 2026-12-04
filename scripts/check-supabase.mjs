// check-supabase.mjs
// ------------------------------------------------------------------
// Checks that the Supabase project URL and the publishable key in
// .env.local work. Run it with:  npm run check:supabase
//
// How it works: it asks the project's Auth health endpoint (no tables,
// no login needed) twice:
//   1. with your publishable key  -> must be accepted (HTTP 200)
//   2. with a fake key            -> must be rejected (HTTP 401/403)
// Step 2 proves the server really checks keys, so a pass in step 1
// means the key itself is valid, not just that the URL exists.
//
// It prints only OK or FAILED with a reason. It NEVER prints the URL
// or the key, and it refuses to use a secret / service_role key.
//
// Optional: pass another env file to test, for example a file with
// missing variables:  node scripts/check-supabase.mjs path/to/file.env
// ------------------------------------------------------------------

import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = process.argv[2] ? path.resolve(process.argv[2]) : path.join(projectRoot, '.env.local')

function fail(message) {
  console.error(`[supabase] FAILED: ${message}`)
  process.exit(1)
}

// 1. Load the env file (values already set in the terminal win over the file).
try {
  process.loadEnvFile(envFile)
} catch {
  fail('env file not found. Copy .env.example to .env.local and fill in the values.')
}

// 2. Both variables must exist.
const url = (process.env.VITE_SUPABASE_URL ?? '').trim()
const key = (process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()
const missing = [
  ['VITE_SUPABASE_URL', url],
  ['VITE_SUPABASE_PUBLISHABLE_KEY', key],
]
  .filter(([, value]) => !value)
  .map(([name]) => name)

if (missing.length > 0) {
  const hint =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? ' Found NEXT_PUBLIC_ names: Vite needs the VITE_ prefix instead.'
      : ''
  fail(`missing variable(s): ${missing.join(', ')}.${hint}`)
}

// 3. The URL must look like a Supabase project address.
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) {
  fail('VITE_SUPABASE_URL does not look like https://<project>.supabase.co')
}

// 4. Never use a secret or service_role key.
function isServiceRoleJwt(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
    return payload.role === 'service_role'
  } catch {
    return false
  }
}
if (key.startsWith('sb_secret_') || isServiceRoleJwt(key)) {
  fail('this is a secret / service_role key. Use the publishable key (it is safe in the browser).')
}

// 5. Ask the Auth health endpoint with a given key; returns the HTTP status.
async function healthStatus(apiKey) {
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/health`, {
      headers: { apikey: apiKey },
      signal: AbortSignal.timeout(10000),
    })
    return response.status
  } catch (error) {
    // Show only the error code (for example ENOTFOUND), never the address.
    const code = error?.cause?.code ?? error?.name ?? 'unknown'
    fail(`could not reach the project URL (${code}). Check the URL and your internet connection.`)
  }
}

const realStatus = await healthStatus(key)
if (realStatus === 401 || realStatus === 403) {
  fail(`the project was reached, but the publishable key was rejected (HTTP ${realStatus}).`)
}
if (realStatus !== 200) {
  fail(`unexpected answer from the project (HTTP ${realStatus}). Is the URL a Supabase project?`)
}

// 6. Control check: a fake key must be rejected, otherwise "200" proves nothing about the key.
const fakeStatus = await healthStatus('sb_publishable_this_is_a_fake_key_for_testing')
if (fakeStatus === 200) {
  fail('project URL works, but the server did not reject a fake key, so your key could not be verified.')
}

console.log('[supabase] OK: project URL reachable and publishable key accepted.')

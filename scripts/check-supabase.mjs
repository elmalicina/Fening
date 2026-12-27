import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = process.argv[2] ? path.resolve(process.argv[2]) : path.join(projectRoot, '.env.local')

function fail(message) {
  console.error(`[supabase] FAILED: ${message}`)
  process.exit(1)
}

try {
  process.loadEnvFile(envFile)
} catch {
  fail('env file not found. Copy .env.example to .env.local and fill in the values.')
}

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

if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) {
  fail('VITE_SUPABASE_URL does not look like https://<project>.supabase.co')
}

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

async function healthStatus(apiKey) {
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/health`, {
      headers: { apikey: apiKey },
      signal: AbortSignal.timeout(10000),
    })
    return response.status
  } catch (error) {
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

const fakeStatus = await healthStatus('sb_publishable_this_is_a_fake_key_for_testing')
if (fakeStatus === 200) {
  fail('project URL works, but the server did not reject a fake key, so your key could not be verified.')
}

console.log('[supabase] OK: project URL reachable and publishable key accepted.')

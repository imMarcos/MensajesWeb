const SF_DOMAIN       = process.env.SF_DOMAIN
const CONSUMER_KEY    = process.env.SF_CONSUMER_KEY
const CONSUMER_SECRET = process.env.SF_CONSUMER_SECRET

let _cachedToken  = null
let _tokenExpires = 0

async function getToken() {
  if (_cachedToken && Date.now() < _tokenExpires) return _cachedToken

  const res = await fetch(`${SF_DOMAIN}/services/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type:    'client_credentials',
      client_id:     CONSUMER_KEY,
      client_secret: CONSUMER_SECRET,
    }),
  })

  if (!res.ok) throw new Error(`Auth failed ${res.status}: ${await res.text()}`)

  const data    = await res.json()
  _cachedToken  = data.access_token
  _tokenExpires = Date.now() + ((data.expires_in ?? 7200) - 60) * 1000

  return _cachedToken
}

export async function soqlQuery(query) {
  const token = await getToken()
  const url   = `${SF_DOMAIN}/services/data/v62.0/query?q=${encodeURIComponent(query)}`

  const res = await fetch(url, {
    headers: {
      Authorization:  `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  if (!res.ok) throw new Error(`Salesforce ${res.status}: ${await res.text()}`)
  return res.json()
}

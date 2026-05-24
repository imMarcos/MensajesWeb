import './style.css'

const POLL_INTERVAL  = 30_000  // ms entre consultas a Salesforce
const SPAWN_INTERVAL = 2_200   // ms entre aparición de cada card
const DUR_MIN        = 12      // segundos mínimos de animación
const DUR_MAX        = 20      // segundos máximos de animación
const MAX_CARDS      = 10      // máximo de cards simultáneas en pantalla

const stage    = document.getElementById('stage')
const ACCENTS  = 6

let allMessages  = []   // todos los mensajes cargados
let queue        = []   // cola de reproducción
let knownIds     = new Set()
let activeCards  = 0
let authorColors = {}   // autor → índice de acento
let colorCounter = 0
let spawnTimer   = null

// ── Fetch ──────────────────────────────────────────────────

async function fetchMensajes() {
  try {
    const res  = await fetch('/api/mensajes')
    if (!res.ok) return
    const data = await res.json()

    const nuevos = data.filter((m) => !knownIds.has(m.Id))

    nuevos.forEach((m) => knownIds.add(m.Id))

    if (nuevos.length > 0) {
      // Nuevos van al frente de la cola
      queue = [...nuevos, ...queue]
    }

    allMessages = data
  } catch (err) {
    console.error('fetch error:', err)
  }
}

// ── Queue management ───────────────────────────────────────

function nextMessage() {
  if (queue.length === 0) {
    // No hay nuevos — recicla todos los mensajes
    queue = [...allMessages].sort(() => Math.random() - 0.5)
  }
  return queue.shift()
}

// ── Card rendering ─────────────────────────────────────────

function accentFor(autor) {
  if (!(autor in authorColors)) {
    authorColors[autor] = colorCounter % ACCENTS
    colorCounter++
  }
  return authorColors[autor]
}

function spawnCard() {
  if (activeCards >= MAX_CARDS || allMessages.length === 0) return

  const msg    = nextMessage()
  const isNew  = Date.now() - new Date(msg.CreatedDate).getTime() < POLL_INTERVAL * 2

  const dur    = DUR_MIN + Math.random() * (DUR_MAX - DUR_MIN)
  const left   = 4 + Math.random() * 78  // % horizontal (4%–82%)
  const accent = accentFor(msg.Name ?? 'Anónimo')

  const card = document.createElement('div')
  card.className = `msg-card accent-${accent}${isNew ? ' is-new' : ''}`
  card.style.setProperty('--dur', `${dur}s`)
  card.style.left = `${left}%`

  card.innerHTML = `
    <div class="msg-author">${sanitize(msg.Name ?? 'Anónimo')}</div>
    <div class="msg-text">${sanitize(msg.MensajeEvento__c ?? '')}</div>
  `

  stage.appendChild(card)
  activeCards++

  card.addEventListener('animationend', () => {
    card.remove()
    activeCards--
  })
}

function sanitize(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// ── Boot ───────────────────────────────────────────────────

async function init() {
  await fetchMensajes()

  // Spawn inicial escalonado para llenar la pantalla
  for (let i = 0; i < 5; i++) {
    setTimeout(spawnCard, i * 800)
  }

  // Spawn continuo
  spawnTimer = setInterval(spawnCard, SPAWN_INTERVAL)

  // Poll periódico
  setInterval(fetchMensajes, POLL_INTERVAL)
}

init()

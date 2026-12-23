import {
  generateTunnelId,
  parseRemoteControlSettings,
  REMOTE_CONTROL_SETTINGS_KEY,
  type RemoteControlSettings,
} from 'playwriter/src/remote-control'

const persistentInput = document.getElementById('persistent-id') as HTMLInputElement
const startupInput = document.getElementById('start-on-startup') as HTMLInputElement
const newIdButton = document.getElementById('new-id') as HTMLButtonElement
const statusElement = document.getElementById('status') as HTMLElement

async function load(): Promise<RemoteControlSettings> {
  const stored = await chrome.storage.local.get(REMOTE_CONTROL_SETTINGS_KEY)
  return parseRemoteControlSettings(stored[REMOTE_CONTROL_SETTINGS_KEY])
}

function render(settings: RemoteControlSettings): void {
  persistentInput.disabled = false
  persistentInput.checked = settings.persistentId
  startupInput.checked = settings.startOnBrowserStart
  startupInput.disabled = !settings.persistentId
  newIdButton.disabled = !settings.persistentId
}

// One save at a time: each one reads, merges and writes, so two in parallel lose a change
let saveQueue: Promise<void> = Promise.resolve()

function save(changes: Partial<RemoteControlSettings>, message: string): void {
  saveQueue = saveQueue.then(() => write(changes, message))
}

async function write(changes: Partial<RemoteControlSettings>, message: string): Promise<void> {
  try {
    const next = { ...(await load()), ...changes }
    next.tunnelId ||= generateTunnelId()
    next.startOnBrowserStart &&= next.persistentId
    await chrome.storage.local.set({ [REMOTE_CONTROL_SETTINGS_KEY]: next })
    render(next)
    statusElement.textContent = message
  } catch (error) {
    statusElement.textContent = `Could not save: ${(error as Error).message}`
  }
}

persistentInput.addEventListener('change', () => {
  save({ persistentId: persistentInput.checked }, 'Saved')
})
startupInput.addEventListener('change', () => {
  save({ startOnBrowserStart: startupInput.checked }, 'Saved')
})
newIdButton.addEventListener('click', () => {
  save({ tunnelId: generateTunnelId() }, 'New id saved. Copy it from the Playwriter right-click menu.')
})

// Keep an open options page in step with storage
chrome.storage.onChanged.addListener((changes, areaName) => {
  const change = changes[REMOTE_CONTROL_SETTINGS_KEY]
  if (areaName === 'local' && change) {
    render(parseRemoteControlSettings(change.newValue))
  }
})

void load().then(render)

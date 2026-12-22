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
  persistentInput.checked = settings.persistentId
  startupInput.checked = settings.startOnBrowserStart
  startupInput.disabled = !settings.persistentId
  newIdButton.disabled = !settings.persistentId
}

async function save(changes: Partial<RemoteControlSettings>, message: string): Promise<void> {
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
  void save({ persistentId: persistentInput.checked }, 'Saved')
})
startupInput.addEventListener('change', () => {
  void save({ startOnBrowserStart: startupInput.checked }, 'Saved')
})
newIdButton.addEventListener('click', () => {
  void save({ tunnelId: generateTunnelId() }, 'New id saved. Copy it from the Playwriter right-click menu.')
})

void load().then(render)

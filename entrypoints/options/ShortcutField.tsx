import { useState } from 'react'
import { formatShortcut, shortcutFromEvent } from '@/lib/shortcut'
import type { Shortcut } from '@/lib/shortcut'

type Props = { value: Shortcut; onChange: (s: Shortcut) => void }

const isModifierKey = (key: string) => ['Control', 'Alt', 'Shift', 'Meta'].includes(key)

// Click to record a shortcut: a single modifier (Ctrl/Alt) or a combo (Alt+Y).
export const ShortcutField = ({ value, onChange }: Props) => {
  const [recording, setRecording] = useState(false)

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.key === 'Escape') return e.currentTarget.blur()
    onChange(shortcutFromEvent(e.nativeEvent))
    if (!isModifierKey(e.key)) e.currentTarget.blur() // combo complete
  }

  return (
    <label style={{ display: 'block', marginBottom: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>Hover shortcut</div>
      <input
        readOnly
        value={recording ? 'Press keys…' : formatShortcut(value)}
        onFocus={() => setRecording(true)}
        onBlur={() => setRecording(false)}
        onKeyDown={onKeyDown}
        style={{ width: '100%', padding: 8, boxSizing: 'border-box', fontSize: 14, cursor: 'pointer' }}
      />
      <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>
        Click, then press a single modifier (Ctrl / Alt) or a combo like Alt + Y. Browser-reserved
        combos (Ctrl+T, Ctrl+W…) can't be overridden — pick a free one.
      </div>
    </label>
  )
}

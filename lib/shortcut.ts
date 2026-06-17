// A hover-translate trigger: either a lone modifier (key = 'Control'/'Alt'/…)
// or a combo (modifier flags + a normal key, e.g. Alt+Y).
export type Shortcut = {
  ctrl: boolean
  alt: boolean
  shift: boolean
  meta: boolean
  key: string // 'Control' | 'Alt' | 'Shift' | 'Meta' for lone modifier, else a lowercased key
}

const MOD_KEYS = ['Control', 'Alt', 'Shift', 'Meta']

export const defaultShortcut: Shortcut = { ctrl: false, alt: false, shift: false, meta: false, key: 'Control' }

// A bare modifier press (no other key) — matched by key name, never preventDefault'd.
export const isLoneModifier = (sc: Shortcut) =>
  MOD_KEYS.includes(sc.key) && !sc.ctrl && !sc.alt && !sc.shift && !sc.meta

// Does a keydown match the configured shortcut?
export const matchesShortcut = (sc: Shortcut, e: KeyboardEvent): boolean =>
  isLoneModifier(sc)
    ? e.key === sc.key
    : e.key.toLowerCase() === sc.key &&
      e.ctrlKey === sc.ctrl &&
      e.altKey === sc.alt &&
      e.shiftKey === sc.shift &&
      e.metaKey === sc.meta

// Read a shortcut from a keydown event (for the recorder UI).
export const shortcutFromEvent = (e: KeyboardEvent): Shortcut =>
  MOD_KEYS.includes(e.key)
    ? { ctrl: false, alt: false, shift: false, meta: false, key: e.key }
    : { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, key: e.key.toLowerCase() }

const LABEL: Record<string, string> = { Control: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Meta: 'Cmd' }

// Human-readable label, e.g. "Ctrl" or "Alt + Y".
export const formatShortcut = (sc: Shortcut): string => {
  if (isLoneModifier(sc)) return LABEL[sc.key] ?? sc.key
  const parts = [
    sc.ctrl && 'Ctrl',
    sc.alt && 'Alt',
    sc.shift && 'Shift',
    sc.meta && 'Cmd',
    sc.key.length === 1 ? sc.key.toUpperCase() : sc.key,
  ].filter(Boolean)
  return parts.join(' + ')
}

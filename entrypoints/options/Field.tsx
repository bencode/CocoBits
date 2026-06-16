type FieldProps = {
  label: string
  value: string
  type?: 'text' | 'password'
  placeholder?: string
  hint?: string
  onChange: (value: string) => void
}

// Reusable text input row for the settings page.
export const Field = ({ label, value, type = 'text', placeholder, hint, onChange }: FieldProps) => (
  <label style={{ display: 'block', marginBottom: 16 }}>
    <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      style={{ width: '100%', padding: 8, boxSizing: 'border-box', fontSize: 14 }}
    />
    {hint ? <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>{hint}</div> : null}
  </label>
)

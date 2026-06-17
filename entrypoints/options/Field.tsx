type Option = { label: string; value: string }

type FieldProps = {
  label: string
  value: string
  type?: 'text' | 'password' | 'number'
  options?: Option[] // when set, renders a <select> instead of an <input>
  placeholder?: string
  hint?: string
  onChange: (value: string) => void
}

const controlStyle = { width: '100%', padding: 8, boxSizing: 'border-box' as const, fontSize: 14 }

// Reusable settings row: text/password/number input, or a select when options given.
export const Field = ({ label, value, type = 'text', options, placeholder, hint, onChange }: FieldProps) => (
  <label style={{ display: 'block', marginBottom: 16 }}>
    <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
    {options ? (
      <select value={value} onChange={(e) => onChange(e.target.value)} style={controlStyle}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ) : (
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} style={controlStyle} />
    )}
    {hint ? <div style={{ color: '#888', fontSize: 12, marginTop: 4 }}>{hint}</div> : null}
  </label>
)

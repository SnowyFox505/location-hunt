const VARIANTS = {
  primary: {
    background: '#3B82F6',
    color: '#fff',
    border: '1px solid #3B82F6',
    boxShadow: '0 10px 24px -10px rgba(59,130,246,0.75), 0 1px 0 rgba(255,255,255,0.22) inset',
  },
  secondary: {
    background: 'var(--surface-raised)',
    color: '#E6EDF3',
    border: '1px solid var(--line-strong)',
  },
  danger: {
    background: '#EF4444',
    color: '#fff',
    border: '1px solid #EF4444',
    boxShadow: '0 10px 24px -10px rgba(239,68,68,0.7)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text-soft)',
    border: '1px solid var(--line-strong)',
  },
};

const DISABLED = {
  background: 'rgba(255,255,255,0.06)',
  color: '#6E7681',
  border: '1px solid var(--line)',
  boxShadow: 'none',
};

export default function Button({
  children, onClick, disabled, variant = 'primary', className = '', type = 'button', style, loading = false,
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`press w-full font-bold text-base ${className}`}
      style={{
        minHeight: 52,
        padding: '0 24px',
        borderRadius: 14,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...v,
        ...(disabled ? DISABLED : null),
        ...style,
      }}
    >
      {loading && (
        <span
          className="animate-spin"
          style={{ width: 16, height: 16, border: '2px solid currentColor', borderTopColor: 'transparent', borderRadius: '50%' }}
        />
      )}
      {children}
    </button>
  );
}

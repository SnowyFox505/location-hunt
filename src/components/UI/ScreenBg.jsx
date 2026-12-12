// Shared night-map backdrop for all non-game screens.
export default function ScreenBg({ children, scroll = true }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0D1117' }}>
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'url(/bg-home.png)',
        backgroundSize: 'cover', backgroundPosition: 'center',
        opacity: 0.55,
      }} />
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background:
          'radial-gradient(120% 60% at 50% 0%, rgba(59,130,246,0.16) 0%, rgba(13,17,23,0) 60%), linear-gradient(180deg, rgba(13,17,23,0.55) 0%, rgba(13,17,23,0.9) 55%, #0D1117 100%)',
      }} />
      <div
        className="pt-safe relative h-full w-full"
        style={{ zIndex: 1, overflowY: scroll ? 'auto' : 'hidden' }}
      >
        <div className="mx-auto w-full max-w-sm px-4 flex flex-col" style={{ minHeight: '100%', paddingTop: 12, paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function PageHeader({ title, onBack, right }) {
  return (
    <div className="flex items-center gap-1 rise" style={{ minHeight: 56, marginLeft: -8 }}>
      {onBack && (
        <button onClick={onBack} className="icon-btn" aria-label="Zurück">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button>
      )}
      <h1 className="font-display text-white font-bold" style={{ fontSize: '1.375rem', marginLeft: onBack ? 4 : 8 }}>{title}</h1>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

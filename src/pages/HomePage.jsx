import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get, ref } from 'firebase/database';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useUserProfile, DEFAULT_COLOR } from '../hooks/useUserProfile';
import ScreenBg from '../components/UI/ScreenBg';
import Icon from '../components/UI/Icon';

export default function HomePage() {
  const { user, logout } = useAuth();
  const { profile } = useUserProfile(user?.uid);
  const navigate = useNavigate();
  const name = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Spieler';
  const color = profile?.color || DEFAULT_COLOR;
  const initials = (name || '?').slice(0, 2).toUpperCase();

  const [lastSession, setLastSession] = useState(null);

  useEffect(() => {
    const raw = localStorage.getItem('lastSession');
    if (!raw) return;
    try {
      const { sessionId, code, ts } = JSON.parse(raw);
      if (Date.now() - ts > 2 * 60 * 60 * 1000) { localStorage.removeItem('lastSession'); return; }
      get(ref(db, `sessions/${sessionId}/meta/status`)).then((snap) => {
        const status = snap.val();
        if (status && status !== 'ended' && status !== 'closed') {
          setLastSession({ sessionId, code, status });
        } else {
          localStorage.removeItem('lastSession');
        }
      });
    } catch {
      localStorage.removeItem('lastSession');
    }
  }, []);

  const statusLabel = lastSession?.status === 'waiting' ? 'In der Lobby'
    : lastSession?.status === 'hiding' ? 'Versteckphase läuft'
    : 'Spiel läuft';

  async function handleLogout() {
    await logout();
    navigate('/auth');
  }

  return (
    <ScreenBg>
      {/* Top bar */}
      <div className="flex items-center justify-between rise" style={{ minHeight: 56, '--i': 0 }}>
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" className="rounded-xl object-cover" style={{ width: 36, height: 36 }} alt="" />
          <span className="font-display text-white font-bold" style={{ fontSize: '1.05rem' }}>LocationHunt</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handleLogout} className="icon-btn" aria-label="Abmelden" title="Abmelden">
            <Icon name="logout" size={20} />
          </button>
          <button onClick={() => navigate('/settings')} className="press" aria-label="Profil und Einstellungen" style={{ padding: 4, borderRadius: '50%' }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', border: `2px solid ${color}`, overflow: 'hidden',
              display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#161B22',
            }}>
              {profile?.photoBase64
                ? <img src={profile.photoBase64} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                : <span style={{ color: 'white', fontWeight: 700, fontSize: 13 }}>{initials}</span>}
            </div>
          </button>
        </div>
      </div>

      {/* Greeting */}
      <div className="rise" style={{ '--i': 1, marginTop: 'clamp(20px, 5vh, 48px)' }}>
        <p style={{ color: 'var(--text-soft)', fontSize: '0.95rem', marginBottom: 6 }}>Bereit für die nächste Jagd?</p>
        <h1 className="font-display text-white" style={{ fontSize: 'clamp(2.25rem, 11vw, 3rem)', fontWeight: 800, lineHeight: 1.02, textWrap: 'balance', overflowWrap: 'anywhere' }}>
          Hallo, <span style={{ color }}>{name}</span>
        </h1>
        {profile?.stats && (profile.stats.gamesPlayed ?? 0) > 0 && (
          <p className="tnum" style={{ color: 'var(--text-soft)', fontSize: '0.9rem', marginTop: 10 }}>
            {profile.stats.gamesPlayed} {profile.stats.gamesPlayed === 1 ? 'Spiel' : 'Spiele'} · {profile.stats.gamesWon ?? 0} {(profile.stats.gamesWon ?? 0) === 1 ? 'Sieg' : 'Siege'}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3" style={{ marginTop: 'auto', paddingTop: 32 }}>
        {/* Rejoin */}
        {lastSession && (
          <button
            onClick={() => navigate(`/lobby/${lastSession.sessionId}`)}
            className="press rise flex items-center gap-3 text-left"
            style={{
              '--i': 2, padding: '14px 16px', borderRadius: 16,
              background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.45)',
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22C55E', animation: 'livePulse 1.6s ease-out infinite', flexShrink: 0, marginLeft: 4 }} />
            <span className="flex-1 min-w-0">
              <span className="block text-white font-bold" style={{ fontSize: '1rem' }}>Weiterspielen</span>
              <span className="block truncate" style={{ color: '#9FD8B1', fontSize: '0.82rem' }}>
                {statusLabel} · Code <span className="tnum" style={{ color: '#fff', fontWeight: 700, letterSpacing: '0.08em' }}>{lastSession.code}</span>
              </span>
            </span>
            <Icon name="arrowRight" size={20} style={{ color: '#4ADE80' }} />
          </button>
        )}

        {/* Primary: create */}
        <button
          onClick={() => navigate('/create')}
          className="press rise text-left"
          style={{
            '--i': 3, padding: '22px 20px', borderRadius: 20, position: 'relative', overflow: 'hidden',
            background: '#3B82F6', border: '1px solid #60A5FA',
            boxShadow: '0 18px 36px -16px rgba(59,130,246,0.8), 0 1px 0 rgba(255,255,255,0.25) inset',
          }}
        >
          <span className="flex items-start justify-between gap-4">
            <span>
              <span className="block font-display text-white" style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.1 }}>Spiel erstellen</span>
              <span className="block" style={{ color: '#DBEAFE', fontSize: '0.92rem', marginTop: 6 }}>
                Modus wählen, Zone zeichnen, Freunde einladen
              </span>
            </span>
            <span style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <Icon name="plus" size={24} strokeWidth={2.25} />
            </span>
          </span>
        </button>

        {/* Secondary: join */}
        <button
          onClick={() => navigate('/join')}
          className="press rise surface flex items-center gap-4 text-left"
          style={{ '--i': 4, padding: '18px 20px', borderRadius: 20 }}
        >
          <span style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(34,197,94,0.16)', color: '#4ADE80', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon name="qr" size={22} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-display text-white font-bold" style={{ fontSize: '1.2rem' }}>Spiel beitreten</span>
            <span className="block" style={{ color: 'var(--text-soft)', fontSize: '0.88rem', marginTop: 2 }}>Per Code oder QR</span>
          </span>
          <Icon name="arrowRight" size={20} style={{ color: 'var(--text-faint)' }} />
        </button>
      </div>
    </ScreenBg>
  );
}

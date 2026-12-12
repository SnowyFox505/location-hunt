import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/UI/Button';
import Input from '../components/UI/Input';
import ScreenBg from '../components/UI/ScreenBg';

export default function AuthPage() {
  const [tab, setTab] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register, mapError } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (tab === 'register') {
      if (!displayName.trim()) return setError('Bitte gib einen Anzeigenamen ein.');
      if (password !== password2) return setError('Passwörter stimmen nicht überein.');
      if (password.length < 6) return setError('Passwort muss mindestens 6 Zeichen lang sein.');
    }

    setLoading(true);
    try {
      if (tab === 'login') {
        await login(email, password);
        navigate('/home');
      } else {
        await register(displayName, email, password);
        navigate('/verify-email');
      }
    } catch (err) {
      setError(mapError(err));
    } finally {
      setLoading(false);
    }
  }

  function switchTab(t) {
    setTab(t);
    setError('');
  }

  return (
    <ScreenBg>
      <div className="flex-1 flex flex-col justify-center" style={{ paddingTop: 16, paddingBottom: 16 }}>
        <div className="rise" style={{ '--i': 0, marginBottom: 28 }}>
          <img
            src="/logo.png"
            alt=""
            style={{ width: 64, height: 64, borderRadius: 18, objectFit: 'cover', marginBottom: 20, boxShadow: '0 14px 30px -12px rgba(59,130,246,0.6)' }}
          />
          <h1 className="font-display text-white" style={{ fontSize: 'clamp(2.25rem, 11vw, 2.75rem)', fontWeight: 800, lineHeight: 1.02 }}>
            LocationHunt
          </h1>
          <p style={{ color: 'var(--text-soft)', fontSize: '1rem', marginTop: 8 }}>
            Verstecken und Jagen mit GPS, draußen mit Freunden.
          </p>
        </div>

        <div className="surface rise" style={{ '--i': 1, padding: 20 }}>
          <div role="tablist" className="flex" style={{ background: 'rgba(13,17,23,0.7)', borderRadius: 14, padding: 4, marginBottom: 20 }}>
            {['login', 'register'].map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => switchTab(t)}
                className="flex-1 press"
                style={{
                  minHeight: 44, borderRadius: 11, fontSize: '0.92rem', fontWeight: 700,
                  background: tab === t ? '#3B82F6' : 'transparent',
                  color: tab === t ? '#fff' : 'var(--text-soft)',
                }}
              >
                {t === 'login' ? 'Anmelden' : 'Registrieren'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {tab === 'register' && (
              <div style={{ animation: 'fadeInUp 0.3s ease both' }}>
                <Input label="Anzeigename" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Max" autoComplete="nickname" />
              </div>
            )}
            <Input label="E-Mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="max@beispiel.de" autoComplete="email" />
            <Input label="Passwort" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mindestens 6 Zeichen" autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
            {tab === 'register' && (
              <div style={{ animation: 'fadeInUp 0.3s ease both' }}>
                <Input label="Passwort wiederholen" type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder="Noch einmal eingeben" autoComplete="new-password" />
              </div>
            )}

            {error && (
              <div
                key={error}
                role="alert"
                style={{
                  animation: 'shake 0.42s ease both', background: 'rgba(239,68,68,0.14)',
                  border: '1px solid rgba(239,68,68,0.5)', borderRadius: 12, padding: '12px 14px',
                  color: '#FCA5A5', fontSize: '0.9rem',
                }}
              >
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} style={{ marginTop: 4 }}>
              {tab === 'login' ? 'Anmelden' : 'Konto erstellen'}
            </Button>
          </form>
        </div>
      </div>
    </ScreenBg>
  );
}

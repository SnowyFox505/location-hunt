import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ref, set } from 'firebase/database';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useUserProfile, DEFAULT_COLOR } from '../hooks/useUserProfile';
import ScreenBg, { PageHeader } from '../components/UI/ScreenBg';
import Icon from '../components/UI/Icon';

const COLORS = [
  '#3B82F6',
  '#22C55E',
  '#EF4444',
  '#F97316',
  '#A855F7',
  '#EC4899',
  '#EAB308',
  '#06B6D4',
  '#14B8A6',
  '#F43F5E',
];

export default function SettingsPage() {
  const { user, deleteAccount } = useAuth();
  const { profile, saveDisplayName, saveColor, savePhoto, removePhoto } = useUserProfile(user?.uid);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/auth', { replace: true });
    } catch (err) {
      if (err.code === 'auth/requires-recent-login') {
        alert('Sicherheitshinweis: Bitte melde dich ab und erneut an, dann kannst du dein Konto löschen.');
      }
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
    }
  }

  async function handleResetStats() {
    await set(ref(db, `users/${user.uid}/stats`), {
      gamesPlayed: 0, gamesWon: 0, totalDistance: 0, currentStreak: 0, bestStreak: 0,
    });
    setConfirmReset(false);
  }

  useEffect(() => {
    if (!profile) return;
    setName(profile.displayName || user?.displayName || '');
    setColor(profile.color || DEFAULT_COLOR);
    if (profile.photoBase64) setPhotoPreview(profile.photoBase64);
  }, [profile]);

  function handlePhotoSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function handleRemovePhoto() {
    setPhotoPreview(null);
    setPhotoFile(null);
    await removePhoto();
  }

  async function handleSave() {
    setSaving(true);
    try {
      if (photoFile) await savePhoto(photoFile);
      const currentName = profile?.displayName || user?.displayName || '';
      if (name.trim() && name.trim() !== currentName) await saveDisplayName(name.trim());
      if (color !== (profile?.color || DEFAULT_COLOR)) await saveColor(color);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const initials = (name || '?').slice(0, 2).toUpperCase();

  const COLOR_NAMES = ['Blau', 'Grün', 'Rot', 'Orange', 'Violett', 'Pink', 'Gelb', 'Türkis', 'Petrol', 'Rose'];
  const stats = profile?.stats;

  return (
    <ScreenBg>
      <PageHeader title="Profil" onBack={() => navigate(-1)} />

      {/* Avatar */}
      <div className="flex items-center gap-4 rise" style={{ '--i': 1, margin: '12px 0 24px' }}>
        <div style={{
          width: 88, height: 88, borderRadius: '50%', border: `3px solid ${color}`, overflow: 'hidden', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#161B22',
          boxShadow: `0 0 0 5px ${color}26`,
        }}>
          {photoPreview
            ? <img src={photoPreview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Profilbild" />
            : <span className="font-display" style={{ color: 'white', fontWeight: 800, fontSize: 32 }}>{initials}</span>}
        </div>
        <div className="flex flex-col items-start gap-1">
          <button onClick={() => fileInputRef.current?.click()} className="press" style={{ minHeight: 40, color: '#93C5FD', fontWeight: 600, fontSize: '0.95rem' }}>
            {photoPreview ? 'Foto ändern' : 'Foto hochladen'}
          </button>
          {photoPreview && (
            <button onClick={handleRemovePhoto} className="press" style={{ minHeight: 40, color: '#FCA5A5', fontWeight: 600, fontSize: '0.95rem' }}>
              Foto entfernen
            </button>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoSelect} className="hidden" />
      </div>

      <div className="flex flex-col gap-5">
        {/* Name */}
        <div className="rise" style={{ '--i': 2 }}>
          <label htmlFor="profile-name" className="label">Name</label>
          <input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Dein Name" className="field" />
        </div>

        {/* Color */}
        <div className="rise" style={{ '--i': 3 }}>
          <span className="label">Deine Farbe auf der Karte</span>
          <div role="radiogroup" aria-label="Farbe" className="surface" style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, justifyItems: 'center' }}>
            {COLORS.map((c, i) => (
              <button
                key={c}
                role="radio"
                aria-checked={c === color}
                aria-label={COLOR_NAMES[i]}
                onClick={() => setColor(c)}
                className="press"
                style={{
                  background: c, width: 48, height: 48, borderRadius: '50%',
                  border: '3px solid #0D1117',
                  boxShadow: c === color ? `0 0 0 3px ${c}, 0 0 0 5px rgba(255,255,255,0.9)` : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
                }}
              >
                {c === color && <Icon name="check" size={20} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="rise" style={{ '--i': 4 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
              <span className="label" style={{ marginBottom: 0 }}>Statistiken</span>
              {!confirmReset ? (
                <button onClick={() => setConfirmReset(true)} style={{ color: '#F87171', fontSize: '0.8rem', fontWeight: 600, minHeight: 36, padding: '0 4px' }}>
                  Zurücksetzen
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <span style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>Wirklich?</span>
                  <button onClick={handleResetStats} style={{ color: '#F87171', fontSize: '0.85rem', fontWeight: 700, minHeight: 36, padding: '0 6px' }}>Ja</button>
                  <button onClick={() => setConfirmReset(false)} style={{ color: 'var(--text-soft)', fontSize: '0.85rem', minHeight: 36, padding: '0 6px' }}>Nein</button>
                </div>
              )}
            </div>

            <div className="surface" style={{ padding: 6 }}>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {[
                  { icon: 'gamepad', value: stats.gamesPlayed ?? 0, label: 'Spiele' },
                  { icon: 'trophy', value: stats.gamesWon ?? 0, label: 'Siege' },
                  { icon: 'route', value: `${((stats.totalDistance ?? 0) / 1000).toFixed(1)} km`, label: 'Strecke' },
                ].map(({ icon, value, label }) => (
                  <div key={label} style={{ padding: '14px 8px', textAlign: 'center' }}>
                    <Icon name={icon} size={20} style={{ color: '#93C5FD', margin: '0 auto 8px' }} />
                    <div className="font-display tnum text-white" style={{ fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.1 }}>{value}</div>
                    <div style={{ color: 'var(--text-soft)', fontSize: '0.78rem', marginTop: 4 }}>{label}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-3" style={{ borderTop: '1px solid var(--line)', padding: '14px 14px' }}>
                <Icon name="flame" size={22} style={{ color: '#FB923C' }} />
                <div className="flex-1">
                  <div className="text-white" style={{ fontSize: '0.9rem', fontWeight: 600 }}>Hider-Serie</div>
                  <div style={{ color: 'var(--text-soft)', fontSize: '0.78rem' }}>Spiele in Folge ohne gefangen zu werden</div>
                </div>
                <div className="text-right">
                  <div className="font-display tnum text-white" style={{ fontWeight: 800, fontSize: '1.3rem', lineHeight: 1 }}>{stats.currentStreak ?? 0}</div>
                  <div style={{ color: '#FACC15', fontSize: '0.75rem', marginTop: 4 }}>Rekord {stats.bestStreak ?? 0}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="rise" style={{ '--i': 5 }}>
          <button
            onClick={handleSave}
            disabled={saving}
            className="press w-full font-bold"
            style={{
              minHeight: 54, borderRadius: 14, color: '#fff', fontSize: '1rem', opacity: saving ? 0.6 : 1,
              background: saved ? '#16A34A' : '#3B82F6',
              boxShadow: `0 10px 24px -10px ${saved ? 'rgba(34,197,94,0.7)' : 'rgba(59,130,246,0.75)'}`,
              transition: 'background 0.25s var(--ease-out), box-shadow 0.25s var(--ease-out)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {saved ? <><Icon name="check" size={20} strokeWidth={2.5} /> Gespeichert</> : saving ? 'Speichert…' : 'Speichern'}
          </button>

          <button
            onClick={() => setShowDeleteModal(true)}
            className="press w-full"
            style={{
              marginTop: 28, minHeight: 48, borderRadius: 14, fontWeight: 600, fontSize: '0.92rem',
              color: '#F87171', background: 'transparent', border: '1px solid rgba(239,68,68,0.3)',
            }}
          >
            Konto löschen
          </button>
        </div>
      </div>

      {showDeleteModal && (
        <div
          onClick={() => !deleting && setShowDeleteModal(false)}
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.78)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeIn 0.2s ease both' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 360, background: '#161B22', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 22, padding: 24, animation: 'scaleIn 0.22s var(--ease-out) both' }}
          >
            <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(239,68,68,0.15)', color: '#F87171', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Icon name="warn" size={24} />
            </div>
            <h2 className="font-display text-white" style={{ fontWeight: 800, fontSize: '1.3rem', marginBottom: 8 }}>Konto wirklich löschen?</h2>
            <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', lineHeight: 1.55, marginBottom: 22 }}>
              Dein Konto, alle gespeicherten Zonen und Statistiken werden <strong style={{ color: '#fff' }}>unwiderruflich</strong> gelöscht.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)} disabled={deleting} className="press flex-1" style={{ minHeight: 48, borderRadius: 12, color: '#E6EDF3', fontWeight: 600, border: '1px solid var(--line-strong)' }}>
                Abbrechen
              </button>
              <button onClick={handleDeleteAccount} disabled={deleting} className="press flex-1" style={{ minHeight: 48, borderRadius: 12, background: '#EF4444', color: '#fff', fontWeight: 700, opacity: deleting ? 0.6 : 1 }}>
                {deleting ? 'Löschen…' : 'Ja, löschen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ScreenBg>
  );
}

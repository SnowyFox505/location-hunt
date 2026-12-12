import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ref, set, remove, onValue } from 'firebase/database';
import { QRCodeSVG } from 'qrcode.react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useGame, GameProvider } from '../contexts/GameContext';
import { useSession } from '../hooks/useSession';
import Button from '../components/UI/Button';
import ScreenBg from '../components/UI/ScreenBg';
import Icon from '../components/UI/Icon';

const GAME_DURATION_OPTIONS = [5, 10, 15, 20, 30, 45, 60];
const HIDING_DURATION_OPTIONS = [1, 2, 3, 5, 10];

const MODE_META = {
  classic:   { icon: 'gamepad', label: 'Klassisch' },
  zombie:    { icon: 'skull',   label: 'Zombie' },
  shrink:    { icon: 'shrink',  label: 'Schrumpfzone' },
  ghost:     { icon: 'ghost',   label: 'Unsichtbar' },
  abilities: { icon: 'bolt',    label: 'Fähigkeiten' },
};

function KickModal({ reason, sessionCode, onConfirm }) {
  const isDisconnect = reason === 'disconnect';
  return (
    <div role="dialog" aria-modal="true" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.78)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeIn 0.2s ease both' }}>
      <div className="surface w-full max-w-sm" style={{ padding: 24, background: '#161B22', animation: 'scaleIn 0.25s var(--ease-out) both' }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(249,115,22,0.15)', color: '#FB923C', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <Icon name={isDisconnect ? 'signal' : 'logout'} size={24} />
        </div>
        <h2 className="font-display text-white" style={{ fontWeight: 800, fontSize: '1.3rem', marginBottom: 8 }}>
          {isDisconnect ? 'Verbindung unterbrochen' : 'Lobby geschlossen'}
        </h2>
        <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', lineHeight: 1.55, marginBottom: 20 }}>
          {isDisconnect
            ? 'Die Verbindung zum Server wurde unterbrochen. Du kannst versuchen, der Session erneut beizutreten.'
            : 'Der Host hat die Lobby geschlossen.'}
        </p>
        {isDisconnect && sessionCode && (
          <p className="tnum" style={{ color: '#93C5FD', fontSize: '0.9rem', fontWeight: 700, marginBottom: 16 }}>Code: {sessionCode}</p>
        )}
        <Button onClick={onConfirm}>Zur Startseite</Button>
      </div>
    </div>
  );
}

function assignRandomRoles(players) {
  const uids = players.map((p) => p.uid);
  const shuffled = [...uids].sort(() => Math.random() - 0.5);
  const roles = {};
  const seekerCount = Math.max(1, Math.floor(uids.length / 3));
  shuffled.forEach((uid, i) => {
    roles[uid] = i < seekerCount ? 'seeker' : 'hider';
  });
  return roles;
}

function LobbyContent() {
  const { sessionId } = useParams();
  const { meta, players, loading } = useGame();
  const { user } = useAuth();
  const { startGame, setPlayerRole, updateSettings, transferHost } = useSession();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [kickReason, setKickReason] = useState(null);
  const [editingSettings, setEditingSettings] = useState(false);
  const [localSettings, setLocalSettings] = useState({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [newlyJoinedUids, setNewlyJoinedUids] = useState(new Set());
  const [showQr, setShowQr] = useState(false);
  const prevPlayerUidsRef = useRef(new Set());

  const randomRoles = !!meta?.randomRoles;
  const connectedRef = useRef(false);

  // Detect newly joined players and flash their row green
  useEffect(() => {
    const currentUids = new Set(players.map((p) => p.uid));
    const newUids = [...currentUids].filter((uid) => !prevPlayerUidsRef.current.has(uid));
    if (newUids.length > 0 && prevPlayerUidsRef.current.size > 0) {
      setNewlyJoinedUids(new Set(newUids));
      setTimeout(() => setNewlyJoinedUids(new Set()), 1500);
    }
    prevPlayerUidsRef.current = currentUids;
  }, [players.length]);

  useEffect(() => {
    const connRef = ref(db, '.info/connected');
    const unsub = onValue(connRef, (snap) => {
      const isConnected = snap.val();
      if (connectedRef.current && !isConnected && !kickReason) setKickReason('disconnect');
      connectedRef.current = !!isConnected;
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!loading && meta?.status === 'hiding') navigate(`/game/${sessionId}/role-reveal`, { replace: true });
    if (!loading && meta?.status === 'playing') navigate(`/game/${sessionId}/play`, { replace: true });
    if (!loading && meta?.status === 'ended') navigate(`/game/${sessionId}/end`, { replace: true });
    if (!loading && meta?.status === 'closed' && meta?.host !== user.uid) setKickReason('closed');
    if (!loading && !meta && connectedRef.current) setKickReason('disconnect');
  }, [meta?.status, loading]);

  if (loading || (!meta && !kickReason)) {
    return <div className="flex items-center justify-center h-full bg-game-bg"><div className="w-8 h-8 border-2 border-game-blue border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (kickReason) {
    return (
      <div className="flex items-center justify-center h-full bg-game-bg">
        <KickModal reason={kickReason} sessionCode={meta?.code} onConfirm={() => navigate('/home', { replace: true })} />
      </div>
    );
  }

  const isHost = meta.host === user.uid;
  const inviteLink = `${window.location.origin}/join/${meta.code}`;
  const hiders = players.filter((p) => p.role === 'hider');
  const seekers = players.filter((p) => p.role === 'seeker');
  const canStart = randomRoles ? players.length >= 2 : (hiders.length >= 1 && seekers.length >= 1);

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleStart() {
    setStarting(true);
    try {
      const roleAssignments = randomRoles ? assignRandomRoles(players) : null;
      await startGame(sessionId, meta.settings, roleAssignments, meta.gameMode);
      navigate(`/game/${sessionId}/role-reveal`);
    } catch {
      setStarting(false);
    }
  }

  async function handleHostLeave() {
    await set(ref(db, `sessions/${sessionId}/meta/status`), 'closed');
    localStorage.removeItem('lastSession');
    navigate('/home', { replace: true });
  }

  async function handlePlayerLeave() {
    await remove(ref(db, `sessions/${sessionId}/players/${user.uid}`));
    localStorage.removeItem('lastSession');
    navigate('/home', { replace: true });
  }

  function openEditSettings() {
    setLocalSettings({ ...meta.settings });
    setEditingSettings(true);
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    await updateSettings(sessionId, localSettings);
    setSavingSettings(false);
    setEditingSettings(false);
  }

  async function handleTransferHost(newHostUid) {
    await transferHost(sessionId, newHostUid);
  }

  const modeMeta = MODE_META[meta.gameMode] || MODE_META.classic;
  const roleHint = !canStart
    ? (randomRoles ? 'Mindestens 2 Spieler nötig' : 'Mindestens 1 Hider und 1 Seeker nötig')
    : null;

  return (
    <ScreenBg>
      {/* Header */}
      <div className="flex items-center gap-1 rise" style={{ minHeight: 56, marginLeft: -8, '--i': 0 }}>
        <button onClick={isHost ? handleHostLeave : handlePlayerLeave} className="icon-btn" aria-label={isHost ? 'Lobby schließen' : 'Lobby verlassen'}>
          <Icon name="arrowLeft" size={22} />
        </button>
        <h1 className="font-display text-white font-bold" style={{ fontSize: '1.375rem', marginLeft: 4 }}>Lobby</h1>
        <span className="ml-auto flex items-center gap-2" style={{ color: 'var(--text-soft)', fontSize: '0.85rem', marginRight: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', animation: 'livePulse 1.6s ease-out infinite' }} />
          Wartet auf Start
        </span>
      </div>

      <div className="flex flex-col gap-3 flex-1" style={{ marginTop: 8 }}>
        {/* Code */}
        <div className="surface rise" style={{ '--i': 1, padding: '20px 20px 16px' }}>
          <p style={{ color: 'var(--text-soft)', fontSize: '0.85rem', fontWeight: 600 }}>Session-Code</p>
          <p className="font-display tnum text-white" style={{ fontSize: 'clamp(2.5rem, 13vw, 3.25rem)', fontWeight: 800, letterSpacing: '0.14em', lineHeight: 1.1, margin: '6px 0 14px' }}>
            {meta.code}
          </p>
          <div className="flex gap-2">
            <button onClick={handleCopy} className="press flex-1 flex items-center justify-center gap-2" style={{
              minHeight: 46, borderRadius: 12, fontWeight: 600, fontSize: '0.9rem',
              color: copied ? '#4ADE80' : '#E6EDF3',
              background: copied ? 'rgba(34,197,94,0.14)' : 'rgba(255,255,255,0.06)',
              border: `1px solid ${copied ? 'rgba(34,197,94,0.5)' : 'var(--line-strong)'}`,
            }}>
              <Icon name={copied ? 'check' : 'copy'} size={18} />
              {copied ? 'Link kopiert' : 'Einladungslink'}
            </button>
            <button onClick={() => setShowQr(true)} className="press flex-1 flex items-center justify-center gap-2" style={{
              minHeight: 46, borderRadius: 12, fontWeight: 600, fontSize: '0.9rem', color: '#E6EDF3',
              background: 'rgba(255,255,255,0.06)', border: '1px solid var(--line-strong)',
            }}>
              <Icon name="qr" size={18} />
              QR-Code
            </button>
          </div>
        </div>

        {/* Game settings */}
        <div className="surface rise" style={{ '--i': 2, padding: 16 }}>
          {!editingSettings ? (
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { icon: modeMeta.icon, text: modeMeta.label, strong: true },
                  { icon: 'timer', text: `${meta.settings?.gameDuration} Min` },
                  { icon: 'eyeOff', text: `${meta.settings?.hidingDuration} Min Versteck` },
                  ...(meta.gameMode !== 'ghost' ? [{ icon: 'radar', text: `Ping ${meta.settings?.pingInterval} Min` }] : []),
                ].map((c) => (
                  <span key={c.text} className="inline-flex items-center gap-1.5" style={{
                    minHeight: 32, padding: '0 10px', borderRadius: 10, fontSize: '0.82rem', fontWeight: c.strong ? 700 : 500,
                    color: c.strong ? '#fff' : 'var(--text-soft)',
                    background: c.strong ? 'rgba(59,130,246,0.22)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${c.strong ? 'rgba(96,165,250,0.5)' : 'var(--line)'}`,
                  }}>
                    <Icon name={c.icon} size={16} />{c.text}
                  </span>
                ))}
              </div>
              {isHost && (
                <button onClick={openEditSettings} className="icon-btn" style={{ marginTop: -6, marginRight: -6 }} aria-label="Einstellungen bearbeiten">
                  <Icon name="pencil" size={18} />
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-4" style={{ animation: 'fadeInUp 0.25s var(--ease-out) both' }}>
              <div className="flex items-center justify-between">
                <p className="font-display text-white" style={{ fontWeight: 700, fontSize: '1.05rem' }}>Einstellungen</p>
                <button onClick={() => setEditingSettings(false)} className="icon-btn" style={{ marginRight: -8 }} aria-label="Schließen"><Icon name="x" size={18} /></button>
              </div>

              <div>
                <span className="label">Spielzeit in Minuten</span>
                <div className="chip-grid cols-4">
                  {GAME_DURATION_OPTIONS.map((v) => (
                    <button key={v} className="chip" aria-pressed={localSettings.gameDuration === v} onClick={() => setLocalSettings((s) => ({ ...s, gameDuration: v }))}>{v}</button>
                  ))}
                </div>
              </div>

              <div>
                <span className="label">Versteckzeit in Minuten</span>
                <div className="chip-grid cols-5">
                  {HIDING_DURATION_OPTIONS.map((v) => (
                    <button key={v} className="chip" aria-pressed={localSettings.hidingDuration === v} onClick={() => setLocalSettings((s) => ({ ...s, hidingDuration: v }))}>{v}</button>
                  ))}
                </div>
              </div>

              {meta.gameMode !== 'ghost' && (
                <div>
                  <label htmlFor="lobby-ping" className="label">Ping-Intervall</label>
                  <select id="lobby-ping" value={localSettings.pingInterval} onChange={(e) => setLocalSettings((s) => ({ ...s, pingInterval: Number(e.target.value) }))} className="field">
                    {[1, 2, 3, 4, 5].map((v) => (<option key={v} value={v}>{v} Minute{v > 1 ? 'n' : ''}</option>))}
                  </select>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setEditingSettings(false)}>Abbrechen</Button>
                <Button onClick={handleSaveSettings} loading={savingSettings}>Speichern</Button>
              </div>
            </div>
          )}
        </div>

        {/* Random roles */}
        {isHost && (
          <div className="surface rise flex items-center justify-between gap-4" style={{ '--i': 3, padding: '14px 16px' }}>
            <div>
              <p className="text-white" style={{ fontWeight: 600, fontSize: '0.95rem' }}>Zufällige Rollen</p>
              <p style={{ color: 'var(--text-soft)', fontSize: '0.82rem', marginTop: 2 }}>
                {randomRoles ? 'Rollen werden beim Start verteilt' : 'Du weist die Rollen selbst zu'}
              </p>
            </div>
            <button
              role="switch"
              aria-checked={randomRoles}
              aria-label="Zufällige Rollen"
              onClick={() => set(ref(db, `sessions/${sessionId}/meta/randomRoles`), !randomRoles)}
              className="shrink-0"
              style={{ position: 'relative', width: 52, height: 32, borderRadius: 16, background: randomRoles ? '#3B82F6' : '#30363D', transition: 'background 0.2s var(--ease-out)', cursor: 'pointer' }}
            >
              <span style={{ position: 'absolute', top: 3, left: 3, width: 26, height: 26, borderRadius: '50%', background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.35)', transition: 'transform 0.25s var(--ease-out)', transform: randomRoles ? 'translateX(20px)' : 'none' }} />
            </button>
          </div>
        )}

        {/* Players */}
        <div className="surface rise" style={{ '--i': 4, padding: '14px 8px 8px' }}>
          <div className="flex items-center gap-2" style={{ padding: '0 10px 8px' }}>
            <Icon name="users" size={18} style={{ color: 'var(--text-soft)' }} />
            <h2 className="font-display text-white" style={{ fontWeight: 700, fontSize: '1.05rem' }}>Spieler</h2>
            <span className="tnum" style={{ color: 'var(--text-soft)', fontSize: '0.9rem' }}>{players.length}</span>
          </div>
          <ul className="flex flex-col" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {players.map((p, i) => (
              <li key={p.uid} className="flex items-center justify-between gap-2"
                style={{
                  padding: '8px 10px', borderRadius: 12, minHeight: 56,
                  animation: newlyJoinedUids.has(p.uid) ? 'joinFlash 1.5s ease both' : `slideInRight 0.35s ${i * 0.06}s var(--ease-out) both`,
                  opacity: newlyJoinedUids.has(p.uid) ? 1 : 0,
                }}>
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="rounded-full flex items-center justify-center text-white shrink-0"
                    style={{ width: 38, height: 38, fontSize: 13, fontWeight: 700, backgroundColor: p.color || '#3B82F6', border: '2px solid rgba(255,255,255,0.18)' }}>
                    {(p.name || '?').slice(0, 2).toUpperCase()}
                  </div>
                  <span className="truncate text-white" style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                    {p.name}
                    {p.uid === user.uid && <span style={{ color: 'var(--text-faint)', fontWeight: 400, marginLeft: 6 }}>(du)</span>}
                  </span>
                  {p.uid === meta.host && <span title="Host" style={{ color: '#FACC15', display: 'inline-flex' }}><Icon name="crown" size={16} style={{ fill: 'currentColor' }} /></span>}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isHost && p.uid !== meta.host && (
                    <button onClick={() => handleTransferHost(p.uid)} className="press" title="Host-Rolle übertragen" aria-label={`Host-Rolle an ${p.name} übertragen`}
                      style={{ minHeight: 44, padding: '0 10px', color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 600, borderRadius: 10 }}>
                      Host machen
                    </button>
                  )}

                  {randomRoles ? (
                    <span style={{ minWidth: 56, textAlign: 'center', fontSize: '0.8rem', fontWeight: 700, padding: '6px 10px', borderRadius: 999, border: '1px solid var(--line-strong)', color: 'var(--text-soft)' }}>???</span>
                  ) : isHost ? (
                    <select value={p.role || 'hider'} onChange={(e) => setPlayerRole(sessionId, p.uid, e.target.value)} aria-label={`Rolle von ${p.name}`}
                      className="field" style={{ width: 'auto', minHeight: 44, padding: '0 10px', fontSize: '0.85rem', fontWeight: 600, color: p.role === 'seeker' ? '#FCA5A5' : '#86EFAC' }}>
                      <option value="hider">Hider</option>
                      <option value="seeker">Seeker</option>
                    </select>
                  ) : (
                    <span style={{
                      fontSize: '0.8rem', fontWeight: 700, padding: '6px 12px', borderRadius: 999,
                      color: p.role === 'seeker' ? '#FCA5A5' : '#86EFAC',
                      background: p.role === 'seeker' ? 'rgba(239,68,68,0.14)' : 'rgba(34,197,94,0.14)',
                      border: `1px solid ${p.role === 'seeker' ? 'rgba(239,68,68,0.4)' : 'rgba(34,197,94,0.4)'}`,
                    }}>
                      {p.role === 'seeker' ? 'Seeker' : 'Hider'}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom action */}
      <div style={{ position: 'sticky', bottom: 0, marginTop: 16, paddingTop: 12, background: 'linear-gradient(180deg, rgba(13,17,23,0) 0%, #0D1117 40%)' }}>
        {isHost ? (
          <>
            {roleHint && <p role="status" style={{ color: 'var(--text-soft)', fontSize: '0.85rem', textAlign: 'center', marginBottom: 10 }}>{roleHint}</p>}
            <Button onClick={handleStart} disabled={!canStart} loading={starting}>
              {starting ? 'Spiel wird gestartet…' : 'Spiel starten'}
              {!starting && <Icon name="arrowRight" size={20} />}
            </Button>
          </>
        ) : (
          <div className="flex items-center justify-center gap-3" style={{ minHeight: 52, color: 'var(--text-soft)', fontSize: '0.95rem' }}>
            <span className="animate-spin" style={{ width: 18, height: 18, border: '2px solid #3B82F6', borderTopColor: 'transparent', borderRadius: '50%' }} />
            Warten auf den Host …
          </div>
        )}
      </div>

      {/* QR code modal */}
      {showQr && (
        <div
          onClick={() => setShowQr(false)}
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.82)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeIn 0.2s ease both' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#fff', borderRadius: 24, padding: 28, textAlign: 'center', animation: 'scaleIn 0.22s var(--ease-out) both' }}>
            <QRCodeSVG value={meta.code} size={208} />
            <p className="font-display tnum" style={{ color: '#0D1117', fontWeight: 800, fontSize: '1.75rem', letterSpacing: '0.2em', marginTop: 16 }}>{meta.code}</p>
            <p style={{ color: '#57606A', fontSize: '0.85rem', marginTop: 6 }}>In der App unter „Spiel beitreten“ scannen</p>
          </div>
        </div>
      )}
    </ScreenBg>
  );
}

export default function LobbyPage() {
  const { sessionId } = useParams();
  return (
    <GameProvider sessionId={sessionId}>
      <LobbyContent />
    </GameProvider>
  );
}

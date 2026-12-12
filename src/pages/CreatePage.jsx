import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSession } from '../hooks/useSession';
import { useZones } from '../hooks/useZones';
import ZoneDrawer from '../components/Map/ZoneDrawer';
import Button from '../components/UI/Button';
import ScreenBg from '../components/UI/ScreenBg';
import Icon from '../components/UI/Icon';

const GAME_DURATION_OPTIONS = [5, 10, 15, 20, 30, 45, 60];
const HIDING_DURATION_OPTIONS = [1, 2, 3, 5, 10];

function ZoneLibrary({ uid, currentPolygon, onLoad, onClose }) {
  const { zones, loading, saveZone, deleteZone, generateShareCode, importByCode } = useZones(uid);
  const [tab, setTab] = useState('my');
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);
  const [generatingCode, setGeneratingCode] = useState(null);

  async function handleSave() {
    if (!saveName.trim()) return;
    if (!currentPolygon || currentPolygon.length < 3) return;
    setSaving(true);
    await saveZone(saveName, currentPolygon);
    setSaveName('');
    setSaving(false);
  }

  async function handleShare(zoneId) {
    setGeneratingCode(zoneId);
    try {
      const code = await generateShareCode(zoneId);
      await navigator.clipboard.writeText(code).catch(() => {});
      setCopiedCode(zoneId);
      setTimeout(() => setCopiedCode(null), 3000);
    } finally {
      setGeneratingCode(null);
    }
  }

  async function handleImport() {
    if (!importCode.trim()) return;
    setImporting(true);
    setImportError('');
    try {
      const zone = await importByCode(importCode);
      onLoad(zone.polygon, zone.name);
      onClose();
    } catch (e) {
      setImportError(e.message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <div
        style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000, animation: 'fadeIn 0.2s ease both' }}
        onClick={onClose}
      />
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 2001,
        backgroundColor: '#161B22', borderTop: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 -20px 40px -20px rgba(0,0,0,0.6)',
        borderRadius: '20px 20px 0 0', maxHeight: '75vh',
        display: 'flex', flexDirection: 'column',
        animation: 'slideInUp 0.35s var(--ease-out) both',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#30363D' }} />
        </div>
        <div className="flex items-center justify-between px-4 pb-3">
          <h2 className="font-display text-game-text font-bold text-lg">Zonen-Bibliothek</h2>
          <button onClick={onClose} className="icon-btn" aria-label="Schließen"><Icon name="x" size={20} /></button>
        </div>
        <div className="flex mx-4 mb-3 bg-game-bg rounded-xl p-1">
          {[['my', 'Meine Zonen'], ['import', 'Importieren']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === key ? 'bg-game-blue text-white' : 'text-game-muted hover:text-game-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto flex-1 px-4 pb-6">
          {tab === 'my' && (
            <div className="flex flex-col gap-3">
              {currentPolygon && currentPolygon.length >= 3 && (
                <div className="bg-game-bg rounded-xl p-3 border border-game-border">
                  <p className="text-game-muted text-xs mb-2">Aktuelle Zone speichern</p>
                  <div className="flex gap-2">
                    <input
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                      placeholder="Name der Zone..."
                      className="flex-1 bg-game-card border border-game-border rounded-lg px-3 py-2 text-game-text text-sm placeholder-game-muted focus:outline-none focus:border-game-blue"
                      onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                    />
                    <button
                      onClick={handleSave}
                      disabled={!saveName.trim() || saving}
                      className="px-4 py-2 bg-game-blue rounded-lg text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      {saving ? '...' : 'Speichern'}
                    </button>
                  </div>
                </div>
              )}
              {loading && <p className="text-game-muted text-sm text-center py-4">Laden...</p>}
              {!loading && zones.length === 0 && (
                <p className="text-game-muted text-sm text-center py-6">Noch keine gespeicherten Zonen.</p>
              )}
              {zones.map((zone, i) => (
                <div key={zone.id} className="bg-game-bg rounded-xl p-3 border border-game-border"
                  style={{ animation: `fadeInUp 0.3s ${i * 0.06}s ease both`, opacity: 0 }}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-game-text font-semibold text-sm">{zone.name}</p>
                    <p className="text-game-muted text-xs">{zone.polygon?.length} Punkte</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { onLoad(zone.polygon, zone.name); onClose(); }}
                      className="flex-1 py-2 bg-game-blue rounded-lg text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      Laden
                    </button>
                    <button
                      onClick={() => handleShare(zone.id)}
                      disabled={generatingCode === zone.id}
                      className={`flex-1 py-2 min-h-[40px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        copiedCode === zone.id
                          ? 'bg-game-green/20 border-game-green text-game-green'
                          : 'border-game-border text-game-muted hover:border-game-blue'
                      }`}
                    >
                      {copiedCode === zone.id ? `Code: ${zone.shareCode}` : generatingCode === zone.id ? '...' : zone.shareCode ? 'Code kopieren' : 'Teilen'}
                    </button>
                    <button
                      onClick={() => deleteZone(zone.id)}
                      aria-label={`Zone ${zone.name} löschen`}
                      className="px-3 py-1.5 rounded-lg text-game-red border border-game-border hover:border-game-red text-xs cursor-pointer flex items-center"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                  {zone.shareCode && copiedCode !== zone.id && (
                    <p className="text-game-muted text-xs mt-1.5">Code: <span className="text-game-blue font-mono">{zone.shareCode}</span></p>
                  )}
                </div>
              ))}
            </div>
          )}
          {tab === 'import' && (
            <div className="flex flex-col gap-3">
              <p className="text-game-muted text-sm">Gib den 6-stelligen Code ein, den dir jemand geteilt hat.</p>
              <input
                value={importCode}
                onChange={(e) => setImportCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="z.B. XK92PL"
                className="bg-game-card border border-game-border rounded-lg px-4 py-3 text-game-text text-center font-bold tracking-[0.3em] text-xl placeholder-game-muted focus:outline-none focus:border-game-blue"
              />
              {importError && <p className="text-game-red text-sm">{importError}</p>}
              <Button onClick={handleImport} disabled={importCode.length < 6 || importing}>
                {importing ? 'Wird geladen...' : 'Zone importieren'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const STEP_TITLES = ['Modus', 'Einstellungen', 'Zone'];
const ProgressDots = ({ current }) => (
  <div className="flex items-center gap-2" role="img" aria-label={`Schritt ${current} von 3: ${STEP_TITLES[current - 1]}`}>
    <span className="tnum" style={{ color: 'var(--text-soft)', fontSize: '0.8rem', fontWeight: 600 }}>{current} / 3</span>
    <div className="flex gap-1.5">
      {[1, 2, 3].map((n) => (
        <div key={n} style={{
          width: n === current ? 22 : 8, height: 8, borderRadius: 4,
          background: n <= current ? '#3B82F6' : 'rgba(255,255,255,0.16)',
          transition: 'all 0.3s var(--ease-out)',
        }} />
      ))}
    </div>
  </div>
);

const StepHeader = ({ title, onBack, current }) => (
  <div className="flex items-center gap-1 rise" style={{ minHeight: 56, marginLeft: -8 }}>
    <button onClick={onBack} className="icon-btn" aria-label="Zurück"><Icon name="arrowLeft" size={22} /></button>
    <h1 className="font-display text-white font-bold" style={{ fontSize: '1.375rem', marginLeft: 4 }}>{title}</h1>
    <div className="ml-auto" style={{ marginRight: 8 }}><ProgressDots current={current} /></div>
  </div>
);

const SettingGroup = ({ title, hint, i, children }) => (
  <section className="surface rise" style={{ '--i': i, padding: 18 }}>
    <h2 className="font-display text-white" style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 12 }}>{title}</h2>
    {children}
    {hint && <p style={{ color: 'var(--text-soft)', fontSize: '0.85rem', marginTop: 10, lineHeight: 1.5 }}>{hint}</p>}
  </section>
);


export default function CreatePage() {
  const [step, setStep] = useState(1);
  const [gameMode, setGameMode] = useState('classic');
  const [openInfo, setOpenInfo] = useState(null);
  const [settings, setSettings] = useState({
    gameDuration: 20,
    hidingDuration: 3,
    pingInterval: 3,
  });
  const [polygon, setPolygon] = useState(null);
  const [gpsCenter, setGpsCenter] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showLibrary, setShowLibrary] = useState(false);
  const { user } = useAuth();
  const { createSession } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => setGpsCenter([pos.coords.latitude, pos.coords.longitude]),
      () => setGpsCenter([51.505, -0.09])
    );
  }, []);

  async function handleCreate() {
    if (!polygon || polygon.length < 3) {
      setError('Bitte zeichne eine Spielzone mit mindestens 3 Punkten.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { sessionId } = await createSession(user.uid, user.displayName || user.email, settings, polygon, gameMode);
      navigate(`/lobby/${sessionId}`);
    } catch {
      setError('Fehler beim Erstellen der Session. Bitte versuche es erneut.');
      setLoading(false);
    }
  }

  const modes = [
    {
      key: 'classic', icon: 'gamepad', label: 'Klassisch',
      tagline: 'Das originale GPS-Versteckspiel',
      desc: 'Das originale Versteckspiel — Hider verstecken sich, Seeker spüren sie per GPS-Pings auf. Wer zuerst alle Hider findet, gewinnt.',
    },
    {
      key: 'zombie', icon: 'skull', label: 'Zombie',
      tagline: 'Wer gefangen wird, jagt mit',
      desc: 'Einmal gefangen, immer auf der falschen Seite. Wer als Hider geschnappt wird, wechselt sofort die Seite und jagt von nun an seine ehemaligen Mitspieler. Das Gleichgewicht kann in Sekunden kippen – aus einem Seeker werden zwei, aus zwei werden vier. Das Spiel endet wenn der letzte freie Hider gefangen ist oder die Zeit abläuft.',
    },
    {
      key: 'shrink', icon: 'shrink', label: 'Schrumpfzone',
      tagline: 'Die Zone wird immer enger',
      desc: 'Die Zone gibt euch keine Zeit zum Entspannen. Alle 2 Minuten zieht sich die Spielzone zusammen – unaufhaltsam, wie bei Battle Royale. Wer außerhalb der neuen Zone erwischt wird, ist für alle Spieler sichtbar. Je länger das Spiel dauert, desto enger wird es – und desto schwieriger wird es sich zu verstecken.',
    },
    {
      key: 'ghost', icon: 'ghost', label: 'Unsichtbar',
      tagline: 'Kein Ping, nur ein Radar',
      desc: 'Vergiss alles was du über Pings weißt. Im Unsichtbar-Modus gibt es keine Positionshinweise, keine Koordinaten, keine Hilfe. Seeker haben nur ein pulsierendes Näherungs-Radar – es wird schneller je näher ein Hider ist, aber verrät keine Richtung. Reines Instinkt-Spiel. Hider gewinnen automatisch wenn die Zeit abläuft – sie müssen nur lange genug durchhalten.',
    },
    {
      key: 'abilities', icon: 'bolt', label: 'Fähigkeiten',
      tagline: 'Punkte sammeln, Fähigkeiten kaufen',
      desc: 'Punkte sammeln, taktisch einsetzen. Hider verdienen Punkte fürs Überleben und Bewegen – Seeker fürs Jagen und Fangen. Mit Punkten kaufst du dir Einmal-Fähigkeiten: als Hider einen Fake-Ping setzen oder dich unsichtbar machen, als Seeker einen Sofort-Ping auslösen oder einen Richtungspfeil zum nächsten Hider aktivieren.',
    },
  ];

  const activeInfoMode = openInfo ? modes.find((m) => m.key === openInfo) : null;

  return (
    <>
      {/* ── Mode info popup ── */}
      {activeInfoMode && (
        <div
          onClick={() => setOpenInfo(null)}
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, animation: 'fadeIn 0.2s ease both' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'relative', width: '100%', maxWidth: 340, background: '#161B22', border: '1px solid var(--line-strong)', borderRadius: 22, padding: 24, boxShadow: '0 28px 64px -16px rgba(0,0,0,0.8)', animation: 'scaleIn 0.22s var(--ease-out) both' }}
          >
            <button onClick={() => setOpenInfo(null)} className="icon-btn" aria-label="Schließen" style={{ position: 'absolute', top: 8, right: 8 }}>
              <Icon name="x" size={18} />
            </button>
            <div className="flex items-center gap-3" style={{ marginBottom: 14 }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(59,130,246,0.18)', color: '#93C5FD', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={activeInfoMode.icon} size={26} />
              </span>
              <h2 className="font-display text-white" style={{ fontWeight: 800, fontSize: '1.3rem' }}>{activeInfoMode.label}</h2>
            </div>
            <p style={{ color: '#C9D1D9', fontSize: '0.92rem', lineHeight: 1.65, margin: 0 }}>{activeInfoMode.desc}</p>
          </div>
        </div>
      )}

      {/* ── Step 1: mode ── */}
      {step === 1 && (
        <ScreenBg>
          <div className="flex items-center gap-1 rise" style={{ minHeight: 56, marginLeft: -8 }}>
            <button onClick={() => navigate('/home')} className="icon-btn" aria-label="Zurück zur Startseite"><Icon name="arrowLeft" size={22} /></button>
            <div className="ml-auto" style={{ marginRight: 8 }}><ProgressDots current={1} /></div>
          </div>

          <h1 className="font-display text-white rise" style={{ '--i': 1, fontSize: 'clamp(1.9rem, 9vw, 2.3rem)', fontWeight: 800, lineHeight: 1.08, margin: '8px 0 20px', textWrap: 'balance' }}>
            Welchen Modus spielt ihr?
          </h1>

          <div role="radiogroup" aria-label="Spielmodus" className="flex flex-col gap-3 flex-1">
            {modes.map(({ key, icon, label, tagline }, i) => {
              const selected = gameMode === key;
              return (
                <div key={key} className="rise relative" style={{ '--i': i + 2 }}>
                  <button
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setGameMode(key)}
                    className="press w-full flex items-center gap-4 text-left"
                    style={{
                      padding: '16px 60px 16px 14px', borderRadius: 18, minHeight: 84,
                      background: selected ? 'rgba(59,130,246,0.16)' : 'var(--surface)',
                      border: `1.5px solid ${selected ? '#3B82F6' : 'var(--line)'}`,
                      boxShadow: selected ? '0 12px 28px -14px rgba(59,130,246,0.7)' : '0 12px 28px -18px rgba(0,0,0,0.8)',
                    }}
                  >
                    <span style={{
                      position: 'relative', width: 48, height: 48, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: selected ? '#3B82F6' : 'rgba(255,255,255,0.07)', color: selected ? '#fff' : '#C9D1D9',
                      transition: 'background 0.2s var(--ease-out)',
                    }}>
                      <Icon name={icon} size={24} />
                      {selected && (
                        <span style={{ position: 'absolute', left: 38, top: 38, width: 20, height: 20, borderRadius: '50%', background: '#fff', color: '#2563EB', border: '2px solid #0D1117', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="check" size={12} strokeWidth={3.5} />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-white" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{label}</span>
                      <span className="block" style={{ color: 'var(--text-soft)', fontSize: '0.85rem', marginTop: 2 }}>{tagline}</span>
                    </span>
                  </button>
                  <button
                    onClick={() => setOpenInfo(key)}
                    aria-label={`Details zu ${label}`}
                    className="icon-btn"
                    style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)' }}
                  >
                    <Icon name="info" size={20} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rise" style={{ '--i': 8, position: 'sticky', bottom: 0, paddingTop: 16, background: 'linear-gradient(180deg, rgba(13,17,23,0) 0%, #0D1117 40%)' }}>
            <Button onClick={() => setStep(2)}>
              Weiter <Icon name="arrowRight" size={20} />
            </Button>
          </div>
        </ScreenBg>
      )}

      {/* ── Step 2: settings ── */}
      {step === 2 && (
        <ScreenBg>
          <StepHeader title="Einstellungen" onBack={() => setStep(1)} current={2} />

          <div className="flex flex-col gap-3 flex-1" style={{ marginTop: 8 }}>
            <SettingGroup title="Spielzeit in Minuten" i={1}>
              <div className="chip-grid cols-4">
                {GAME_DURATION_OPTIONS.map((v) => (
                  <button key={v} className="chip" aria-pressed={settings.gameDuration === v} onClick={() => setSettings((s) => ({ ...s, gameDuration: v }))}>{v}</button>
                ))}
              </div>
            </SettingGroup>

            <SettingGroup title="Versteckzeit in Minuten" hint="So lange haben die Hider Vorsprung, bevor die Jagd beginnt." i={2}>
              <div className="chip-grid cols-5">
                {HIDING_DURATION_OPTIONS.map((v) => (
                  <button key={v} className="chip" aria-pressed={settings.hidingDuration === v} onClick={() => setSettings((s) => ({ ...s, hidingDuration: v }))}>{v}</button>
                ))}
              </div>
            </SettingGroup>

            {gameMode !== 'ghost' && (
              <SettingGroup title="Ping-Intervall" hint="Alle X Minuten erhalten Seeker einen Ping mit Hider-Positionen." i={3}>
                <label htmlFor="ping-interval" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Ping-Intervall</label>
                <select
                  id="ping-interval"
                  value={settings.pingInterval}
                  onChange={(e) => setSettings((s) => ({ ...s, pingInterval: Number(e.target.value) }))}
                  className="field"
                >
                  {[1, 2, 3, 4, 5].map((v) => (
                    <option key={v} value={v} style={{ background: '#161B22' }}>{v} Minute{v > 1 ? 'n' : ''}</option>
                  ))}
                </select>
              </SettingGroup>
            )}
          </div>

          <div className="rise" style={{ '--i': 4, position: 'sticky', bottom: 0, paddingTop: 16, background: 'linear-gradient(180deg, rgba(13,17,23,0) 0%, #0D1117 40%)' }}>
            <Button onClick={() => setStep(3)}>
              Weiter: Zone zeichnen <Icon name="arrowRight" size={20} />
            </Button>
          </div>
        </ScreenBg>
      )}

      {/* ── Step 3: zone ── */}
      {step === 3 && (
        <div className="fixed inset-0 flex flex-col z-50" style={{ background: '#0D1117' }}>
          <div className="pt-safe px-4 shrink-0" style={{ background: '#0D1117', borderBottom: '1px solid var(--line)' }}>
            <div className="flex items-center gap-1" style={{ minHeight: 56, marginLeft: -8 }}>
              <button onClick={() => setStep(2)} className="icon-btn" aria-label="Zurück"><Icon name="arrowLeft" size={22} /></button>
              <h1 className="font-display text-white font-bold" style={{ fontSize: '1.375rem', marginLeft: 4 }}>Zone zeichnen</h1>
              <div className="ml-auto" style={{ marginRight: 8 }}><ProgressDots current={3} /></div>
            </div>
          </div>

          <div className="px-4 shrink-0" style={{ background: '#161B22', borderBottom: '1px solid var(--line)', padding: '12px 16px' }}>
            {polygon && polygon.length >= 3 ? (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2" style={{ color: '#4ADE80', fontSize: '0.92rem', fontWeight: 600 }}>
                  <Icon name="check" size={18} strokeWidth={2.5} /> Zone steht ({polygon.length} Punkte)
                </span>
                <button onClick={() => setPolygon(null)} className="press flex items-center gap-1.5" style={{ color: '#F87171', fontSize: '0.88rem', fontWeight: 600, minHeight: 40, padding: '0 6px' }}>
                  <Icon name="trash" size={16} /> Neu zeichnen
                </button>
              </div>
            ) : (
              <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', lineHeight: 1.45 }}>
                Tippe auf die Karte, um Eckpunkte zu setzen. Tippe den ersten Punkt erneut, um die Zone zu schließen.
              </p>
            )}
          </div>

          <div className="flex-1 min-h-0">
            {gpsCenter ? (
              <ZoneDrawer center={gpsCenter} polygon={polygon} onPolygonDrawn={setPolygon} gpsPosition={gpsCenter} />
            ) : (
              <div className="flex items-center justify-center gap-3 h-full" style={{ color: 'var(--text-soft)' }}>
                <span className="animate-spin" style={{ width: 18, height: 18, border: '2px solid #3B82F6', borderTopColor: 'transparent', borderRadius: '50%' }} />
                Standort wird ermittelt …
              </div>
            )}
          </div>

          {error && (
            <div role="alert" className="px-4 py-3 shrink-0" style={{ background: 'rgba(239,68,68,0.14)', borderTop: '1px solid rgba(239,68,68,0.5)', color: '#FCA5A5', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <div className="px-4 shrink-0 flex gap-3" style={{ background: '#0D1117', borderTop: '1px solid var(--line)', padding: '12px 16px max(12px, env(safe-area-inset-bottom))' }}>
            <button
              onClick={() => setShowLibrary(true)}
              className="press flex items-center gap-2 shrink-0"
              style={{ minHeight: 52, padding: '0 18px', borderRadius: 14, color: '#E6EDF3', fontWeight: 600, fontSize: '0.92rem', border: '1px solid var(--line-strong)' }}
            >
              <Icon name="folder" size={20} /> Zonen
            </button>
            <Button onClick={handleCreate} disabled={!polygon || polygon.length < 3} loading={loading} className="flex-1">
              Session erstellen
            </Button>
          </div>
        </div>
      )}

      {showLibrary && (
        <ZoneLibrary
          uid={user.uid}
          currentPolygon={polygon}
          onLoad={(poly) => setPolygon(poly)}
          onClose={() => setShowLibrary(false)}
        />
      )}
    </>
  );
}

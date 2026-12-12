import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { useAuth } from '../contexts/AuthContext';
import { useSession } from '../hooks/useSession';
import Button from '../components/UI/Button';
import ScreenBg, { PageHeader } from '../components/UI/ScreenBg';
import Icon from '../components/UI/Icon';

function QrScanner({ onCode, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const [camError, setCamError] = useState('');

  useEffect(() => {
    let stream = null;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        scan();
      } catch {
        setCamError('Kamera konnte nicht geöffnet werden. Bitte Berechtigung prüfen.');
      }
    }

    function scan() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(scan);
        return;
      }
      const ctx = canvas.getContext('2d');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
      if (result) {
        const code = result.data.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
        if (code.length === 6) { onCode(code); return; }
      }
      rafRef.current = requestAnimationFrame(scan);
    }

    start();
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const corner = (pos) => ({
    position: 'absolute', width: 36, height: 36, borderColor: '#60A5FA', borderStyle: 'solid', borderWidth: 0, ...pos,
  });

  return (
    <div
      role="dialog"
      aria-label="QR-Code scannen"
      style={{ position: 'fixed', inset: 0, zIndex: 2000, backgroundColor: 'rgba(5,8,12,0.96)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, animation: 'fadeIn 0.2s ease both' }}
    >
      <h2 className="font-display text-white font-bold" style={{ fontSize: '1.4rem', marginBottom: 20 }}>QR-Code scannen</h2>

      {camError ? (
        <p role="alert" style={{ color: '#FCA5A5', fontSize: '0.95rem', textAlign: 'center', maxWidth: 280 }}>{camError}</p>
      ) : (
        <div style={{ position: 'relative', width: 280, height: 280 }}>
          <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
          <canvas ref={canvasRef} style={{ width: 280, height: 280, borderRadius: 20, objectFit: 'cover', background: '#0D1117' }} />
          <div style={corner({ top: 8, left: 8, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 })} />
          <div style={corner({ top: 8, right: 8, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 })} />
          <div style={corner({ bottom: 8, left: 8, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 })} />
          <div style={corner({ bottom: 8, right: 8, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 })} />
        </div>
      )}

      <p style={{ color: 'var(--text-soft)', fontSize: '0.92rem', margin: '20px 0 24px', textAlign: 'center' }}>Halte den QR-Code aus der Lobby in die Kamera</p>
      <button onClick={onClose} className="press" style={{ minHeight: 48, padding: '0 28px', borderRadius: 14, color: '#fff', fontWeight: 600, border: '1px solid var(--line-strong)' }}>
        Abbrechen
      </button>
    </div>
  );
}

export default function JoinPage() {
  const { code: urlCode } = useParams();
  const [code, setCode] = useState(urlCode || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const { user } = useAuth();
  const { joinSession } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (urlCode) setCode(urlCode.toUpperCase());
  }, [urlCode]);

  async function handleJoin() {
    if (!code.trim()) return setError('Bitte gib einen Code ein.');
    setLoading(true);
    setError('');
    try {
      const displayName = user.displayName || user.email?.split('@')[0] || 'Spieler';
      const sessionId = await joinSession(code.trim(), user.uid, displayName);
      navigate(`/lobby/${sessionId}`);
    } catch (err) {
      setError(err.message || 'Fehler beim Beitreten.');
      setLoading(false);
    }
  }

  function handleScanned(scannedCode) {
    setShowScanner(false);
    setCode(scannedCode);
  }

  return (
    <>
      {showScanner && <QrScanner onCode={handleScanned} onClose={() => setShowScanner(false)} />}

      <ScreenBg>
        <PageHeader title="Spiel beitreten" onBack={() => navigate('/home')} />

        <div className="surface rise" style={{ '--i': 1, padding: 20, marginTop: 16 }}>
          <label htmlFor="join-code" className="label">Session-Code</label>
          <input
            id="join-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
            onKeyDown={(e) => e.key === 'Enter' && code.trim() && handleJoin()}
            placeholder="XK92PL"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="field font-display tnum"
            style={{ textAlign: 'center', fontSize: '2rem', fontWeight: 800, letterSpacing: '0.28em', minHeight: 72, paddingLeft: '0.28em' }}
          />

          <p style={{ color: 'var(--text-faint)', fontSize: '0.82rem', marginTop: 10 }}>
            Den 6-stelligen Code findest du in der Lobby des Hosts.
          </p>

          {error && (
            <div
              key={error}
              role="alert"
              style={{
                marginTop: 14, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.5)',
                borderRadius: 12, padding: '12px 14px', color: '#FCA5A5', fontSize: '0.9rem', animation: 'shake 0.42s ease both',
              }}
            >
              {error}
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <Button onClick={handleJoin} disabled={!code.trim()} loading={loading}>
              Beitreten
            </Button>
          </div>

          <div className="flex items-center gap-3" style={{ margin: '18px 0', color: 'var(--text-faint)', fontSize: '0.8rem' }}>
            <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
            oder
            <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
          </div>

          <Button variant="secondary" onClick={() => setShowScanner(true)}>
            <Icon name="camera" size={20} />
            QR-Code scannen
          </Button>
        </div>
      </ScreenBg>
    </>
  );
}

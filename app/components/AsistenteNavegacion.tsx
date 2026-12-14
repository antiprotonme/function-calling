'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function AsistenteNavegacion() {
  const [input, setInput] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [cargando, setCargando] = useState(false);
  const [oculto, setOculto] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || cargando) return;

    setCargando(true);
    setRespuesta('');

    try {
      const res = await fetch('/api/navegar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: input }),
      });

      const data = await res.json();

      if (!res.ok) {
        setRespuesta(
          data.error ||
            'Servidor no disponible, por favor utiliza el menú tradicional arriba a la derecha.'
        );
        return;
      }

      setInput('');

      if (data.accion === 'REDIRIGIR' && data.url) {
        if (data.url !== pathname) {
          router.push(data.url);
        }
        return;
      }

      if (data.mensaje) {
        setRespuesta(data.mensaje);
      }
    } catch {
      setRespuesta('Conexión inestable, sentimos los inconvenientes.');
    } finally {
      setCargando(false);
    }
  };

  if (oculto) {
    return (
      <div
        style={{
          position: 'fixed',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 50,
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <button
          type="button"
          onClick={() => setOculto(false)}
          aria-expanded={false}
          aria-label="Mostrar asistente de navegación IA"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            borderRadius: '24px',
            border: '1px solid #444746',
            backgroundColor: '#1e1f20',
            color: '#a8c7fa',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
          }}
        >
          <span>▲</span>
          <span>Mostrar asistente IA</span>
        </button>
      </div>
    );
  }

  return (
    <footer
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        padding: '0.9rem 1.25rem 1.1rem',
        backgroundColor: '#1e1f20',
        color: '#e3e3e3',
        borderTop: '1px solid #333537',
        boxShadow: '0 -8px 24px rgba(0,0,0,0.25)',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            marginBottom: '0.65rem',
          }}
        >
          <p
            style={{
              fontSize: '0.84rem',
              color: '#a8c7fa',
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            Solo pregunta lo que buscas. La IA te guía. ¿Prefieres navegar como
            antes? Activa los menús arriba a la derecha.
          </p>

          <button
            type="button"
            onClick={() => setOculto(true)}
            aria-expanded={true}
            aria-label="Ocultar asistente de navegación IA"
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '16px',
              border: '1px solid #444746',
              backgroundColor: '#282a2c',
              color: '#e3e3e3',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <span>▼</span>
            <span>Ocultar</span>
          </button>
        </div>

        <form onSubmit={manejarEnvio} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ej: Quiero contactar con soporte o ver los precios..."
            disabled={cargando}
            style={{
              flex: 1,
              padding: '0.8rem 1rem',
              borderRadius: '24px',
              border: '1px solid #444746',
              backgroundColor: '#131314',
              color: '#fff',
              fontSize: '0.95rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={cargando}
            aria-label={cargando ? 'Procesando' : 'Enviar'}
            style={{
              minWidth: '88px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 1.25rem',
              borderRadius: '24px',
              border: 'none',
              backgroundColor: '#a8c7fa',
              color: '#062e6f',
              fontWeight: 600,
              cursor: cargando ? 'not-allowed' : 'pointer',
            }}
          >
            {cargando ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="#062e6f"
                  strokeWidth="3"
                  strokeOpacity="0.25"
                />
                <path
                  d="M12 3a9 9 0 0 1 9 9"
                  stroke="#062e6f"
                  strokeWidth="3"
                  strokeLinecap="round"
                >
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 12 12"
                    to="360 12 12"
                    dur="0.8s"
                    repeatCount="indefinite"
                  />
                </path>
              </svg>
            ) : (
              'Enviar'
            )}
          </button>
        </form>

        {respuesta && (
          <div
            style={{
              marginTop: '0.75rem',
              padding: '0.65rem 1rem',
              borderRadius: '12px',
              backgroundColor: '#282a2c',
              fontSize: '0.92rem',
              lineHeight: 1.4,
            }}
          >
            {respuesta}
          </div>
        )}
      </div>
    </footer>
  );
}

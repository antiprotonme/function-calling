'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function AsistenteNavegacion() {
  const [input, setInput] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [cargando, setCargando] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const manejarEnvio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || cargando) return;

    setCargando(true);
    setRespuesta('Analizando intención...');

    try {
      const res = await fetch('/api/navegar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensaje: input })
      });

      const data = await res.json();

      if (!res.ok) {
        setRespuesta(data.error || 'Ocurrió un error.');
        setCargando(false);
        return;
      }

      setRespuesta(data.mensaje);
      setInput('');

      if (data.accion === 'REDIRIGIR' && data.url) {
        if (data.url === pathname) {
          setRespuesta(`Ya te encuentras en esta sección (${data.url}).`);
        } else {
          // Breve pausa de 700ms para que el usuario lea la confirmación antes de navegar
          setTimeout(() => {
            router.push(data.url);
          }, 700);
        }
      }
    } catch {
      setRespuesta('Error de conexión con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={{
      maxWidth: '640px',
      margin: '2rem auto',
      padding: '1.5rem',
      borderRadius: '16px',
      backgroundColor: '#1e1f20',
      color: '#e3e3e3',
      boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{ fontSize: '0.85rem', color: '#a8c7fa', marginBottom: '0.5rem', fontWeight: 600 }}>
        ✨ Asistente de Navegación IA (Página actual: {pathname})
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
            padding: '0.85rem 1rem',
            borderRadius: '24px',
            border: '1px solid #444746',
            backgroundColor: '#131314',
            color: '#fff',
            fontSize: '1rem',
            outline: 'none'
          }}
        />
        <button
          type="submit"
          disabled={cargando}
          style={{
            padding: '0 1.4rem',
            borderRadius: '24px',
            border: 'none',
            backgroundColor: '#a8c7fa',
            color: '#062e6f',
            fontWeight: 600,
            cursor: cargando ? 'not-allowed' : 'pointer'
          }}
        >
          {cargando ? '...' : 'Enviar'}
        </button>
      </form>

      {respuesta && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          borderRadius: '12px',
          backgroundColor: '#282a2c',
          fontSize: '0.95rem',
          lineHeight: 1.4
        }}>
          {respuesta}
        </div>
      )}
    </div>
  );
}

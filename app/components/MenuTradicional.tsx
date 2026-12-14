'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const enlaces = [
  { href: '/', label: 'Inicio' },
  { href: '/productos', label: 'Productos' },
  { href: '/precios', label: 'Precios' },
  { href: '/contacto', label: 'Contacto' },
];

export default function MenuTradicional() {
  const [abierto, setAbierto] = useState(false);
  const [hover, setHover] = useState(false);
  const pathname = usePathname();

  const etiqueta = abierto ? 'Ocultar menú' : 'Menú tradicional';

  return (
    <header
      style={{
        position: 'fixed',
        top: '1rem',
        right: '1.25rem',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: '0.5rem',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        aria-expanded={abierto}
        aria-label={etiqueta}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '44px',
          padding: hover ? '0 1.1rem' : '0 0.8rem',
          borderRadius: '9999px',
          border: abierto ? '2px solid #ffffff' : '2px solid #8ab4f8',
          backgroundColor: abierto ? '#a8c7fa' : '#1a73e8',
          color: abierto ? '#062e6f' : '#ffffff',
          fontSize: '0.92rem',
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(26, 115, 232, 0.45)',
          transition: 'all 0.2s ease',
        }}
      >
        <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>
          {abierto ? '✕' : '☰'}
        </span>
        <span
          style={{
            display: 'inline-block',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            maxWidth: hover ? '160px' : '0px',
            marginLeft: hover ? '0.5rem' : '0px',
            opacity: hover ? 1 : 0,
            transition: 'all 0.2s ease',
          }}
        >
          {etiqueta}
        </span>
      </button>

      {abierto && (
        <nav
          aria-label="Navegación tradicional"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: '0.4rem',
            padding: '0.6rem',
            borderRadius: '16px',
            backgroundColor: '#1e1f20',
            border: '1px solid #444746',
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          {enlaces.map((enlace) => {
            const activo = pathname === enlace.href;
            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                style={{
                  padding: '0.5rem 0.95rem',
                  borderRadius: '20px',
                  fontSize: '0.9rem',
                  fontWeight: activo ? 600 : 500,
                  textDecoration: 'none',
                  backgroundColor: activo ? '#a8c7fa' : '#282a2c',
                  color: activo ? '#062e6f' : '#e3e3e3',
                  transition: 'background-color 0.15s ease',
                }}
              >
                {enlace.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

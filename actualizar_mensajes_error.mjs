import fs from 'node:fs';
import path from 'node:path';

// Detecta si el proyecto usa carpeta 'src/app' o 'app' directamente en la raíz
const baseDir = fs.existsSync(path.join(process.cwd(), 'src')) ? 'src' : '.';
const appDir = path.join(process.cwd(), baseDir, 'app');

console.log(`📂 Actualizando mensajes de error en: ${appDir}`);

const archivos = {
  // 1. BACKEND: Mensajes orientados al visitante (sin detalles técnicos)
  'api/navegar/route.ts': `import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODELOS_CASCADA = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
];

const herramientaNavegacion = {
  functionDeclarations: [
    {
      name: 'navegar_a_pagina',
      description:
        'Redirige al usuario directamente a una página interna del sitio web según su petición.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          ruta: {
            type: Type.STRING,
            description: 'La ruta exacta de la página interna a abrir.',
            enum: ['/', '/productos', '/precios', '/contacto'],
          },
          razon: {
            type: Type.STRING,
            description:
              'Mensaje breve para mostrar antes de redirigir, ej: "Llevándote a la sección de contacto..."',
          },
        },
        required: ['ruta'],
      },
    },
  ],
};

const INSTRUCCION_SISTEMA = \`Eres únicamente el asistente de IA de esta página web. Tu único propósito es ayudar a los visitantes a navegar y encontrar información dentro de este sitio.

Secciones disponibles del sitio web:
- '/' : Inicio / Página principal
- '/productos' : Catálogo de productos, servicios y soluciones (Software de Automatización IA, Consultoría Cloud)
- '/precios' : Planes, tarifas, costos y suscripciones (Plan Básico, Plan Profesional)
- '/contacto' : Formulario de contacto, correo, teléfono, soporte y atención al cliente

REGLAS ESTRICTAS (OBLIGATORIAS):
1. NAVEGACIÓN: Si el usuario pide ir a alguna sección, busca información sobre la empresa, productos, servicios, precios, planes o contacto, o expresa una intención relacionada (ej. "quiero comprar", "cuánto vale", "hablar con soporte", "qué ofrecen"), ejecuta SIEMPRE la herramienta 'navegar_a_pagina'.
2. IDENTIDAD: Si el usuario te pide que te identifiques o te pregunta qué modelo de IA eres, qué tecnología usas o quién te creó, responde de forma breve y amable que eres el asistente de IA de esta página web. NUNCA menciones nombres de modelos, versiones ni proveedores externos.
3. SALUDOS: Si el usuario solo saluda (ej. "hola", "buenos días"), respóndele cordialmente y pregúntale qué busca en la página.
4. TEMAS FUERA DE ALCANCE: Si el usuario pregunta o pide cualquier otra cosa que NO esté relacionada con este sitio web, la empresa, sus productos, servicios, precios o contacto (por ejemplo: cultura general, programación, matemáticas, recetas, noticias, consejos personales, redacción externa, chistes, etc.), NO respondas a su petición. Responde únicamente con un mensaje breve y amable indicando que solo eres el asistente de la página para ayudarle a encontrar lo que necesita aquí (por ejemplo: productos, precios o contacto).
5. TONO: Responde siempre en español, de forma concisa, cordial y directa.\`;

function esErrorSaturacion(error: any): boolean {
  const status = error?.status ?? error?.code;
  const texto = String(error?.message || '').toLowerCase();
  return (
    status === 503 ||
    status === 429 ||
    texto.includes('503') ||
    texto.includes('429') ||
    texto.includes('high demand') ||
    texto.includes('overloaded') ||
    texto.includes('unavailable')
  );
}

async function consultarEnCascada(mensaje: string) {
  let ultimoError: any;

  for (let i = 0; i < MODELOS_CASCADA.length; i++) {
    const modelo = MODELOS_CASCADA[i];
    try {
      return await ai.models.generateContent({
        model: modelo,
        contents: mensaje,
        config: {
          temperature: 0.2,
          systemInstruction: INSTRUCCION_SISTEMA,
          tools: [herramientaNavegacion],
        },
      });
    } catch (error: any) {
      ultimoError = error;
      if (i < MODELOS_CASCADA.length - 1 && esErrorSaturacion(error)) {
        console.warn(\`Modelo \${modelo} saturado (429/503), saltando al siguiente...\`);
        continue;
      }
      throw error;
    }
  }

  throw ultimoError;
}

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error('Falta configurar GEMINI_API_KEY en las variables de entorno.');
      return NextResponse.json(
        { error: 'Hay problemas de conexión, por favor usa el menú de la página.' },
        { status: 500 }
      );
    }

    const { mensaje } = await request.json();

    if (!mensaje || typeof mensaje !== 'string' || !mensaje.trim()) {
      return NextResponse.json(
        { error: 'Por favor, escribe una consulta válida.' },
        { status: 400 }
      );
    }

    const response = await consultarEnCascada(mensaje);

    if (response.functionCalls && response.functionCalls.length > 0) {
      const llamada = response.functionCalls[0];
      if (llamada.name === 'navegar_a_pagina') {
        const args = llamada.args as { ruta: string; razon?: string };
        return NextResponse.json({
          accion: 'REDIRIGIR',
          url: args.ruta,
          mensaje: args.razon || \`Abriendo \${args.ruta}...\`,
        });
      }
    }

    return NextResponse.json({
      accion: 'RESPONDER_TEXTO',
      mensaje:
        response.text ||
        'Soy el asistente de esta página. ¿En qué sección puedo ayudarte a encontrar lo que necesitas?',
    });
  } catch (error: any) {
    console.error('Error en API Gemini:', error);

    if (esErrorSaturacion(error)) {
      return NextResponse.json(
        {
          error:
            'Sistema saturado, consulta más tarde o usa el menú tradicional arriba a la derecha.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          'Servidor no disponible, prueba más tarde o utiliza el menú tradicional arriba a la derecha.',
      },
      { status: 500 }
    );
  }
}
`,

  // 2. FRONTEND: Mensajes de respaldo y conexión inestable
  'components/AsistenteNavegacion.tsx': `'use client';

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
`,
};

for (const [rutaRelativa, contenido] of Object.entries(archivos)) {
  const rutaCompleta = path.join(appDir, rutaRelativa);
  fs.mkdirSync(path.dirname(rutaCompleta), { recursive: true });
  fs.writeFileSync(rutaCompleta, contenido, 'utf8');
  console.log(`✅ Actualizado: ${rutaCompleta}`);
}

console.log('\n🎉 ¡Mensajes de error actualizados con éxito!');
console.log('👉 Prueba localmente con: npm run dev (o sube los cambios a Vercel)');
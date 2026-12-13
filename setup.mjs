import fs from 'node:fs';
import path from 'node:path';

// Detecta si el proyecto usa carpeta 'src/app' o 'app' directamente en la raíz
const baseDir = fs.existsSync(path.join(process.cwd(), 'src')) ? 'src' : '.';
const appDir = path.join(process.cwd(), baseDir, 'app');

console.log(`📂 Configurando estructura en: ${appDir}`);

const archivos = {
  // 1. BACKEND: Endpoint que habla con Gemini y decide a qué ruta navegar
  'api/navegar/route.ts': `import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const herramientaNavegacion = {
  functionDeclarations: [
    {
      name: 'navegar_a_pagina',
      description: 'Redirige al usuario directamente a una página interna del sitio web según su petición.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          ruta: {
            type: Type.STRING,
            description: 'La ruta exacta de la página interna a abrir.',
            enum: ['/', '/productos', '/precios', '/contacto']
          },
          razon: {
            type: Type.STRING,
            description: 'Mensaje breve para mostrar antes de redirigir, ej: "Llevándote a la sección de contacto..."'
          }
        },
        required: ['ruta']
      }
    }
  ]
};

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Falta configurar GEMINI_API_KEY en el archivo .env.local' },
        { status: 500 }
      );
    }

    const { mensaje } = await request.json();

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: mensaje,
      config: {
        systemInstruction: \`Eres el asistente de navegación inteligente de este sitio web.
        Secciones disponibles:
        - '/' : Inicio / Página principal
        - '/productos' : Catálogo de productos, servicios y soluciones
        - '/precios' : Planes, tarifas, costos y suscripciones
        - '/contacto' : Formulario de contacto, teléfono, soporte y atención al cliente
        
        Regla: Si el usuario pide ir a algún lugar, busca información que esté en alguna de estas secciones o expresa una intención relacionada (ej. "quiero comprar", "cuánto vale", "hablar con soporte"), ejecuta SIEMPRE la herramienta 'navegar_a_pagina'.
        Si el usuario solo saluda o hace una pregunta general que no requiere cambiar de página, respóndele amablemente con texto normal.\`,
        tools: [herramientaNavegacion]
      }
    });

    if (response.functionCalls && response.functionCalls.length > 0) {
      const llamada = response.functionCalls[0];
      if (llamada.name === 'navegar_a_pagina') {
        const args = llamada.args as { ruta: string; razon?: string };
        return NextResponse.json({
          accion: 'REDIRIGIR',
          url: args.ruta,
          mensaje: args.razon || \`Abriendo \${args.ruta}...\`
        });
      }
    }

    return NextResponse.json({
      accion: 'RESPONDER_TEXTO',
      mensaje: response.text || '¿En qué sección puedo ayudarte hoy?'
    });
  } catch (error: any) {
    console.error('Error en API Gemini:', error);
    return NextResponse.json(
      { error: 'Error al procesar la petición con Gemini.' },
      { status: 500 }
    );
  }
}
`,

  // 2. COMPONENTE REUTILIZABLE: Barra de chat estilo Gemini presente en todas las páginas
  'components/AsistenteNavegacion.tsx': `'use client';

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
          setRespuesta(\`Ya te encuentras en esta sección (\${data.url}).\`);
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
`,

  // 3. PÁGINA PRINCIPAL: Inicio (/)
  'page.tsx': `import AsistenteNavegacion from './components/AsistenteNavegacion';

export default function HomePage() {
  return (
    <main style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Bienvenido a nuestro Sitio Web</h1>
      <p style={{ color: '#555' }}>
        Prueba escribir en el asistente de abajo cosas como: <em>"Necesito hablar con alguien"</em>, 
        <em>"¿Cuánto cuestan sus planes?"</em> o <em>"Muéstrame qué venden"</em>.
      </p>
      <AsistenteNavegacion />
    </main>
  );
}
`,

  // 4. PÁGINA INTERNA: Contacto (/contacto)
  'contacto/page.tsx': `import AsistenteNavegacion from '../components/AsistenteNavegacion';

export default function ContactoPage() {
  return (
    <main style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '2rem', color: '#0b57d0' }}>📞 Página de Contacto</h1>
      <p>Has sido redirigido automáticamente aquí porque solicitaste comunicarte con nosotros.</p>
      <div style={{ padding: '1rem', border: '1px solid #ddd', borderRadius: '8px', margin: '1rem 0' }}>
        <p><strong>Correo:</strong> soporte@tuempresa.com</p>
        <p><strong>Teléfono:</strong> +1 (555) 123-4567</p>
      </div>
      <AsistenteNavegacion />
    </main>
  );
}
`,

  // 5. PÁGINA INTERNA: Precios (/precios)
  'precios/page.tsx': `import AsistenteNavegacion from '../components/AsistenteNavegacion';

export default function PreciosPage() {
  return (
    <main style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '2rem', color: '#146c2e' }}>💳 Planes y Precios</h1>
      <p>Aquí tienes nuestras tarifas actualizadas:</p>
      <ul>
        <li><strong>Plan Básico:</strong> $19 / mes</li>
        <li><strong>Plan Profesional:</strong> $49 / mes</li>
      </ul>
      <AsistenteNavegacion />
    </main>
  );
}
`,

  // 6. PÁGINA INTERNA: Productos (/productos)
  'productos/page.tsx': `import AsistenteNavegacion from '../components/AsistenteNavegacion';

export default function ProductosPage() {
  return (
    <main style={{ padding: '3rem 1rem', maxWidth: '800px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: '2rem', color: '#b3261e' }}>📦 Catálogo de Productos</h1>
      <p>Explora nuestras soluciones disponibles:</p>
      <ul>
        <li>Software de Automatización IA</li>
        <li>Consultoría Cloud</li>
      </ul>
      <AsistenteNavegacion />
    </main>
  );
}
`,
};

// Escritura de todos los archivos
for (const [rutaRelativa, contenido] of Object.entries(archivos)) {
  const rutaCompleta = path.join(appDir, rutaRelativa);
  fs.mkdirSync(path.dirname(rutaCompleta), { recursive: true });
  fs.writeFileSync(rutaCompleta, contenido, 'utf8');
  console.log(`✅ Creado: ${rutaCompleta}`);
}

console.log('\n🎉 ¡Estructura generada con éxito!');
console.log('👉 Ahora ejecuta: npm run dev');

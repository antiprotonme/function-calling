# Contexto Completo del Proyecto (Next.js + Gemini)

Este archivo contiene la estructura y el código fuente actual del proyecto para continuar el desarrollo.

---
### Archivo: `.eslintrc.json`
```json
{
  "extends": "next/core-web-vitals"
}

```

---
### Archivo: `README.md`
```md
This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

```

---
### Archivo: `app/api/navegar/route.ts`
```ts
import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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
      model: 'gemini-3.6-flash',
      contents: mensaje,
      config: {
        systemInstruction: `Eres el asistente de navegación inteligente de este sitio web.
        Secciones disponibles:
        - '/' : Inicio / Página principal
        - '/productos' : Catálogo de productos, servicios y soluciones
        - '/precios' : Planes, tarifas, costos y suscripciones
        - '/contacto' : Formulario de contacto, teléfono, soporte y atención al cliente
        
        Regla: Si el usuario pide ir a algún lugar, busca información que esté en alguna de estas secciones o expresa una intención relacionada (ej. "quiero comprar", "cuánto vale", "hablar con soporte"), ejecuta SIEMPRE la herramienta 'navegar_a_pagina'.
        Si el usuario solo saluda o hace una pregunta general que no requiere cambiar de página, respóndele amablemente con texto normal.`,
        tools: [herramientaNavegacion],
      },
    });

    if (response.functionCalls && response.functionCalls.length > 0) {
      const llamada = response.functionCalls[0];
      if (llamada.name === 'navegar_a_pagina') {
        const args = llamada.args as { ruta: string; razon?: string };
        return NextResponse.json({
          accion: 'REDIRIGIR',
          url: args.ruta,
          mensaje: args.razon || `Abriendo ${args.ruta}...`,
        });
      }
    }

    return NextResponse.json({
      accion: 'RESPONDER_TEXTO',
      mensaje: response.text || '¿En qué sección puedo ayudarte hoy?',
    });
  } catch (error: any) {
    console.error('Error en API Gemini:', error);
    return NextResponse.json(
      { error: 'Error al procesar la petición con Gemini.' },
      { status: 500 }
    );
  }
}

```

---
### Archivo: `app/components/AsistenteNavegacion.tsx`
```tsx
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

```

---
### Archivo: `app/contacto/page.tsx`
```tsx
import AsistenteNavegacion from '../components/AsistenteNavegacion';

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

```

---
### Archivo: `app/globals.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --foreground-rgb: 0, 0, 0;
  --background-start-rgb: 214, 219, 220;
  --background-end-rgb: 255, 255, 255;
}

@media (prefers-color-scheme: dark) {
  :root {
    --foreground-rgb: 255, 255, 255;
    --background-start-rgb: 0, 0, 0;
    --background-end-rgb: 0, 0, 0;
  }
}

body {
  color: rgb(var(--foreground-rgb));
  background: linear-gradient(
      to bottom,
      transparent,
      rgb(var(--background-end-rgb))
    )
    rgb(var(--background-start-rgb));
}

```

---
### Archivo: `app/layout.tsx`
```tsx
import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Create Next App',
  description: 'Generated by create next app',
  openGraph: {
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}

```

---
### Archivo: `app/page.tsx`
```tsx
import AsistenteNavegacion from './components/AsistenteNavegacion';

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

```

---
### Archivo: `app/precios/page.tsx`
```tsx
import AsistenteNavegacion from '../components/AsistenteNavegacion';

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

```

---
### Archivo: `app/productos/page.tsx`
```tsx
import AsistenteNavegacion from '../components/AsistenteNavegacion';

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

```

---
### Archivo: `next-env.d.ts`
```ts
/// <reference types="next" />
/// <reference types="next/image-types/global" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/basic-features/typescript for more information.

```

---
### Archivo: `next.config.js`
```js
/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = nextConfig;

```

---
### Archivo: `package.json`
```json
{
  "name": "nextjs",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@google/genai": "^3.9.0",
    "@types/node": "20.6.2",
    "@types/react": "18.2.22",
    "@types/react-dom": "18.2.7",
    "autoprefixer": "10.4.15",
    "eslint": "8.49.0",
    "eslint-config-next": "13.5.1",
    "next": "13.5.1",
    "postcss": "8.4.30",
    "react": "18.2.0",
    "react-dom": "18.2.0",
    "tailwindcss": "3.3.3",
    "typescript": "5.2.2"
  }
}

```

---
### Archivo: `postcss.config.js`
```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};

```

---
### Archivo: `setup.mjs`
```mjs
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

```

---
### Archivo: `tailwind.config.ts`
```ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
};
export default config;

```

---
### Archivo: `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}

```


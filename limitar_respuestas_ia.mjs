import fs from 'node:fs';
import path from 'node:path';

// Detecta si el proyecto usa carpeta 'src/app' o 'app' directamente en la raíz
const baseDir = fs.existsSync(path.join(process.cwd(), 'src')) ? 'src' : '.';
const appDir = path.join(process.cwd(), baseDir, 'app');

console.log(`📂 Aplicando límites y cascada de modelos en: ${appDir}`);

const archivos = {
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
      return NextResponse.json(
        { error: 'Falta configurar GEMINI_API_KEY en las variables de entorno.' },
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
            'El asistente está recibiendo muchas consultas en este momento. Por favor, inténtalo nuevamente en unos segundos o utiliza el menú tradicional arriba a la derecha.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          'No pudimos procesar tu consulta en este momento. Inténtalo nuevamente o utiliza el menú tradicional arriba a la derecha.',
      },
      { status: 500 }
    );
  }
}
`,
};

for (const [rutaRelativa, contenido] of Object.entries(archivos)) {
  const rutaCompleta = path.join(appDir, rutaRelativa);
  fs.mkdirSync(path.dirname(rutaCompleta), { recursive: true });
  fs.writeFileSync(rutaCompleta, contenido, 'utf8');
  console.log(`✅ Actualizado: ${rutaCompleta}`);
}

console.log('\n🎉 ¡Cascada de 3 modelos y límites aplicados con éxito!');
console.log('👉 Prueba localmente con: npm run dev (o sube los cambios a Vercel)');
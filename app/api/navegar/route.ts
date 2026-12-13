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

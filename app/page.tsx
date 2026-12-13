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

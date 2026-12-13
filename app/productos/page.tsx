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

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

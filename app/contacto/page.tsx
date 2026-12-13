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

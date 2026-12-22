type TiendaVinculada = {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
};

export function idTiendaValido(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

// Para los checkouts nuevos: el ID, el cliente Stripe y el propietario
// deben corresponder al mismo registro de tienda.
export function coincideVinculoTienda(
  tienda: TiendaVinculada,
  tiendaId: string,
  clienteId: string,
  usuarioId?: string,
): boolean {
  return tienda.id === tiendaId && tienda.stripe_customer_id === clienteId &&
    Boolean(clienteId) && (!usuarioId || tienda.user_id === usuarioId);
}

// Stripe devuelve clientes eliminados sin metadatos; no autorizan facturación.
export function propietarioStripeValido(
  cliente: { deleted?: unknown; metadata?: { [key: string]: string } },
  usuarioId: string,
): boolean {
  return Boolean(usuarioId) && !cliente.deleted && cliente.metadata?.supabaseUserId === usuarioId;
}

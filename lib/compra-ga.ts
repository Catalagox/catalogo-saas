export const planesGA = [
  "basic_monthly", "pro_monthly", "pro_annual", "perfil_plus_mensual", "perfil_plus_anual"
] as const;

export function articulo(plan: string, centavos: number) {
  if (!planesGA.some(p => p === plan) || !Number.isSafeInteger(centavos) || centavos <= 0) return null;
  const value = centavos / 100;
  return { currency: "USD", value, items: [{ item_id: plan, item_name: plan, price: value, quantity: 1 }] };
}

// Solo identificadores internos del plan y el importe validado en el servidor.
export function checkoutGA(s: {id:string; livemode:boolean}, plan:string, centavos:number) {
  return s.livemode ? { sesion: s.id, plan, centavos } : null;
}

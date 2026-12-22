import "server-only";
import type Stripe from "stripe";
import { propietarioStripeValido } from "./vinculo-tienda";

/**
 * La asociación en Supabase por sí sola no autoriza consultar la facturación.
 * Las cuentas históricas sin metadatos del propietario requieren revisión.
 */
export async function clienteStripePertenece(
  stripe: Stripe, clienteId: string, usuarioId: string,
): Promise<boolean> {
  const cliente = await stripe.customers.retrieve(clienteId);
  return propietarioStripeValido(cliente, usuarioId);
}

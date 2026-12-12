"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { marcaPanel, inicioLinkes } from "@/lib/sitios/acceso-linkes";
import { supabase } from "@/lib/supabaseClient";
import Header from "./Header";
import Footer from "./Footer";

export default function MarcoCuenta({ children, isLinkes, cuenta }: {
  children: ReactNode; isLinkes: boolean; cuenta: string;
}) {
  const privada = usePathname() === "/suscripcion/perfil-plus";
  const [marca, setMarca] = useState<boolean | null>(null);
  useEffect(() => {
    if (!privada || isLinkes) return;
    let activo = true;
    async function leer() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      const { data } = await supabase.from("catalogos")
        .select("tipo_sitio, dominio_enlace_publico").eq("user_id", user.id).maybeSingle();
      return Boolean(data && marcaPanel(data.tipo_sitio, user.user_metadata?.marca_panel, data.dominio_enlace_publico));
    }
    leer().catch(() => false).then(valor => { if (activo) setMarca(valor); });
    return () => { activo = false; };
  }, [privada, isLinkes]);
  const base = privada && marca && !isLinkes ? inicioLinkes() : "";
  const pendiente = privada && !isLinkes && marca === null;
  return <>
    {pendiente ? <div className="h-16" /> : <Header cuenta={cuenta} isLinkes={isLinkes} baseLinkes={base} />}
    <main className="flex-1">{children}</main>
    {!pendiente && <Footer isLinkes={isLinkes || Boolean(base)} baseLinkes={base} />}
  </>;
}

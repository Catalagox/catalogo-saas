"use client";
import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";

export default function MarcoCuenta({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const perfil = ruta === "/perfil" || ruta === "/inicio-linkes" || ruta === "/suscripcion/perfiles";
  return <>
    <Header isLinkes={perfil} />
    <main className="flex-1">{children}</main>
    <Footer isLinkes={perfil} />
  </>;
}

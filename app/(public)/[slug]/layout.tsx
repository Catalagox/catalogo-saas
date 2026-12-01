import type { ReactNode } from "react";
import SantaVolando from "@/components/navidad/SantaVolando";

export default function SitioPublicoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SantaVolando />
      {children}
    </>
  );
}

"use client";
import { useSyncExternalStore } from "react";
const subscribe = () => () => {};
const servidor = () => "https://linkes.bio";
import { inicioLinkes } from "@/lib/sitios/acceso-linkes";
import Logo from "@/components/marketing/ui/Logo";

export default function LogoPanel({ linkes, size }: { linkes: boolean; size: "sm" | "md" }) {
  const inicio = useSyncExternalStore(subscribe, inicioLinkes, servidor);
  if (!linkes) return <Logo size={size} variant="dashboard" />;
  return (
    <span className="inline-flex rounded-xl bg-white px-2">
      <Logo size={size} variant="dashboard" isLinkes href={inicio} />
    </span>
  );
}

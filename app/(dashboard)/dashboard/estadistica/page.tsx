import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ResumenAnalitica from "@/components/dashboard/ResumenAnalitica";
export default function EstadisticasPage() {
  return <div className="mx-auto w-full max-w-[1440px] min-w-0 space-y-4 pb-10 text-[var(--text-primary)]">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]"><ArrowLeft size={16}/> Mi panel</Link>
    <div className="border-b border-[var(--border-card)] pb-5">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Estadísticas</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">Consulta la actividad y el rendimiento del sitio seleccionado.</p>
    </div>
    <ResumenAnalitica completo />
  </div>;
}

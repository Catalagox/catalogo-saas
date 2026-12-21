import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import ResumenAnalitica from "@/components/dashboard/ResumenAnalitica";
export default function EstadisticasPage(){
  return <div className="mx-auto w-full max-w-6xl min-w-0 space-y-4">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]"><ArrowLeft size={16}/> Mi panel</Link>
    <header className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 sm:p-8">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--dashboard-logo-color)]"><BarChart3 size={18}/> Analítica</span>
      <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">Estadísticas</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">Consulta el rendimiento de tu sitio y descubre cómo interactúa tu audiencia.</p>
    </header>
    <ResumenAnalitica completo />
  </div>;
}

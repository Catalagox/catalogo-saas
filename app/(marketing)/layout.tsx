import SantaVolando from "@/components/navidad/SantaVolando";
import MarcoCuenta from "@/components/marketing/layout/MarcoCuenta";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-white via-gray-50 to-gray-100">
      <SantaVolando decoracion="portada" />
      <MarcoCuenta>{children}</MarcoCuenta>
    </div>
  );
}

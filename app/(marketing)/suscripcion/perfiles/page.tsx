import AccionesPerfilPlus from "@/components/marketing/suscripcion/AccionesPerfilPlus";
export const metadata = {
  title: "Planes para tu perfil | Linkes.bio",
  alternates: { canonical: "https://linkes.bio/suscripcion/perfiles" },
};
export default function Planes() {
  return <AccionesPerfilPlus activo={false} tieneCliente={false} publico />;
}

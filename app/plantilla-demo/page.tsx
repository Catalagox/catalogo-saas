
"use client";

import { useState } from "react";
import Minimalista, {
  CONFIGURACION_MINIMALISTA,
} from "@/components/paginas-web/plantillas/Minimalista";

export default function PlantillaDemoPage() {
  const [configuracion, setConfiguracion] = useState(
    CONFIGURACION_MINIMALISTA,
  );

  return (
    <Minimalista
      configuracion={configuracion}
      modoEditor
      onCambiarFoto={(url) => {
        setConfiguracion((actual) => ({
          ...actual,
          foto: url,
        }));
      }}
      onSeleccionar={(id) => {
        console.log("Elemento seleccionado:", id);
      }}
    />
  );
}

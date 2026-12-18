export function crearEspera() {
  let token = "";
  let fallo = false;
  let resolver: ((valor: string) => void) | undefined;
  function recibir(valor: string) {
    token = valor;
    if (valor) fallo = false;
    if (resolver && valor) resolver(valor);
  }
  function cancelar() {
    resolver?.("");
    token = "";
    fallo = false;
  }
  function error(valor: boolean) {
    fallo = valor;
    if (fallo) {
      token = "";
      resolver?.("");
    }
  }
  async function obtener() {
    if (resolver || fallo) throw new Error("Repite la verificación de seguridad.");
    if (token) {
      const actual = token;
      token = "";
      return actual;
    }
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => resolver?.(""), 20000);
      resolver = valor => {
        clearTimeout(timer);
        resolver = undefined;
        token = "";
        if (valor) resolve(valor);
        else reject(new Error("No se pudo verificar tu conexión. Vuelve a intentarlo."));
      };
    });
  }
  return { recibir, cancelar, error, obtener };
}

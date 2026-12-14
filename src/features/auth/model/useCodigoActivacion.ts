import { useMutation } from "@tanstack/react-query";
import { empleadosEndpoints } from "@/shared/api/endpoints";
import type {
  VerificarCodigoActivacionRequest,
  VerificarPreRegistroRequest,
} from "@/shared/api/types";

/** Envía el código de activación al correo que registró la empresa. */
export function useEnviarCodigoActivacion() {
  return useMutation({
    mutationFn: (data: VerificarPreRegistroRequest) =>
      empleadosEndpoints.enviarCodigoActivacion(data),
  });
}

/** Comprueba el código; si es correcto devuelve los datos del pre-registro. */
export function useVerificarCodigoActivacion() {
  return useMutation({
    mutationFn: (data: VerificarCodigoActivacionRequest) =>
      empleadosEndpoints.verificarCodigoActivacion(data),
  });
}

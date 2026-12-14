// ⚠️ AGNOSTIC — sin React ni navegador (futuro @cerebiia/core)
import { z } from "zod";

/** Quita espacios y guiones que la gente suele escribir al copiar la cuenta. */
export function normalizarNumeroCuenta(valor: string): string {
  return valor.replace(/[\s-]/g, "");
}

/** Cambio de cuenta propia del empleado (mismas reglas que el backend). */
export const cambiarCuentaBancariaSchema = z.object({
  banco_id: z.string().min(1, "Selecciona el banco"),
  tipo_cuenta: z.enum(["ahorros", "corriente"], {
    errorMap: () => ({ message: "Selecciona el tipo de cuenta" }),
  }),
  numero_cuenta: z
    .string()
    .transform(normalizarNumeroCuenta)
    .pipe(z.string().regex(/^\d{6,20}$/, "El número de cuenta debe tener entre 6 y 20 dígitos")),
  password: z.string().min(1, "Ingresa tu contraseña para confirmar"),
  codigo: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().length(6, "Ingresa el código de 6 dígitos que enviamos a tu correo")),
});

export type CambiarCuentaBancariaFormInput = z.input<typeof cambiarCuentaBancariaSchema>;
export type CambiarCuentaBancariaFormValues = z.output<typeof cambiarCuentaBancariaSchema>;

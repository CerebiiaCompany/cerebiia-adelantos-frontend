/**
 * Fondo del panel del formulario de acceso: blanco en móvil (la hoja es la
 * superficie del formulario) y lienzo claro en escritorio, donde flota la tarjeta.
 */
export function AuthFormPanelBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-white lg:bg-[hsl(240_25%_97%)]"
      aria-hidden="true"
    />
  );
}

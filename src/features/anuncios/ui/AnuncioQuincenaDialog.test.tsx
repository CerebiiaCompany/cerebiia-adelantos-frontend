import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoEmpleadoSession } from "@/shared/api/authMappers";
import { AnuncioQuincenaDialog } from "./AnuncioQuincenaDialog";

const pendientesMock = vi.fn();
const marcarMock = vi.fn();
const session = buildDemoEmpleadoSession();

vi.mock("@/features/auth", () => ({ useAuth: () => ({ session }) }));

vi.mock("@/shared/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/config/env")>();
  return { ...actual, env: { ...actual.env, apiUrl: "http://localhost:8000/api/v1" } };
});

vi.mock("@/shared/api/endpoints", () => ({
  empleadosEndpoints: {
    anunciosPendientes: () => pendientesMock(),
    marcarAnuncioVisto: (clave: string) => marcarMock(clave),
  },
}));

function renderAnuncio(habilitado = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AnuncioQuincenaDialog habilitado={habilitado} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AnuncioQuincenaDialog", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "Image",
      class {
        onload: (() => void) | null = null;
        set src(_: string) {
          setTimeout(() => this.onload?.(), 0);
        }
      },
    );
    pendientesMock.mockReset().mockResolvedValue({ pendientes: ["quincena-hasta-el-20"] });
    marcarMock.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("se muestra, se marca una vez y no reaparece al cerrarlo", async () => {
    renderAnuncio();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await waitFor(() => expect(marcarMock).toHaveBeenCalledWith("quincena-hasta-el-20"));

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(marcarMock).toHaveBeenCalledTimes(1);
  });

  it("no aparece si ya lo vio", async () => {
    pendientesMock.mockResolvedValue({ pendientes: [] });
    renderAnuncio();
    await waitFor(() => expect(pendientesMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(marcarMock).not.toHaveBeenCalled();
  });

  it("no aparece ni se gasta mientras no esté habilitado", async () => {
    renderAnuncio(false);
    await waitFor(() => expect(pendientesMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(marcarMock).not.toHaveBeenCalled();
  });
});

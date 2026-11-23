import { useState } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { useAuth } from "@/features/auth";
import {
  CreateEmpleadoButton,
  CreateEmpleadoDialog,
  CustomizeExcelsButton,
  EmpleadosTable,
  ImportEmpleadosButton,
} from "@/features/employer-panel";
import { isSystemUserSession } from "@/shared/api";

export default function EmployerMisEmpleadosPage() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { session } = useAuth();
  const companyName =
    session && isSystemUserSession(session)
      ? session.user.full_name
      : "Tu empresa";

  return (
    <div className="mx-auto max-w-6xl animate-fade-in space-y-6">
      <PageHeader
        icon={Users}
        title="Mis empleados"
        description={`Listado de empleados vinculados a ${companyName}`}
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end [&>*]:min-w-0">
            <CustomizeExcelsButton />
            <ImportEmpleadosButton />
            <CreateEmpleadoButton onClick={() => setCreateDialogOpen(true)} />
          </div>
        }
      />

      <EmpleadosTable />

      <CreateEmpleadoDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}

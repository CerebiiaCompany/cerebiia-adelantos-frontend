import { describe, expect, it } from "vitest";
import {
  buildNominaDescuentosSnapshot,
  buildPayrollClosureSnapshot,
  listPayrollClosureEmployeeAdvances,
  mapSolicitudesToAdvanceAuditRecords,
  mapToAdvanceAuditRecords,
  mapToLoanInstallmentRecords,
  mapToMovementRecords,
} from "./mappers";
import type { RegisteredCompanyAdvance } from "./registryStorage";

const sampleAdvances: RegisteredCompanyAdvance[] = [
  {
    id: "adv-1",
    empresaId: "empresa-1",
    employeeId: "emp-1",
    employeeName: "Ana Pérez",
    employeeDocument: "123",
    baseSalary: 2_000_000,
    advancedAmount: 400_000,
    installments: 1,
    feeAmount: 8_000,
    netDisbursedAmount: 400_000,
    status: "procesado",
    requestedAt: "2026-06-19T10:00:00-05:00",
    transferId: "TRF-1",
    paymentEvidenceUrl: null,
    rejectionReason: null,
  },
  {
    id: "adv-2",
    empresaId: "empresa-1",
    employeeId: "emp-2",
    employeeName: "Luis Gómez",
    employeeDocument: "456",
    baseSalary: 3_000_000,
    advancedAmount: 900_000,
    installments: 3,
    feeAmount: 16_000,
    feePerCuotaSnapshot: 8_000,
    netDisbursedAmount: 900_000,
    status: "procesado",
    requestedAt: "2026-06-19T11:00:00-05:00",
    transferId: "TRF-2",
    paymentEvidenceUrl: "https://cdn.example.com/comprobante.pdf",
    rejectionReason: null,
  },
];

const melannyCase: RegisteredCompanyAdvance[] = [
  {
    id: "adv-rechazado",
    empresaId: "empresa-1",
    employeeId: "emp-m",
    employeeName: "Melanny Guate",
    employeeDocument: "1005026054",
    baseSalary: 1_700_000,
    advancedAmount: 500_000,
    installments: 2,
    feeAmount: 16_000,
    netDisbursedAmount: 500_000,
    status: "rechazado",
    requestedAt: "2026-07-14T10:00:00-05:00",
    transferId: "TRF-R",
    paymentEvidenceUrl: null,
    rejectionReason: "No se puede",
  },
  {
    id: "adv-aprobado",
    empresaId: "empresa-1",
    employeeId: "emp-m",
    employeeName: "Melanny Guate",
    employeeDocument: "1005026054",
    baseSalary: 1_700_000,
    advancedAmount: 100_000,
    installments: 1,
    feeAmount: 12_000,
    netDisbursedAmount: 100_000,
    status: "procesado",
    requestedAt: "2026-07-14T13:00:00-05:00",
    transferId: "TRF-A",
    paymentEvidenceUrl: "http://localhost:9000/media/x.jpe",
    rejectionReason: null,
  },
];

describe("employer audit mappers", () => {
  it("mapea adelantos para monitoreo con salario del endpoint", () => {
    const records = mapToAdvanceAuditRecords(sampleAdvances, [
      {
        id: "emp-1",
        documento: "123",
        nombre: "Ana Pérez",
        salario: "2500000.00",
        banco_id: "bank-1",
        banco_nombre: "Bancolombia",
        numero_cuenta: "1",
        tipo_documento: "cc",
        email_empleado: "ana@empresa.com",
        celular: "3001234567",
        tipo_contrato: "indefinido",
        fecha_ingreso: "2024-01-01",
        tipo_cuenta: "ahorros",
        estado: "activo",
        empresa_id: "empresa-1",
        created_at: "",
        updated_at: "",
      },
    ]);

    const anaRecord = records.find((record) => record.employeeDocument === "123");
    expect(anaRecord?.baseSalary).toBe(2_500_000);
    expect(anaRecord?.installments).toBe(1);
  });

  it("mapea solicitudes API a registros de monitoreo", () => {
    const records = mapSolicitudesToAdvanceAuditRecords(
      [
        {
          id: "sol-1",
          empleado_id: "emp-1",
          empresa_id: "empresa-1",
          monto: "400000.00",
          numero_cuotas_snapshot: 2,
          plazo_dias_snapshot: 60,
          estado: "solicitado",
          created_at: "2026-06-22T16:56:49Z",
        },
      ],
      [
        {
          id: "emp-1",
          documento: "123",
          nombre: "Ana Pérez",
          salario: "2000000.00",
          banco_id: "bank-1",
          banco_nombre: "Bancolombia",
          numero_cuenta: "1",
          tipo_documento: "cc",
          email_empleado: "ana@empresa.com",
          celular: "3001234567",
          tipo_contrato: "indefinido",
          fecha_ingreso: "2024-01-01",
          tipo_cuenta: "ahorros",
          estado: "activo",
          empresa_id: "empresa-1",
          created_at: "",
          updated_at: "",
        },
      ],
    );

    expect(records).toHaveLength(1);
    expect(records[0].advancedAmount).toBe(400_000);
    expect(records[0].status).toBe("en_curso");
    expect(records[0].installments).toBe(2);
  });

  it("incluye adelantos desde 1 cuota en seguimiento y calcula cuotas pagadas/pendientes", () => {
    const trackedAdvances: RegisteredCompanyAdvance[] = [
      {
        ...sampleAdvances[0],
        id: "adv-single-track",
        installments: 1,
        advancedAmount: 400_000,
        isPaid: true,
        estadoApi: "pagado",
        pagadoEn: "2026-08-12T10:00:00-05:00",
        cuotas: [
          {
            numero: 1,
            monto: 400000,
            tarifa_cuota: 8_000,
            fecha_corte: "2026-08-31",
            estado: "pagada",
            fecha_pago: "2026-08-30",
          },
        ],
      },
      {
        ...sampleAdvances[0],
        id: "adv-multi-track",
        installments: 2,
        advancedAmount: 200_000,
        isPaid: true,
        estadoApi: "pagado",
        pagadoEn: "2026-08-15T10:00:00-05:00",
        cuotas: [
          {
            numero: 1,
            monto: 100000,
            tarifa_cuota: 8_000,
            fecha_corte: "2026-08-31",
            estado: "pagada",
            fecha_pago: "2026-08-30",
          },
          {
            numero: 2,
            monto: 100000,
            tarifa_cuota: 8_000,
            fecha_corte: "2026-09-30",
            estado: "pendiente",
            fecha_pago: null,
          },
        ],
      },
    ];

    const loans = mapToLoanInstallmentRecords(trackedAdvances);
    expect(loans).toHaveLength(2);

    const multiLoan = loans.find((loan) => loan.id === "adv-multi-track");
    expect(multiLoan).toBeDefined();
    expect(multiLoan?.totalInstallments).toBe(2);
    expect(multiLoan?.paidInstallments).toBe(1);
    expect(multiLoan?.pendingInstallments).toBe(1);
    expect(multiLoan?.installmentValue).toBe(100_000);
    expect(multiLoan?.commissionValue).toBe(8_000);
    expect(multiLoan?.totalDiscountValue).toBe(108_000);
    expect(multiLoan?.pendingBalance).toBe(100_000);
    expect(multiLoan?.firstLiberationDate).toBe("2026-08-15T10:00:00-05:00");

    const singleLoan = loans.find((loan) => loan.id === "adv-single-track");
    expect(singleLoan).toBeDefined();
    expect(singleLoan?.totalInstallments).toBe(1);
    expect(singleLoan?.paidInstallments).toBe(1);
    expect(singleLoan?.pendingInstallments).toBe(0);
    expect(singleLoan?.installmentValue).toBe(0);
    expect(singleLoan?.commissionValue).toBe(0);
    expect(singleLoan?.totalDiscountValue).toBe(0);
    expect(singleLoan?.pendingBalance).toBe(0);
    expect(singleLoan?.firstLiberationDate).toBe("2026-08-12T10:00:00-05:00");
  });

  it("desembolsado sin detalle de cuotas sigue debiendo todo", () => {
    const [loan] = mapToLoanInstallmentRecords([
      { ...sampleAdvances[0], installments: 1, advancedAmount: 400_000, estadoApi: "pagado" },
    ]);
    expect(loan.paidInstallments).toBe(0);
    expect(loan.pendingBalance).toBe(400_000);
    expect(loan.isFullyPaid).toBe(false);
  });

  it("el cierre usa el monto real de la cuota (la última absorbe el residuo)", () => {
    const cuotas = [33_333, 33_333, 33_334].map((monto, i) => ({
      numero: i + 1,
      monto,
      tarifa_cuota: i === 0 ? 0 : 8_000,
      fecha_corte: `2026-0${6 + i}-30`,
      estado: "pendiente",
      fecha_pago: null,
    }));
    const closure = buildPayrollClosureSnapshot(
      [
        {
          ...sampleAdvances[0],
          installments: 3,
          advancedAmount: 100_000,
          requestedAt: "2026-06-10T10:00:00-05:00",
          cuotas,
        },
      ],
      new Date("2026-08-20T12:00:00-05:00"),
    );
    expect(closure.totalPayrollDeductions).toBe(41_334);
  });

  it("excluye rechazados del seguimiento de cuotas", () => {
    const loans = mapToLoanInstallmentRecords([melannyCase[0]]);
    expect(loans).toHaveLength(0);
  });

  it("genera movimientos desde adelantos reales", () => {
    const movements = mapToMovementRecords(sampleAdvances);
    expect(movements).toHaveLength(2);
    expect(movements[0].netDisbursedAmount).toBe(900_000);
    expect(movements[0].installments).toBe(3);
    expect(movements[0].status).toBeDefined();
    expect(movements[0].paymentEvidenceUrl).toBe(
      "https://cdn.example.com/comprobante.pdf",
    );
  });

  it("consolida retenciones del mes actual", () => {
    const closure = buildPayrollClosureSnapshot(
      sampleAdvances,
      new Date("2026-06-20T12:00:00-05:00"),
    );

    expect(closure.monthKey).toBe("2026-06");
    expect(closure.employeeSummaries).toHaveLength(2);
    // Ana 400k + 8k comisión, Luis 300k + 0 comisión primer mes
    expect(closure.totalPayrollDeductions).toBe(708_000);
    expect(closure.providerReimbursement).toBe(708_000);

    const ana = closure.employeeSummaries.find(
      (item) => item.employeeDocument === "123",
    );
    expect(ana?.advancesCount).toBe(1);
    expect(ana?.installments).toBe(1);
    expect(ana?.installmentValue).toBe(400_000);
    expect(ana?.installmentProgressLabel).toBe("1 de 1 cuota");
    expect(ana?.principalTotal).toBe(400_000);
    expect(ana?.loanInstallmentsTotal).toBe(400_000);

    const luis = closure.employeeSummaries.find(
      (item) => item.employeeDocument === "456",
    );
    expect(luis?.advancesCount).toBe(1);
    expect(luis?.installments).toBe(3);
    expect(luis?.installmentValue).toBe(300_000);
    expect(luis?.installmentProgressLabel).toBe("1 de 3 cuotas");
    expect(luis?.principalTotal).toBe(900_000);
    expect(luis?.loanInstallmentsTotal).toBe(300_000);
    // Promo (fee 16k = 8k×2): 1ª cuota gratis → comisión 0 en mes de solicitud
    expect(luis?.feesTotal).toBe(0);
    expect(closure.totalPayrollDeductions).toBe(708_000);
  });

  it("reembolsa al proveedor solo la cuota del mes en planes multi-cuota", () => {
    const advance: RegisteredCompanyAdvance[] = [
      {
        ...sampleAdvances[1],
        id: "adv-2cuotas",
        advancedAmount: 200_000,
        installments: 2,
        feeAmount: 8_000,
        feePerCuotaSnapshot: 8_000,
        requestedAt: "2026-06-10T10:00:00-05:00",
      },
    ];

    const june = buildPayrollClosureSnapshot(
      advance,
      new Date("2026-06-20T12:00:00-05:00"),
    );
    expect(june.providerReimbursement).toBe(100_000);
    expect(june.totalPayrollDeductions).toBe(100_000);
    expect(june.employeeSummaries[0].advancesCount).toBe(1);
    expect(june.employeeSummaries[0].installmentProgressLabel).toBe(
      "1 de 2 cuotas",
    );
    expect(june.employeeSummaries[0].principalTotal).toBe(200_000);
    expect(june.employeeSummaries[0].loanInstallmentsTotal).toBe(100_000);
    expect(june.employeeSummaries[0].feesTotal).toBe(0);

    const july = buildPayrollClosureSnapshot(
      advance,
      new Date("2026-07-15T12:00:00-05:00"),
    );
    expect(july.providerReimbursement).toBe(108_000);
    expect(july.totalPayrollDeductions).toBe(108_000);
    expect(july.employeeSummaries[0].loanInstallmentsTotal).toBe(100_000);
    expect(july.employeeSummaries[0].installmentProgressLabel).toBe(
      "2 de 2 cuotas",
    );
    expect(july.employeeSummaries[0].principalTotal).toBe(200_000);
    expect(july.employeeSummaries[0].feesTotal).toBe(8_000);
    // No se “realizó” en julio: solo se cobra la cuota 2.
    expect(july.employeeSummaries[0].advancesCount).toBe(0);

    const august = buildPayrollClosureSnapshot(
      advance,
      new Date("2026-08-15T12:00:00-05:00"),
    );
    expect(august.employeeSummaries).toHaveLength(0);
    expect(august.providerReimbursement).toBe(0);
  });

  it("retenciones ignoran el adelanto rechazado (caso Melanny)", () => {
    const closure = buildPayrollClosureSnapshot(
      melannyCase,
      new Date("2026-07-14T15:00:00-05:00"),
    );

    expect(closure.employeeSummaries).toHaveLength(1);
    expect(closure.employeeSummaries[0].advancesCount).toBe(1);
    expect(closure.employeeSummaries[0].installments).toBe(1);
    expect(closure.employeeSummaries[0].advancesTotal).toBe(100_000);
    expect(closure.employeeSummaries[0].loanInstallmentsTotal).toBe(100_000);
    expect(closure.employeeSummaries[0].installmentProgressLabel).toBe(
      "1 de 1 cuota",
    );
    expect(closure.totalPayrollDeductions).toBe(112_000);
    expect(closure.providerReimbursement).toBe(112_000);
  });

  it("marca cuotas mixtas cuando un empleado tiene planes distintos", () => {
    const mixed: RegisteredCompanyAdvance[] = [
      {
        ...sampleAdvances[0],
        id: "adv-a",
        employeeId: "emp-x",
        employeeName: "Carlos Mixed",
        employeeDocument: "999",
        installments: 1,
        advancedAmount: 200_000,
        requestedAt: "2026-06-10T10:00:00-05:00",
      },
      {
        ...sampleAdvances[1],
        id: "adv-b",
        employeeId: "emp-x",
        employeeName: "Carlos Mixed",
        employeeDocument: "999",
        installments: 2,
        advancedAmount: 400_000,
        requestedAt: "2026-06-12T10:00:00-05:00",
      },
    ];

    const closure = buildPayrollClosureSnapshot(
      mixed,
      new Date("2026-06-20T12:00:00-05:00"),
    );

    expect(closure.employeeSummaries).toHaveLength(1);
    expect(closure.employeeSummaries[0].advancesCount).toBe(2);
    expect(closure.employeeSummaries[0].installments).toBeNull();
    expect(closure.employeeSummaries[0].installmentValue).toBeNull();
  });

  it("descuenta cuotas liberadas por Super Admin y marca paz y salvo", () => {
    const paidAdvances: RegisteredCompanyAdvance[] = [
      {
        ...sampleAdvances[0],
        id: "adv-paid-1",
        employeeId: "emp-1",
        employeeName: "Jose Andres Vargas Soto",
        employeeDocument: "1090545465",
        installments: 1,
        advancedAmount: 300_000,
        requestedAt: "2026-08-10T10:00:00-05:00",
        isPaid: true,
        estadoApi: "pagado",
        cuotas: [
          {
            numero: 1,
            monto: 300_000,
            estado: "pagada",
            fecha_pago: "2026-08-10",
          },
        ],
      },
      {
        ...sampleAdvances[0],
        id: "adv-paid-2",
        employeeId: "emp-2",
        employeeName: "Melanny Yilyan Guate Restrepo",
        employeeDocument: "1005026054",
        installments: 1,
        advancedAmount: 600_000,
        requestedAt: "2026-08-10T10:00:00-05:00",
        isPaid: true,
        estadoApi: "pagado",
        cuotas: [
          {
            numero: 1,
            monto: 600_000,
            estado: "pagada",
            fecha_pago: "2026-08-10",
          },
        ],
      },
    ];

    const closure = buildPayrollClosureSnapshot(
      paidAdvances,
      new Date("2026-08-15T12:00:00-05:00"),
    );

    expect(closure.totalPayrollDeductions).toBe(916_000);
    expect(closure.totalPaid).toBe(916_000);
    expect(closure.totalPending).toBe(0);
    expect(closure.providerReimbursement).toBe(0);
    expect(closure.isAllSettled).toBe(true);
    expect(closure.employeeSummaries[0].isSettled).toBe(true);
    expect(closure.employeeSummaries[0].statusLabel).toBe("Saldado");
    expect(closure.employeeSummaries[1].isSettled).toBe(true);
    expect(closure.employeeSummaries[1].statusLabel).toBe("Saldado");
  });

  it("mantiene pendiente las cuotas de meses futuros en planes multi-cuota", () => {
    const multiMonthAdvances: RegisteredCompanyAdvance[] = [
      {
        ...sampleAdvances[0],
        id: "adv-multi-1",
        employeeId: "emp-1",
        employeeName: "Jose Andres Vargas Soto",
        employeeDocument: "1090545465",
        installments: 2,
        advancedAmount: 200_000,
        requestedAt: "2026-08-10T10:00:00-05:00",
        isPaid: true,
        estadoApi: "pagado",
        cuotas: [
          {
            numero: 1,
            monto: 100_000,
            estado: "pagada",
            fecha_pago: "2026-08-10",
          },
          {
            numero: 2,
            monto: 100_000,
            estado: "pendiente",
            fecha_pago: null,
          },
        ],
      },
    ];

    // Agosto (mes de solicitud / cuota 1 liberada)
    const augustClosure = buildPayrollClosureSnapshot(
      multiMonthAdvances,
      new Date("2026-08-15T12:00:00-05:00"),
    );
    expect(augustClosure.totalPayrollDeductions).toBe(100_000);
    expect(augustClosure.totalPaid).toBe(100_000);
    expect(augustClosure.totalPending).toBe(0);
    expect(augustClosure.providerReimbursement).toBe(0);
    expect(augustClosure.isAllSettled).toBe(true);
    expect(augustClosure.employeeSummaries[0].statusLabel).toBe("Saldado");

    // Septiembre (mes siguiente / cuota 2 de 2 pendiente)
    const septemberClosure = buildPayrollClosureSnapshot(
      multiMonthAdvances,
      new Date("2026-09-15T12:00:00-05:00"),
    );
    expect(septemberClosure.totalPayrollDeductions).toBe(108_000);
    expect(septemberClosure.totalPaid).toBe(0);
    expect(septemberClosure.totalPending).toBe(108_000);
    expect(septemberClosure.providerReimbursement).toBe(108_000);
    expect(septemberClosure.isAllSettled).toBe(false);
    expect(septemberClosure.employeeSummaries[0].isSettled).toBe(false);
    expect(septemberClosure.employeeSummaries[0].statusLabel).toBe("Pendiente");
  });

  it("lista adelantos del empleado para el detalle del mes", () => {
    const detail = listPayrollClosureEmployeeAdvances(
      sampleAdvances,
      "456",
      new Date("2026-06-20T12:00:00-05:00"),
    );

    expect(detail).toHaveLength(1);
    expect(detail[0].employeeName).toBe("Luis Gómez");
    expect(detail[0].advancedAmount).toBe(900_000);
  });

  it("construye el snapshot de cuotas a descontar del dashboard para el periodo actual", () => {
    const danielaAdvances: RegisteredCompanyAdvance[] = [
      {
        id: "adv-daniela-3c",
        empresaId: "empresa-1",
        employeeId: "emp-d",
        employeeName: "Daniela Gonzales",
        employeeDocument: "1111111111",
        baseSalary: 3_000_000,
        advancedAmount: 300_000,
        installments: 3,
        feeAmount: 24_000,
        netDisbursedAmount: 300_000,
        status: "procesado",
        requestedAt: "2026-08-10T10:00:00-05:00",
        transferId: "TRF-D1",
        paymentEvidenceUrl: null,
        rejectionReason: null,
        cuotas: [
          {
            id: "c-d1",
            numero: 1,
            monto: 100_000,
            fecha_corte: "2026-08-30",
            estado: "pagada",
            fecha_pago: "2026-08-25",
          },
          {
            id: "c-d2",
            numero: 2,
            monto: 100_000,
            fecha_corte: "2026-09-30",
            estado: "pagada",
            fecha_pago: "2026-08-25",
          },
          {
            id: "c-d3",
            numero: 3,
            monto: 100_000,
            fecha_corte: "2026-10-30",
            estado: "pagada",
            fecha_pago: "2026-08-25",
          },
        ],
      },
      {
        id: "adv-daniela-1c",
        empresaId: "empresa-1",
        employeeId: "emp-d",
        employeeName: "Daniela Gonzales",
        employeeDocument: "1111111111",
        baseSalary: 3_000_000,
        advancedAmount: 200_000,
        installments: 1,
        feeAmount: 8_000,
        netDisbursedAmount: 200_000,
        status: "procesado",
        requestedAt: "2026-08-15T10:00:00-05:00",
        transferId: "TRF-D2",
        paymentEvidenceUrl: null,
        rejectionReason: null,
        isPaid: true,
      },
      {
        id: "adv-jesus-1c",
        empresaId: "empresa-1",
        employeeId: "emp-j",
        employeeName: "Jesus Perez",
        employeeDocument: "1231231231",
        baseSalary: 1_500_000,
        advancedAmount: 100_000,
        installments: 1,
        feeAmount: 8_000,
        netDisbursedAmount: 100_000,
        status: "procesado",
        requestedAt: "2026-08-12T10:00:00-05:00",
        transferId: "TRF-J",
        paymentEvidenceUrl: null,
        rejectionReason: null,
        isPaid: true,
      },
    ];

    const snapshot = buildNominaDescuentosSnapshot(danielaAdvances, "2026-08");

    expect(snapshot.periodo).toBe("2026-08");
    expect(snapshot.totalDescontar).toBe(316_000);
    expect(snapshot.totalDescontado).toBe(100_000);
    expect(snapshot.totalGeneral).toBe(416_000);
    expect(snapshot.empleadosConDescuento).toBe(2);
    expect(snapshot.cuotasDelMes).toBe(3);

    const daniela = snapshot.resumen.find(
      (r) => r.documento === "1111111111",
    );
    expect(daniela).toBeDefined();
    expect(daniela?.fullName).toBe("Daniela Gonzales");
    expect(daniela?.cantidadAdelantos).toBe(2);
    expect(daniela?.cuotasMes).toBe(2);
    expect(daniela?.totalDescontar).toBe(208_000);
    expect(daniela?.totalDescontado).toBe(100_000);
    expect(daniela?.totalGeneral).toBe(308_000);
    expect(daniela?.cuotas).toHaveLength(2);
    expect(daniela?.cuotas[0].cuota_numero).toBe(1);
    expect(daniela?.cuotas[0].total_cuotas).toBe(3);
    expect(daniela?.cuotas[0].estado_cuota).toBe("pagada");
    expect(daniela?.cuotas[0].monto_a_descontar).toBe("100000");

    const jesus = snapshot.resumen.find(
      (r) => r.documento === "1231231231",
    );
    expect(jesus).toBeDefined();
    expect(jesus?.totalDescontar).toBe(108_000);
    expect(jesus?.cuotasMes).toBe(1);
  });
});

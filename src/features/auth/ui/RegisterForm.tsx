import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SupportLink } from "@/features/support";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/shared/config/routes";
import { env } from "@/shared/config/env";
import { toast } from "sonner";
import { ApiError, mapTipoDocumentoFromApi, mapTipoDocumentoToApi } from "@/shared/api";
import {
  joinNombreCompleto,
  splitNombreCompleto,
} from "@/shared/api/verificarPreRegistroMappers";
import type {
  CodigoEnviadoResponse,
  UserProfileData,
  VerificarPreRegistroResponse,
} from "@/shared/api/types";
import { PAYMENT_DAY_DEFAULT } from "@/shared/constants/colombia";
import { loadColombianMajorCities } from "@/shared/constants/colombian-cities.loader";
import {
  normalizeEmail,
  sanitizeColombianPhone,
  type ActivationConfirmFormValues,
  type BasicInfoFormValues,
  type ContactEmailFormValues,
  type ContactPhoneFormValues,
  type IdentityUploadFormValues,
  type PasswordFormValues,
  type ReviewStepFormValues,
  type VerifyDocumentFormValues,
} from "@/shared/validations/register.schema";
import { useCompanies } from "../model/useCompanies";
import {
  clearRegisterDraft,
  hydrateRegisterDraftState,
} from "../model/useRegisterDraftPersistence.types";
import { useRegisterDraftPersistence } from "../model/useRegisterDraftPersistence";
import { useRegisterUser } from "../model/useRegisterUser";
import { useVerifyDocument } from "../model/useVerifyDocument";
import { useVerifyPreRegistro } from "../model/useVerifyPreRegistro";
import { useActivateEmpleado } from "../model/useActivateEmpleado";
import {
  useEnviarCodigoActivacion,
  useVerificarCodigoActivacion,
} from "../model/useCodigoActivacion";
import { RegisterCard } from "./RegisterCard";
import {
  RegisterStepIndicator,
  type RegisterFlowType,
  type RegisterStepId,
} from "./RegisterStepIndicator";
import {
  RegisterDocumentStep,
  type DocumentVerificationStatus,
} from "./steps/RegisterDocumentStep";
import { RegisterBasicInfoStep } from "./steps/RegisterBasicInfoStep";
import { RegisterContactEmailStep } from "./steps/RegisterContactEmailStep";
import { RegisterContactPhoneStep } from "./steps/RegisterContactPhoneStep";
import { RegisterIdentityUploadStep } from "./steps/RegisterIdentityUploadStep";
import { RegisterPasswordStep } from "./steps/RegisterPasswordStep";
import { RegisterConfirmDataStep } from "./steps/RegisterConfirmDataStep";
import { RegisterVerifyCodeStep } from "./steps/RegisterVerifyCodeStep";
import { RegisterReviewStep } from "./steps/RegisterReviewStep";
import { RegisterSelfieValidationStep } from "./steps/RegisterSelfieValidationStep";
import { RegisterLaborCertificationStep } from "./steps/RegisterLaborCertificationStep";
import {
  RegisterStepTransition,
  type RegisterStepDirection,
} from "./RegisterStepTransition";

const NEW_USER_STEP_ORDER: RegisterStepId[] = [
  "document",
  "basic-info",
  "contact-email",
  "contact-phone",
  "identity-upload",
  "review",
  "selfie-validation",
  "labor-certification",
  "password",
];

const EXISTING_USER_STEP_ORDER: RegisterStepId[] = [
  "document",
  "contact-email",
  "contact-phone",
  "identity-upload",
  "review",
  "selfie-validation",
  "labor-certification",
  "password",
];

const ACTIVATION_STEP_ORDER: RegisterStepId[] = [
  "document",
  "verify-code",
  "confirm-data",
  "password",
];

function getStepOrderIndex(
  stepId: RegisterStepId,
  flowType: RegisterFlowType,
): number {
  const order =
    flowType === "activation"
      ? ACTIVATION_STEP_ORDER
      : flowType === "existing"
        ? EXISTING_USER_STEP_ORDER
        : NEW_USER_STEP_ORDER;
  return order.indexOf(stepId);
}

const EMPTY_DOCUMENT_DATA: VerifyDocumentFormValues = {
  documentType: undefined as unknown as VerifyDocumentFormValues["documentType"],
  documentNumber: "",
  acceptMandatorySensitiveTreatment: false,
  acceptAccessoryTreatment: false,
};

const EMPTY_BASIC_INFO: BasicInfoFormValues = {
  firstNames: "",
  lastNames: "",
  gender: undefined as unknown as BasicInfoFormValues["gender"],
  cityId: "",
  department: undefined as unknown as BasicInfoFormValues["department"],
  address: "",
  companyId: "",
  paymentDay: PAYMENT_DAY_DEFAULT,
};

const EMPTY_CONTACT_EMAIL: ContactEmailFormValues = {
  email: "",
  acceptDataPolicy: false,
  acceptRecords: false,
};

const EMPTY_CONTACT_PHONE: ContactPhoneFormValues = {
  phone: "",
  acceptWalletContract: false,
  acceptTemporaryStorage: false,
};

const EMPTY_IDENTITY_UPLOAD: IdentityUploadFormValues = {
  frontFile: null,
  backFile: null,
};

const EMPTY_SELFIE_FILE: File | null = null;
const EMPTY_LABOR_CERT_FILE: File | null = null;

const EMPTY_ACTIVATION_CONFIRM: ActivationConfirmFormValues = {
  nombres: "",
  apellidos: "",
  documentType: "CC",
  documentNumber: "",
  phone: "",
  accountType: "ahorros",
  bankId: "",
  accountNumber: "",
};

const STEP_HEADERS: Record<
  RegisterStepId,
  { title: string; subtitle: string }
> = {
  document: {
    title: "Crea tu cuenta",
    subtitle: "Ingresa tu documento de identidad para verificar",
  },
  "basic-info": {
    title: "Datos personales",
    subtitle: "Completa tu información básica para registrarte",
  },
  "contact-email": {
    title: "Correo electrónico",
    subtitle: "Ingresa tu correo y autoriza el tratamiento de datos",
  },
  "contact-phone": {
    title: "Número celular",
    subtitle: "Confirma tu celular y las autorizaciones requeridas",
  },
  "identity-upload": {
    title: "Documento de identidad",
    subtitle: "Cargue su documento oficial para validación de identidad",
  },
  review: {
    title: "Revisa tus datos",
    subtitle: "Confirma que tu información esté correcta antes de continuar",
  },
  "verify-code": {
    title: "Revisa tu correo",
    subtitle: "Confirma que eres tú con el código que te enviamos",
  },
  "confirm-data": {
    title: "Confirma tus datos",
    subtitle:
      "Revisa la información de tu pre-registro y corrige lo necesario",
  },
  "selfie-validation": {
    title: "Validación facial",
    subtitle:
      "Toma una selfie sosteniendo en mano el documento que cargaste, junto a tu rostro",
  },
  "labor-certification": {
    title: "Certificación laboral",
    subtitle: "Carga y valida tu certificación laboral vigente",
  },
  password: {
    title: "Crea tu contraseña",
    subtitle: "Define una contraseña segura para tu cuenta",
  },
};

function RegisterSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[420px] animate-pulse space-y-6 p-8 sm:p-10">
      <div className="space-y-3">
        <div className="h-7 w-48 rounded-lg bg-secondary" />
        <div className="h-4 w-full max-w-xs rounded-md bg-secondary/70" />
      </div>
      <div className="space-y-4">
        <div className="h-11 rounded-xl bg-secondary/80" />
        <div className="h-11 rounded-xl bg-secondary/80" />
        <div className="h-11 rounded-xl bg-secondary" />
      </div>
    </div>
  );
}

function toProfileFromBasicInfo(
  values: BasicInfoFormValues,
  companies: { id: string; name: string }[],
  cityName: string,
): UserProfileData {
  const company = companies.find((c) => c.id === values.companyId);

  return {
    firstNames: values.firstNames,
    lastNames: values.lastNames,
    gender: values.gender,
    cityId: values.cityId,
    cityName,
    department: values.department,
    address: values.address,
    companyId: values.companyId,
    companyName: company?.name ?? "",
    paymentDay: values.paymentDay,
    email: "",
    phone: "",
  };
}

export function RegisterForm({
  onStepChange,
}: {
  onStepChange?: (step: RegisterStepId) => void;
}) {
  const [isReady, setIsReady] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [step, setStep] = useState<RegisterStepId>("document");
  const [stepDirection, setStepDirection] =
    useState<RegisterStepDirection>("forward");
  const [flowType, setFlowType] = useState<RegisterFlowType>("new");
  const [verificationStatus, setVerificationStatus] =
    useState<DocumentVerificationStatus>("idle");

  const [documentData, setDocumentData] = useState<VerifyDocumentFormValues>({
    documentType: undefined as unknown as VerifyDocumentFormValues["documentType"],
    documentNumber: "",
    acceptMandatorySensitiveTreatment: false,
    acceptAccessoryTreatment: false,
  });
  /** Documento que ya escribió, para que soporte sepa de quién se trata. */
  const documentoSoporte = [documentData.documentType, documentData.documentNumber]
    .filter(Boolean)
    .join(" ")
    .trim();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [basicInfo, setBasicInfo] =
    useState<BasicInfoFormValues>(EMPTY_BASIC_INFO);
  const [contactEmail, setContactEmail] =
    useState<ContactEmailFormValues>(EMPTY_CONTACT_EMAIL);
  const [contactPhone, setContactPhone] =
    useState<ContactPhoneFormValues>(EMPTY_CONTACT_PHONE);
  const [identityUpload, setIdentityUpload] =
    useState<IdentityUploadFormValues>(EMPTY_IDENTITY_UPLOAD);
  const [selfieFile, setSelfieFile] = useState<File | null>(EMPTY_SELFIE_FILE);
  const [laborCertFile, setLaborCertFile] = useState<File | null>(
    EMPTY_LABOR_CERT_FILE,
  );
  const [activationConfirm, setActivationConfirm] =
    useState<ActivationConfirmFormValues>(EMPTY_ACTIVATION_CONFIRM);
  const [activationBankName, setActivationBankName] = useState("");
  // Código del correo: no se guarda en el borrador (vence y es de un solo uso).
  const [activationCode, setActivationCode] = useState("");
  const [codigoEnviado, setCodigoEnviado] = useState<CodigoEnviadoResponse | null>(null);
  const [reenviarDesde, setReenviarDesde] = useState(0);
  const [codigoError, setCodigoError] = useState<string | null>(null);

  const { mutate: enviarCodigo, isPending: isSendingCode } =
    useEnviarCodigoActivacion();
  const { mutate: verificarCodigo, isPending: isVerifyingCode } =
    useVerificarCodigoActivacion();
  const { mutate: verifyDocument, isPending: isVerifying } =
    useVerifyDocument();
  const { mutate: verifyPreRegistro, isPending: isVerifyingPreRegistro } =
    useVerifyPreRegistro();
  const { mutate: registerUser, isPending: isRegistering } = useRegisterUser();
  const { mutate: activateEmpleado, isPending: isActivating } =
    useActivateEmpleado();
  const { data: companies = [], isLoading: isLoadingCompanies } =
    useCompanies();

  const draftState = useMemo(
    () => ({
      step,
      flowType,
      verificationStatus,
      documentData,
      profile,
      basicInfo,
      contactEmail,
      contactPhone,
      identityUpload,
      selfieFile,
      laborCertFile,
    }),
    [
      step,
      flowType,
      verificationStatus,
      documentData,
      profile,
      basicInfo,
      contactEmail,
      contactPhone,
      identityUpload,
      selfieFile,
      laborCertFile,
    ],
  );

  useRegisterDraftPersistence({
    enabled: isReady && !isHydrating,
    state: draftState,
  });

  const resetRegistrationState = useCallback(() => {
    setStep("document");
    setStepDirection("back");
    setFlowType("new");
    setVerificationStatus("idle");
    setDocumentData(EMPTY_DOCUMENT_DATA);
    setProfile(null);
    setBasicInfo(EMPTY_BASIC_INFO);
    setContactEmail(EMPTY_CONTACT_EMAIL);
    setContactPhone(EMPTY_CONTACT_PHONE);
    setIdentityUpload(EMPTY_IDENTITY_UPLOAD);
    setSelfieFile(EMPTY_SELFIE_FILE);
    setLaborCertFile(EMPTY_LABOR_CERT_FILE);
    setActivationConfirm(EMPTY_ACTIVATION_CONFIRM);
    setActivationBankName("");
    setActivationCode("");
    setCodigoEnviado(null);
    setReenviarDesde(0);
    setCodigoError(null);
  }, []);

  const handleResetRegistration = useCallback(async () => {
    await clearRegisterDraft();
    resetRegistrationState();
  }, [resetRegistrationState]);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    let cancelled = false;

    async function initializeForm() {
      const params = new URLSearchParams(window.location.search);
      const shouldStartFresh = params.get("activar") === "1";

      if (shouldStartFresh) {
        await clearRegisterDraft();
        params.delete("activar");
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`;
        window.history.replaceState({}, "", nextUrl);
      } else {
        const restored = await hydrateRegisterDraftState();
        if (!cancelled && restored) {
          // La activación no se retoma a mitad: el código y los datos bancarios no
          // se guardan en el borrador, así que se vuelve a verificar el documento.
          setStep(restored.flowType === "activation" ? "document" : restored.step);
          setFlowType(restored.flowType);
          setVerificationStatus(
            restored.verificationStatus !== "idle" &&
              !restored.documentData.acceptMandatorySensitiveTreatment
              ? "idle"
              : restored.verificationStatus,
          );
          setDocumentData({
            ...restored.documentData,
            acceptMandatorySensitiveTreatment:
              restored.documentData.acceptMandatorySensitiveTreatment ?? false,
            acceptAccessoryTreatment:
              restored.documentData.acceptAccessoryTreatment ?? false,
          });
          setProfile(restored.profile);
          setBasicInfo(restored.basicInfo);
          setContactEmail(restored.contactEmail);
          setContactPhone(restored.contactPhone);
          setIdentityUpload(restored.identityUpload);
          setSelfieFile(restored.selfieFile);
          setLaborCertFile(restored.laborCertFile);
        }
      }

      if (cancelled) return;
      setIsHydrating(false);
      window.setTimeout(() => setIsReady(true), 450);
    }

    void initializeForm();

    return () => {
      cancelled = true;
    };
  }, []);

  const goToStep = useCallback(
    (next: RegisterStepId) => {
      const currentIdx = getStepOrderIndex(step, flowType);
      const nextIdx = getStepOrderIndex(next, flowType);

      if (currentIdx !== -1 && nextIdx !== -1) {
        setStepDirection(nextIdx >= currentIdx ? "forward" : "back");
      } else {
        setStepDirection("forward");
      }

      setStep(next);
    },
    [flowType, step],
  );

  function runFullDocumentVerification(values: VerifyDocumentFormValues) {
    verifyDocument(
      {
        documentType: values.documentType,
        documentNumber: values.documentNumber,
      },
      {
        onSuccess: (response) => {
          if (response.exists && response.profile) {
            setFlowType("existing");
            setVerificationStatus("verified-existing");
            setProfile({
              ...response.profile,
              email: "",
              phone: "",
            });
            goToStep("contact-email");
            return;
          }

          setFlowType("new");
          setVerificationStatus("verified-new");
        },
      },
    );
  }

  function documentoApi(values: VerifyDocumentFormValues) {
    return {
      documento: values.documentNumber,
      tipo_documento: mapTipoDocumentoToApi(values.documentType),
    };
  }

  /** Envía el código al correo que registró la empresa. */
  function solicitarCodigo(
    values: VerifyDocumentFormValues,
    { irAlPaso }: { irAlPaso: boolean },
  ) {
    setCodigoError(null);
    enviarCodigo(documentoApi(values), {
      onSuccess: (enviado) => {
        setCodigoEnviado(enviado);
        setReenviarDesde(Date.now() + enviado.reenviar_en_segundos * 1000);
        if (irAlPaso) goToStep("verify-code");
        else toast.success(`Te enviamos un nuevo código a ${enviado.email_enmascarado}`);
      },
      onError: (error) => {
        // 429: ya hay un código reciente en el correo; se puede usar ese.
        if (error instanceof ApiError && error.status === 429) {
          setReenviarDesde(Date.now() + (error.retryAfterSeconds ?? 60) * 1000);
          if (irAlPaso) goToStep("verify-code");
          else toast.info(error.message);
          return;
        }
        toast.error(
          error instanceof ApiError
            ? error.message
            : "No pudimos enviar el código. Inténtalo de nuevo.",
        );
      },
    });
  }

  function precargarActivacion(response: VerificarPreRegistroResponse) {
    const { nombres, apellidos } = splitNombreCompleto(response.nombre);
    setActivationConfirm({
      nombres,
      apellidos,
      documentType: mapTipoDocumentoFromApi(
        response.tipo_documento || mapTipoDocumentoToApi(documentData.documentType),
      ),
      documentNumber: response.documento || documentData.documentNumber,
      phone: response.celular || "",
      accountType: response.tipo_cuenta === "corriente" ? "corriente" : "ahorros",
      bankId: response.banco_id || "",
      accountNumber: response.numero_cuenta || "",
    });
    setActivationBankName(response.banco_nombre || "");
  }

  function handleVerifyCode(codigo: string) {
    setCodigoError(null);
    verificarCodigo(
      { ...documentoApi(documentData), codigo },
      {
        onSuccess: (response) => {
          setActivationCode(codigo);
          precargarActivacion(response);
          goToStep("confirm-data");
        },
        onError: (error) => {
          setCodigoError(
            error instanceof ApiError
              ? error.message
              : "No pudimos verificar el código. Inténtalo de nuevo.",
          );
        },
      },
    );
  }

  function handleVerify(values: VerifyDocumentFormValues) {
    if (!values.acceptMandatorySensitiveTreatment) {
      return;
    }

    setDocumentData(values);

    if (env.isApiConfigured) {
      verifyPreRegistro(
        {
          documento: values.documentNumber,
          tipo_documento: mapTipoDocumentoToApi(values.documentType),
        },
        {
          onSuccess: (response) => {
            if (response.ya_activo) {
              setFlowType("new");
              setVerificationStatus("already-active");
              setProfile(null);
              return;
            }

            if (response.existe) {
              setFlowType("activation");
              setVerificationStatus("verified-existing");
              setProfile(null);
              solicitarCodigo(values, { irAlPaso: true });
              return;
            }

            setFlowType("new");
            setVerificationStatus("verified-new");
          },
        },
      );
      return;
    }

    runFullDocumentVerification(values);
  }

  function handleProceedNewUser() {
    goToStep("basic-info");
  }

  async function handleBasicInfoSubmit(values: BasicInfoFormValues) {
    const cities = await loadColombianMajorCities();
    const city = cities.find((item) => item.id === values.cityId);

    setBasicInfo(values);
    setProfile(toProfileFromBasicInfo(values, companies, city?.name ?? ""));
    goToStep("contact-email");
  }

  function handleContactEmailSubmit(values: ContactEmailFormValues) {
    setContactEmail(values);
    setProfile((current) =>
      current
        ? { ...current, email: normalizeEmail(values.email) }
        : current,
    );
    goToStep("contact-phone");
  }

  function handleContactPhoneSubmit(values: ContactPhoneFormValues) {
    setContactPhone(values);
    setProfile((current) =>
      current
        ? { ...current, phone: sanitizeColombianPhone(values.phone) }
        : current,
    );
    goToStep("identity-upload");
  }

  function handleIdentityUploadSubmit(values: IdentityUploadFormValues) {
    setIdentityUpload(values);
    goToStep("review");
  }

  function handleReviewSubmit(values: ReviewStepFormValues) {
    const company = companies.find((item) => item.id === values.companyId);

    setBasicInfo((current) => ({
      ...current,
      firstNames: values.firstNames,
      lastNames: values.lastNames,
      gender: values.gender,
      address: values.address,
      companyId: values.companyId,
    }));

    setContactEmail((current) => ({
      ...current,
      email: values.email,
    }));

    setContactPhone((current) => ({
      ...current,
      phone: values.phone,
    }));

    setProfile((current) =>
      current
        ? {
            ...current,
            firstNames: values.firstNames,
            lastNames: values.lastNames,
            gender: values.gender,
            address: values.address,
            companyId: values.companyId,
            companyName: company?.name ?? current.companyName,
            email: normalizeEmail(values.email),
            phone: sanitizeColombianPhone(values.phone),
          }
        : current,
    );

    goToStep("selfie-validation");
  }

  function handleSelfieValidationSubmit(file: File) {
    setSelfieFile(file);
    goToStep("labor-certification");
  }

  function handleLaborCertificationSubmit(file: File) {
    setLaborCertFile(file);
    goToStep("password");
  }

  function handleConfirmDataSubmit(values: ActivationConfirmFormValues) {
    setActivationConfirm(values);
    goToStep("password");
  }

  function handlePasswordSubmit(values: PasswordFormValues) {
    if (flowType === "activation") {
      const nombreCompleto = joinNombreCompleto(
        activationConfirm.nombres,
        activationConfirm.apellidos,
      );
      const documentoOriginal = documentData.documentNumber;
      const tipoOriginal = mapTipoDocumentoToApi(documentData.documentType);
      const documentoConfirmado = activationConfirm.documentNumber;
      const tipoConfirmado = mapTipoDocumentoToApi(
        activationConfirm.documentType,
      );

      activateEmpleado({
        documento: documentoOriginal,
        tipo_documento: tipoOriginal,
        password: values.password,
        codigo: activationCode,
        acepto_tratamiento_datos_y_terminos:
          documentData.acceptMandatorySensitiveTreatment === true,
        nombre: nombreCompleto,
        celular: activationConfirm.phone,
        banco_id: activationConfirm.bankId,
        tipo_cuenta: activationConfirm.accountType,
        numero_cuenta: activationConfirm.accountNumber,
        ...(documentoConfirmado !== documentoOriginal
          ? { documento_actualizado: documentoConfirmado }
          : {}),
        ...(tipoConfirmado !== tipoOriginal
          ? { tipo_documento_actualizado: tipoConfirmado }
          : {}),
      }, {
        onError: (error) => {
          // El código venció o ya no sirve: se pide otro sin perder lo confirmado.
          const codigo =
            error instanceof ApiError && error.body && typeof error.body === "object"
              ? String((error.body as Record<string, unknown>).codigo ?? "")
              : "";
          if (codigo.startsWith("codigo_")) {
            setActivationCode("");
            setCodigoError(error.message);
            goToStep("verify-code");
          }
        },
      });
      return;
    }

    if (!profile || !identityUpload.frontFile || !selfieFile || !laborCertFile) {
      return;
    }

    registerUser(
      {
        documentType: documentData.documentType,
        documentNumber: documentData.documentNumber,
        password: values.password,
        profile,
        identityFiles: {
          front: identityUpload.frontFile,
          back: identityUpload.backFile ?? undefined,
          selfie: selfieFile,
          laborCert: laborCertFile,
        },
      },
      {
        onSuccess: () => {
          void clearRegisterDraft();
        },
      },
    );
  }

  function getPreviousStep(): RegisterStepId | null {
    switch (step) {
      case "basic-info":
        return "document";
      case "contact-email":
        return flowType === "new" ? "basic-info" : "document";
      case "contact-phone":
        return "contact-email";
      case "identity-upload":
        return "contact-phone";
      case "review":
        return "identity-upload";
      case "selfie-validation":
        return "review";
      case "labor-certification":
        return "selfie-validation";
      case "password":
        return flowType === "activation"
          ? "confirm-data"
          : "labor-certification";
      case "verify-code":
      case "confirm-data":
        return "document";
      default:
        return null;
    }
  }

  const header =
    step === "password" && flowType === "activation"
      ? {
          title: "Activa tu cuenta",
          subtitle: "Crea tu contraseña para acceder a la plataforma",
        }
      : STEP_HEADERS[step];
  // En el paso del código, el propio formulario muestra el progreso del reenvío.
  const isSendingCodeFromDocument = isSendingCode && step === "document";
  const isLoading =
    isVerifying ||
    isVerifyingPreRegistro ||
    isSendingCodeFromDocument ||
    isRegistering ||
    isActivating;
  const previousStep = getPreviousStep();

  if (!isReady || isHydrating) {
    return (
      <div className="glass-card glow-border auth-card-flat w-full max-w-[420px] overflow-hidden rounded-xl lg:mx-auto">
        <div className="loading-bar">
          <div className="animate-shimmer h-full w-full" />
        </div>
        <RegisterSkeleton />
      </div>
    );
  }

  return (
    <div className="animate-scale-in w-full max-w-[480px] lg:mx-auto">
      <RegisterCard
        isLoading={isLoading}
        loadingMessage={
          isSendingCodeFromDocument
            ? "Enviando código a tu correo..."
            : isVerifying || isVerifyingPreRegistro
            ? "Consultando base de datos..."
            : isActivating
              ? "Activando cuenta..."
              : "Finalizando registro..."
        }
      >
        {step !== "document" && (
          <RegisterStepTransition
            stepKey={`indicator-${step}`}
            direction={stepDirection}
          >
            <RegisterStepIndicator flowType={flowType} currentStep={step} />
          </RegisterStepTransition>
        )}

        <RegisterStepTransition
          stepKey={`header-${step}`}
          direction={stepDirection}
          className="mb-8 space-y-2 text-left"
        >
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {header.title}
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground lg:max-w-none">
            {header.subtitle}
          </p>
        </RegisterStepTransition>

        <RegisterStepTransition
          stepKey={`content-${step}`}
          direction={stepDirection}
          className="register-step-content"
        >
        {step === "document" && (
          <RegisterDocumentStep
            defaultValues={documentData}
            verificationStatus={verificationStatus}
            flowType={flowType}
            isVerifying={isVerifying || isVerifyingPreRegistro || isSendingCodeFromDocument}
            onVerify={handleVerify}
            onProceedNewUser={() => {
              if (flowType === "activation") {
                // Sin código verificado no hay datos que confirmar.
                if (codigoEnviado) goToStep("verify-code");
                else solicitarCodigo(documentData, { irAlPaso: true });
                return;
              }
              handleProceedNewUser();
            }}
            onResetDocument={handleResetRegistration}
          />
        )}

        {step === "basic-info" && (
          <RegisterBasicInfoStep
            defaultValues={basicInfo}
            companies={companies}
            isLoadingCompanies={isLoadingCompanies}
            isSubmitting={false}
            onBack={() => goToStep("document")}
            onSubmit={handleBasicInfoSubmit}
          />
        )}

        {step === "contact-email" && (
          <RegisterContactEmailStep
            defaultValues={contactEmail}
            isSubmitting={false}
            onBack={() => previousStep && goToStep(previousStep)}
            onSubmit={handleContactEmailSubmit}
          />
        )}

        {step === "contact-phone" && (
          <RegisterContactPhoneStep
            defaultValues={contactPhone}
            isSubmitting={false}
            onBack={() => goToStep("contact-email")}
            onSubmit={handleContactPhoneSubmit}
          />
        )}

        {step === "identity-upload" && documentData.documentType && (
          <RegisterIdentityUploadStep
            documentType={documentData.documentType}
            documentNumber={documentData.documentNumber}
            defaultValues={identityUpload}
            isSubmitting={false}
            onBack={() => goToStep("contact-phone")}
            onSubmit={handleIdentityUploadSubmit}
          />
        )}

        {step === "verify-code" && flowType === "activation" && (
          <RegisterVerifyCodeStep
            emailEnmascarado={codigoEnviado?.email_enmascarado ?? ""}
            reenviarDesde={reenviarDesde}
            isSubmitting={isVerifyingCode}
            isResending={isSendingCode}
            errorMessage={codigoError}
            onSubmit={handleVerifyCode}
            onResend={() => solicitarCodigo(documentData, { irAlPaso: false })}
            onBack={() => goToStep("document")}
            documentoSoporte={documentoSoporte}
          />
        )}

        {step === "confirm-data" && flowType === "activation" && (
          <RegisterConfirmDataStep
            defaultValues={activationConfirm}
            initialBankName={activationBankName}
            isSubmitting={false}
            onBack={() => goToStep("document")}
            onSubmit={handleConfirmDataSubmit}
          />
        )}

        {step === "review" && profile && documentData.documentType && (
          <RegisterReviewStep
            documentType={documentData.documentType}
            documentNumber={documentData.documentNumber}
            profile={profile}
            companies={companies}
            isLoadingCompanies={isLoadingCompanies}
            isSubmitting={false}
            onBack={() => goToStep("identity-upload")}
            onSubmit={handleReviewSubmit}
          />
        )}

        {step === "selfie-validation" && identityUpload.frontFile && (
          <RegisterSelfieValidationStep
            defaultSelfieFile={selfieFile}
            isSubmitting={false}
            onBack={() => goToStep("review")}
            onSubmit={handleSelfieValidationSubmit}
          />
        )}

        {step === "labor-certification" && profile && (
          <RegisterLaborCertificationStep
            profile={profile}
            defaultLaborCertFile={laborCertFile}
            isSubmitting={false}
            onBack={() => goToStep("selfie-validation")}
            onSubmit={handleLaborCertificationSubmit}
          />
        )}

        {step === "password" && (flowType === "activation" || profile) && (
          <RegisterPasswordStep
            isExistingUser={flowType === "existing" || flowType === "activation"}
            isSubmitting={isRegistering || isActivating}
            onBack={() => {
              if (flowType === "activation") {
                goToStep("confirm-data");
                return;
              }
              goToStep("labor-certification");
            }}
            onSubmit={handlePasswordSubmit}
          />
        )}
        </RegisterStepTransition>

        {step === "document" && (
          <RegisterStepTransition
            stepKey="document-footer"
            direction={stepDirection}
            className="mt-8 flex flex-col items-center gap-3 text-center"
          >
            <p className="text-sm text-muted-foreground">¿Ya tienes cuenta?</p>
            <Button
              variant="outline"
              asChild
              disabled={isLoading}
              className="auth-outline-btn h-9 rounded-xl px-6 font-medium transition-all duration-300"
            >
              <Link to={ROUTES.login}>Ingresar</Link>
            </Button>
          </RegisterStepTransition>
        )}

        {/* El paso del código tiene su propio enlace ("¿Sigue sin llegar?"). */}
        {step !== "verify-code" && (
          <SupportLink
            className="mt-6"
            contexto={flowType === "activation" ? "activacion" : "registro"}
            pregunta={
              flowType === "activation"
                ? "¿Problemas para activar tu cuenta?"
                : "¿Problemas para registrarte?"
            }
            prefill={{ documento: documentoSoporte }}
          />
        )}
      </RegisterCard>
    </div>
  );
}

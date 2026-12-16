import { AlertTriangle, CheckCircle2, Volume2 } from "lucide-react";

const FLOW_STEPS = [
  {
    step: "1",
    text: "Teclea el monto",
  },
  {
    step: "2",
    text: "Cliente escanea CoDi con su banco",
  },
  {
    step: "3",
    text: "Bocina confirma el pago al instante (0% comisión)",
  },
] as const;

export function QuickFlowStrip() {
  return (
    <div
      aria-label="Flujo rápido de cobro"
      className="no-print grid grid-cols-1 gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:grid-cols-3 sm:gap-3"
    >
      {FLOW_STEPS.map((item) => (
        <div
          key={item.step}
          className="flex items-center gap-2.5 rounded-xl bg-[#F5F7FA] px-3 py-2"
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white tabular-nums ${
              item.step === "3" ? "bg-[#00A86B]" : "bg-[#0A2540]"
            }`}
          >
            {item.step}
          </span>
          <span className="text-xs font-bold leading-snug text-[#0A2540]">
            {item.text}
          </span>
        </div>
      ))}
    </div>
  );
}

export function MerchantOverviewSection() {
  return (
    <section
      id="como-funciona"
      aria-labelledby="por-que-cajaya-heading"
      className="no-print scroll-mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <div className="border-b border-[#E2E8F0] pb-3.5">
        <p className="text-[11px] font-bold tracking-wider text-[#00A86B] uppercase">
          ¿Cómo funciona?
        </p>
        <h2
          id="por-que-cajaya-heading"
          className="mt-0.5 text-lg font-extrabold tracking-tight text-[#0A2540]"
        >
          ¿Por qué usar CajaYa en tu negocio?
        </h2>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#0A2540]">
            El problema actual
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Las terminales tradicionales cobran ~3.6% por venta y pedir
            comprobantes por WhatsApp expone al comercio a capturas falsas o
            demoras en la fila.
          </p>
        </article>

        <article className="rounded-xl border border-[#E2E8F0] bg-[#F5F7FA] p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A2540] text-white">
            <Volume2 className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#0A2540]">
            La solución (Modelo Soundbox + CoDi)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Convierte cualquier celular, tablet o computadora en una terminal de
            mostrador con alerta de voz en tiempo real y liquidación directa vía
            CoDi.
          </p>
        </article>

        <article className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A86B] text-white">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#0A2540]">
            Beneficios para comercios en México
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            0% comisiones, sin rentas mensuales ni hardware extra, compatible con
            BBVA, Banorte, Santander, Nu y Mercado Pago, con estado de cuenta
            descargable.
          </p>
        </article>
      </div>
    </section>
  );
}

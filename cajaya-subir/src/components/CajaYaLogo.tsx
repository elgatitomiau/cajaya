export function CajaYaLogo() {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0A2540] text-white"
        aria-hidden="true"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Terminal / Mostrador minimalista */}
          <rect
            x="3.5"
            y="4"
            width="17"
            height="16"
            rx="3.5"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M3.5 9.5H20.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Emblema de confirmación instantánea */}
          <path
            d="M8.5 14.75L11 17.25L15.75 12.25"
            stroke="#00A86B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div>
        <span className="block text-xl font-extrabold tracking-tight text-[#0A2540] leading-none">
          CajaYa
        </span>
        <p className="mt-1 text-xs font-medium text-slate-600">
          Cobros instantáneos con CoDi · 0% comisión
        </p>
      </div>
    </div>
  );
}

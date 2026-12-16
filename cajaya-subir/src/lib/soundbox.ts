import { formatSpokenAmount } from "./format";

let sharedAudioCtx: AudioContext | null = null;
// Referencias a nivel de módulo para evitar que el Garbage Collector de Chrome corte la voz
let activeUtterance: SpeechSynthesisUtterance | null = null;
let silentUnlockUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeakTimer: number | null = null;
let voicesHookAttached = false;

const DEFAULT_CONCEPT = "cobro en mostrador";

function ensureVoicesLoaded(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return [];
  }
  const synth = window.speechSynthesis;
  if (!voicesHookAttached) {
    voicesHookAttached = true;
    try {
      synth.addEventListener("voiceschanged", () => {
        synth.getVoices();
      });
    } catch {
      // Algunos navegadores antiguos usan onvoiceschanged
      synth.onvoiceschanged = () => {
        synth.getVoices();
      };
    }
  }
  return synth.getVoices();
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Desbloquea de forma permanente tanto Web Audio API como window.speechSynthesis
 * durante un gesto explícito del usuario (ej. clic en "Cobrar con CoDi" o "Probar audio").
 */
export function primeSoundbox(): void {
  if (typeof window === "undefined") return;

  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      // Pulso silencioso de 1 muestra para desbloquear audio en iOS/Android Safari y Chrome
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    }
  } catch {
    // Ignorar en entornos sin soporte de Web Audio
  }

  try {
    if ("speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      ensureVoicesLoaded();
      synth.cancel();
      synth.resume();

      const silent = new SpeechSynthesisUtterance("");
      silent.lang = "es-MX";
      silent.volume = 0;
      silent.rate = 1;
      silentUnlockUtterance = silent;
      silent.onend = () => {
        if (silentUnlockUtterance === silent) {
          silentUnlockUtterance = null;
        }
      };
      silent.onerror = () => {
        if (silentUnlockUtterance === silent) {
          silentUnlockUtterance = null;
        }
      };
      synth.speak(silent);
    }
  } catch {
    // Ignorar en entornos sin soporte de síntesis de voz
  }
}

/**
 * Reproduce un timbre de caja registradora / Soundbox POS nítido vía Web Audio API
 * diseñado para destacar sobre el ruido ambiental de la calle.
 */
export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    // Acorde ascendente brillante tipo caja registradora: C6 -> E6 -> G6
    const notes = [
      { freq: 1046.5, delay: 0, duration: 0.22, gain: 0.24 },
      { freq: 1318.51, delay: 0.09, duration: 0.24, gain: 0.24 },
      { freq: 1567.98, delay: 0.18, duration: 0.36, gain: 0.28 },
    ];

    notes.forEach(({ freq, delay, duration, gain: peak }) => {
      const startAt = now + delay;
      const oscMain = ctx.createOscillator();
      const oscOvertone = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const overtoneGain = ctx.createGain();

      oscMain.type = "triangle";
      oscMain.frequency.setValueAtTime(freq, startAt);

      oscOvertone.type = "sine";
      oscOvertone.frequency.setValueAtTime(freq * 2, startAt);

      gainNode.gain.setValueAtTime(0.001, startAt);
      gainNode.gain.exponentialRampToValueAtTime(peak, startAt + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

      overtoneGain.gain.setValueAtTime(0.001, startAt);
      overtoneGain.gain.exponentialRampToValueAtTime(peak * 0.28, startAt + 0.01);
      overtoneGain.gain.exponentialRampToValueAtTime(
        0.001,
        startAt + duration * 0.65
      );

      oscMain.connect(gainNode);
      oscOvertone.connect(overtoneGain);
      overtoneGain.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscMain.start(startAt);
      oscOvertone.start(startAt);
      oscMain.stop(startAt + duration + 0.02);
      oscOvertone.stop(startAt + duration + 0.02);
    });
  } catch {
    // Ignorar fallos de Web Audio
  }
}

function selectSpanishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const exactMx = voices.find((v) => v.lang.toLowerCase() === "es-mx");
  if (exactMx) return exactMx;

  const exactEs = voices.find((v) => v.lang.toLowerCase() === "es-es");
  if (exactEs) return exactEs;

  const latamEs = voices.find((v) =>
    ["es-us", "es-419", "es-co", "es-ar"].includes(v.lang.toLowerCase())
  );
  if (latamEs) return latamEs;

  const anyEs = voices.find((v) => v.lang.toLowerCase().startsWith("es"));
  return anyEs ?? null;
}

export function buildPaymentAnnouncementText(
  amount: number,
  concept?: string | null
): string {
  const spokenAmount = formatSpokenAmount(amount);
  const cleanConcept = concept?.trim() ?? "";
  if (cleanConcept && cleanConcept.toLowerCase() !== DEFAULT_CONCEPT) {
    return `Pago recibido por ${spokenAmount} pesos. Concepto: ${cleanConcept}.`;
  }
  return `Pago recibido por ${spokenAmount} pesos.`;
}

/**
 * Anuncia en voz alta con es-MX (o es-ES / predeterminada):
 * "Pago recibido por [monto] pesos" o incluye el concepto si fue personalizado.
 */
export function speakPaymentReceived(
  amount: number,
  options?: { muted?: boolean; withChime?: boolean; concept?: string | null }
): boolean {
  if (typeof window === "undefined") return false;
  if (options?.muted) return false;

  if (options?.withChime !== false) {
    playSuccessChime();
  }

  if (!("speechSynthesis" in window)) {
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    if (pendingSpeakTimer !== null) {
      window.clearTimeout(pendingSpeakTimer);
      pendingSpeakTimer = null;
    }

    const message = buildPaymentAnnouncementText(amount, options?.concept);
    const delayMs = options?.withChime === false ? 60 : 460;

    const triggerSpeak = () => {
      try {
        synth.cancel();
        synth.resume();

        const utterance = new SpeechSynthesisUtterance(message);
        utterance.lang = "es-MX";
        utterance.volume = 1;
        utterance.rate = 1;
        utterance.pitch = 1;

        const voices = ensureVoicesLoaded();
        const chosenVoice = selectSpanishVoice(voices);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }

        // Mantener referencia a nivel de módulo para evitar recolección prematura en Chrome
        activeUtterance = utterance;
        utterance.onend = () => {
          if (activeUtterance === utterance) {
            activeUtterance = null;
          }
        };
        utterance.onerror = () => {
          if (activeUtterance === utterance) {
            activeUtterance = null;
          }
        };

        synth.speak(utterance);
      } catch {
        // Ignorar error de síntesis
      }
    };

    pendingSpeakTimer = window.setTimeout(() => {
      pendingSpeakTimer = null;
      triggerSpeak();
    }, delayMs);

    return true;
  } catch {
    return false;
  }
}

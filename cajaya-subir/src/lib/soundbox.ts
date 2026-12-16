import { formatSpokenAmount } from "./format";

let sharedAudioCtx: AudioContext | null = null;

const DEFAULT_CONCEPT = "cobro en mostrador";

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
 * Desbloquea la reproducción de audio/voz en navegadores móviles
 * durante el gesto de usuario al presionar Cobrar.
 */
export function primeSoundbox(): void {
  if (typeof window === "undefined") return;
  try {
    getAudioContext();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  } catch {
    // Ignorar en entornos sin soporte de audio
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
    const now = ctx.currentTime;
    // Acorde ascendente brillante tipo caja registradora: C6 -> E6 -> G6
    const notes = [
      { freq: 1046.5, delay: 0, duration: 0.22, gain: 0.22 },
      { freq: 1318.51, delay: 0.09, duration: 0.24, gain: 0.22 },
      { freq: 1567.98, delay: 0.18, duration: 0.36, gain: 0.25 },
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

function selectMexicanVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const exactMx = voices.find((v) => v.lang.toLowerCase() === "es-mx");
  if (exactMx) return exactMx;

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
  if (
    cleanConcept &&
    cleanConcept.toLowerCase() !== DEFAULT_CONCEPT
  ) {
    return `Pago recibido por ${spokenAmount} pesos. Concepto: ${cleanConcept}.`;
  }
  return `Pago recibido por ${spokenAmount} pesos.`;
}

/**
 * Anuncia en voz alta con es-MX:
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
    synth.cancel();

    const message = buildPaymentAnnouncementText(amount, options?.concept);
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "es-MX";
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    utterance.volume = 1;

    const voices = synth.getVoices();
    const chosenVoice = selectMexicanVoice(voices);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    // Pausa breve tras el timbre de caja para que la locución salga nítida
    window.setTimeout(() => {
      try {
        synth.speak(utterance);
      } catch {
        // Ignorar error de síntesis
      }
    }, options?.withChime === false ? 60 : 480);

    return true;
  } catch {
    return false;
  }
}

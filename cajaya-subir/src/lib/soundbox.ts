import { formatSpokenAmount } from "./format";

let sharedAudioCtx: AudioContext | null = null;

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
 * Reproduce un breve timbre de confirmación tipo terminal bancaria.
 */
export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch {
    // Ignorar fallos de Web Audio
  }
}

function selectMexicanVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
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

/**
 * Anuncia en voz alta con es-MX: "Pago recibido por [monto] pesos"
 */
export function speakPaymentReceived(
  amount: number,
  options?: { muted?: boolean; withChime?: boolean }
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

    const spokenAmount = formatSpokenAmount(amount);
    const utterance = new SpeechSynthesisUtterance(
      `Pago recibido por ${spokenAmount} pesos`
    );
    utterance.lang = "es-MX";
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    utterance.volume = 1;

    const voices = synth.getVoices();
    const chosenVoice = selectMexicanVoice(voices);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    // Pequeña pausa tras el timbre para que la voz no se encime
    window.setTimeout(() => {
      try {
        synth.speak(utterance);
      } catch {
        // Ignorar error de síntesis
      }
    }, 220);

    return true;
  } catch {
    return false;
  }
}

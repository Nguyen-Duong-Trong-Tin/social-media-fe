/** The parts of the Web Speech API used here; TypeScript does not know them yet. */
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionClass = new () => Recognition;

const { SpeechRecognition, webkitSpeechRecognition } = window as unknown as {
  SpeechRecognition?: RecognitionClass;
  webkitSpeechRecognition?: RecognitionClass;
};
const RecognitionImpl = SpeechRecognition ?? webkitSpeechRecognition;

export const canRecognizeSpeech = Boolean(RecognitionImpl);

const RESTART_MS = 300;
const MAX_RESTART_MS = 10000;

export interface SpeechSegment {
  id: string;
  text: string;
  isFinal: boolean;
  lang: string;
  /** Epoch milliseconds when the user began to say it. */
  spokenAt: number;
}

interface ListenerOptions {
  lang: string;
  onSegment: (segment: SpeechSegment) => void;
  /** The browser refuses to listen, so trying again makes no sense. */
  onRefused: () => void;
}

/**
 * Listens to the microphone until it is stopped. The browser ends the recognition
 * by itself after a silence or a network error; this one then starts it again.
 */
export class SpeechListener {
  private readonly options: ListenerOptions;
  private recognition: Recognition | null = null;
  private isStopped = false;
  private failures = 0;
  private timeout: number | undefined;
  /** Said but not final yet, by position in the results. */
  private pending = new Map<number, SpeechSegment>();

  constructor(options: ListenerOptions) {
    this.options = options;
    this.listen();
  }

  /** The last words still arrive after this. */
  stop() {
    this.isStopped = true;
    window.clearTimeout(this.timeout);
    this.recognition?.stop();
  }

  /** Ends at once: the last words are passed on as they were understood so far. */
  dispose() {
    this.isStopped = true;
    window.clearTimeout(this.timeout);
    this.finishPending();
    if (this.recognition) {
      this.recognition.onresult = null;
      this.recognition.onend = null;
      this.recognition.abort();
      this.recognition = null;
    }
  }

  private listen() {
    if (!RecognitionImpl) return;

    const { lang, onSegment, onRefused } = this.options;
    const recognition = new RecognitionImpl();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = ({ resultIndex, results }) => {
      this.failures = 0;
      for (let index = resultIndex; index < results.length; index++) {
        const { isFinal, 0: best } = results[index];
        const text = best.transcript.trim();
        const old = this.pending.get(index);
        if (!text && !old) continue;

        const segment = {
          id: old?.id ?? crypto.randomUUID(),
          spokenAt: old?.spokenAt ?? Date.now(),
          text: text || (old?.text ?? ""),
          isFinal,
          lang,
        };
        if (isFinal) this.pending.delete(index);
        else this.pending.set(index, segment);
        onSegment(segment);
      }
    };
    recognition.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") {
        this.isStopped = true;
        onRefused();
      } else if (error !== "no-speech" && error !== "aborted") {
        this.failures++;
      }
    };
    recognition.onend = () => {
      this.finishPending();
      this.recognition = null;
      if (this.isStopped) return;
      this.timeout = window.setTimeout(
        () => this.listen(),
        Math.min(RESTART_MS * 2 ** this.failures, MAX_RESTART_MS),
      );
    };

    this.recognition = recognition;
    try {
      recognition.start();
    } catch {
      this.failures++;
      recognition.onend();
    }
  }

  private finishPending() {
    const segments = [...this.pending.values()];
    this.pending.clear();
    segments.forEach((segment) =>
      this.options.onSegment({ ...segment, isFinal: true }),
    );
  }
}

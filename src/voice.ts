/** The parts of the browser's SpeechRecognition that AirBI uses. TypeScript has no types for it. */
interface Recognition {
  lang: string;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type RecognitionClass = new () => Recognition;

declare global {
  var SpeechRecognition: RecognitionClass | undefined;
  var webkitSpeechRecognition: RecognitionClass | undefined;
}

/** Undefined in a browser without speech recognition. */
export const browserRecognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;

/** A session that ends right after its start must not cause a fast loop. */
const minimumMsBetweenStarts = 1000;

function voiceProblem(error: SpeechRecognitionErrorCode): string {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "The microphone is blocked. Allow it beside the page address or in the Windows privacy settings, then start voice again.";
    case "audio-capture":
      return "No microphone was found. Connect one, then start voice again.";
    case "network":
      return "The speech service can't be reached. Check the internet connection, then start voice again.";
    case "aborted":
      return "The browser stopped listening. Speech recognition may be on in another tab. Turn it off there, then start voice again.";
    case "language-not-supported":
      return "This browser can't recognise Australian English. Use Chrome on a computer.";
    default:
      return "Speech recognition stopped. Start voice again.";
  }
}

/**
 * Listens until the returned function is called. `onSentence` gets each finished sentence once.
 * `onFailure` runs if listening stops by itself.
 */
export function startVoice(
  RecognitionClass: RecognitionClass,
  onListening: () => void,
  onSentence: (sentence: string) => void,
  onFailure: (message: string) => void,
): () => void {
  const recognition = new RecognitionClass();
  recognition.lang = "en-AU";
  recognition.continuous = true;

  let startedAt = 0;
  let restart: ReturnType<typeof setTimeout>;
  /** Positions of the results of this session that were already passed on. */
  let used = new Set<number>();

  const start = () => {
    startedAt = Date.now();
    used = new Set();
    recognition.start();
  };
  const stop = () => {
    clearTimeout(restart);
    recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
    recognition.abort();
  };

  // Once is enough. A restart after silence is no news.
  recognition.onstart = () => {
    recognition.onstart = null;
    onListening();
  };
  recognition.onresult = ({ resultIndex, results }) => {
    for (let index = resultIndex; index < results.length; index++) {
      if (!results[index].isFinal || used.has(index)) continue;
      used.add(index);
      onSentence(results[index][0].transcript);
    }
  };
  recognition.onerror = ({ error }) => {
    // Silence is normal. The session ends and onend starts the next one.
    if (error === "no-speech") return;
    stop();
    onFailure(voiceProblem(error));
  };
  // Chrome also ends a session by itself, for example after a while without speech.
  recognition.onend = () => {
    restart = setTimeout(start, Math.max(0, startedAt + minimumMsBetweenStarts - Date.now()));
  };

  start();
  return stop;
}

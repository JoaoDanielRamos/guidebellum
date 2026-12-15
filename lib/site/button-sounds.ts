import { useSyncExternalStore } from "react";
import { sounds, type Sound } from "@/lib/site/sounds";

const KEY = "guidebellum.sound";

/** What makes a sound under a pointer: the controls a visitor can press. */
const CONTROLS = "a[href], button, summary, label";

/**
 * How much of the game's own level each sound keeps here. The hover is as the
 * game has it, far under the click. The click is turned down a little, which
 * was chosen by ear.
 */
const LEVEL: Record<Sound["id"], number> = { hover: 1, click: 0.6 };

/**
 * One press can reach this file twice, a label and the field inside it both
 * being clicked. Two plays of a sound closer than this, in milliseconds, are
 * one press.
 */
const ECHO = 30;

const listeners = new Set<() => void>();
/** The visitor's choice, once read. Storage can be switched off, so it is kept here too. */
let muted: boolean | undefined;

/**
 * The sounds are off until a visitor turns them on: a site is not expected to
 * make sound, so it makes none unasked.
 */
function isMuted(): boolean {
  if (muted === undefined) {
    try {
      muted = window.localStorage.getItem(KEY) !== "on";
    } catch {
      muted = true;
    }
  }

  return muted;
}

function subscribe(listener: () => void): () => void {
  // Another tab of the site can change the choice.
  const reread = (event: StorageEvent) => {
    // No key means the whole storage was cleared.
    if (event.key !== null && event.key !== KEY) return;
    muted = undefined;
    listener();
  };

  listeners.add(listener);
  window.addEventListener("storage", reread);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", reread);
  };
}

/** Whether the sounds are off. They are until the visitor turns them on, as on the prerendered page. */
export function useMuted(): boolean {
  return useSyncExternalStore(subscribe, isMuted, () => true);
}

/** Call it from a click, so that turning the sounds on can also start them. */
export function setMuted(next: boolean) {
  muted = next;

  try {
    if (next) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, "on");
  } catch {
    // The choice then lasts until the page is left.
  }

  // Turning them on answers with the click it has just let through.
  if (!next) void unlock().then(() => play("click"));
  for (const listener of listeners) listener();
}

let context: AudioContext | undefined;
let files: Promise<[Sound["id"], ArrayBuffer][]> | undefined;
let ready: Promise<void> | undefined;
const clips = new Map<Sound["id"], AudioBuffer>();
/** When each copy of a sound that is still playing ends, by the page's clock. */
const playing = new Map<Sound["id"], number[]>();
const lastStarted = new Map<Sound["id"], number>();

function fetchFiles() {
  files ??= Promise.all(
    sounds.map(async ({ id, file }) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      return [id, await response.arrayBuffer()] as [Sound["id"], ArrayBuffer];
    }),
  );

  return files;
}

/**
 * A browser lets a page make sound only once the visitor has clicked or
 * pressed something, so this is called from a click. It settles when the
 * sounds can play. A visitor who has them off downloads nothing.
 */
async function unlock(): Promise<void> {
  if (isMuted()) return;

  ready ??= (async () => {
    // Made before the first wait, so still inside the click.
    const made = new AudioContext();
    context = made;
    for (const [id, bytes] of await fetchFiles()) {
      clips.set(id, await made.decodeAudioData(bytes));
    }
  })().catch(() => {
    // No sound is no reason to break the page. The next click tries again.
    ready = undefined;
    files = undefined;
  });

  // A browser can also put a page's sound to sleep, as when its tab is hidden.
  const awake =
    context?.state === "suspended" ? context.resume().catch(() => {}) : null;

  await Promise.all([ready, awake]);
}

function between([low, high]: [number, number]): number {
  return low + Math.random() * (high - low);
}

function play(id: Sound["id"]) {
  const sound = sounds.find((sound) => sound.id === id);
  const clip = clips.get(id);
  if (!sound || !clip || context?.state !== "running" || isMuted()) return;

  const now = performance.now();
  const copies = (playing.get(id) ?? []).filter((end) => end > now);
  const isEcho = now - (lastStarted.get(id) ?? -ECHO) < ECHO;
  if (isEcho || copies.length >= sound.limit) return;

  // A copy counts for as long as it would in the game, where the clip runs on
  // into silence, so a quick sweep goes quiet for as long as it does there.
  const rate = between(sound.pitch);
  playing.set(id, [...copies, now + (sound.duration / rate) * 1000]);
  lastStarted.set(id, now);

  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = clip;
  source.playbackRate.value = rate;
  gain.gain.value = between(sound.volume) * LEVEL[id];
  source.connect(gain).connect(context.destination);
  source.start();
}

/** The control a pointer is on, unless it is one that cannot be used now. */
function controlAt(target: EventTarget | null): Element | null {
  const control = target instanceof Element ? target.closest(CONTROLS) : null;
  if (!control) return null;

  const field = control instanceof HTMLLabelElement ? control.control : control;
  const isOff =
    field?.matches(":disabled") || control.ariaDisabled === "true";

  return isOff ? null : control;
}

/**
 * Plays the game's button sounds across the whole page: one as a mouse moves
 * onto a control, one as a control is clicked. Returns what stops it.
 */
export function listenForControls(): () => void {
  const stop = new AbortController();
  const { signal } = stop;

  // A moving mouse is a visitor who may soon press something. Fetching now
  // has the sounds ready by then, and a page nobody touches fetches nothing.
  const warm = () => {
    if (!isMuted()) void fetchFiles().catch(() => (files = undefined));
  };

  const over = (event: PointerEvent) => {
    // A finger does not hover.
    if (event.pointerType === "touch") return;

    const control = controlAt(event.target);
    // Moving about inside one control is not arriving on it.
    if (!control || control === controlAt(event.relatedTarget)) return;

    play("hover");
  };

  const click = (event: MouseEvent) => {
    const unlocked = unlock();
    // A click made from the keyboard or by a screen reader has no press count.
    // Those stay silent, so the sounds never talk over a screen reader.
    if (event.detail === 0 || !controlAt(event.target)) return;

    void unlocked.then(() => play("click"));
  };

  document.addEventListener("pointermove", warm, { signal, once: true });
  document.addEventListener("pointerover", over, { signal });
  document.addEventListener("click", click, { signal });

  return () => stop.abort();
}

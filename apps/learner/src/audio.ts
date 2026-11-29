import { create } from "zustand";
import type { Pronunciation } from "@srpski/types";

interface AudioProvider {
  url(clip: Pronunciation): string;
}

const bundledAudio: AudioProvider = {
  url: ({ file }) => `${import.meta.env.BASE_URL}media/audio/${file}`,
};

type Speed = 0.75 | 1;
type Playback = { owner: string; status: "loading" | "playing" | "error" };

export const useAudio = create<{ speed: Speed; playback?: Playback }>(() => ({
  speed: 1,
}));

let active: { player: HTMLAudioElement; cache: AbortController } | undefined;

function release(cancelCache: boolean) {
  const previous = active;
  active = undefined;
  if (!previous) return;
  if (cancelCache) previous.cache.abort();
  const { player } = previous;
  player.onplaying = null;
  player.onended = null;
  player.onerror = null;
  player.pause();
  player.removeAttribute("src");
  player.load();
}

export function stopAudio(owner: string) {
  if (useAudio.getState().playback?.owner !== owner) return;
  release(true);
  useAudio.setState({ playback: undefined });
}

export function setAudioSpeed(speed: Speed) {
  useAudio.setState({ speed });
  if (active) active.player.playbackRate = speed;
}

export function playAudio(
  owner: string,
  clip: Pronunciation,
  onPlaying?: () => void,
) {
  release(true);
  const url = bundledAudio.url(clip);
  const player = new Audio();
  const cache = new AbortController();
  active = { player, cache };
  useAudio.setState({ playback: { owner, status: "loading" } });
  const fail = () => {
    if (active?.player !== player) return;
    release(true);
    useAudio.setState({ playback: { owner, status: "error" } });
  };
  player.onplaying = () => {
    useAudio.setState({ playback: { owner, status: "playing" } });
    onPlaying?.();
  };
  player.onended = () => {
    release(false);
    useAudio.setState({ playback: undefined });
  };
  player.onerror = fail;
  player.preload = "none";
  player.src = url;
  player.playbackRate = useAudio.getState().speed;
  void player.play().catch(fail);
  if (navigator.serviceWorker?.controller) {
    // Media elements can request partial content. Cache a full response for offline ranges.
    void fetch(url, { signal: cache.signal })
      .then((response) => response.arrayBuffer())
      .catch(() => {});
  }
}

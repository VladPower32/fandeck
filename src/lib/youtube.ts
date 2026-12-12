// The small part of the YouTube IFrame Player API that the app uses.
// https://developers.google.com/youtube/iframe_api_reference

export type YouTubePlayer = {
  getPlayerState?: () => number; // missing until the player is ready
  destroy: () => void;
};

type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      host: string;
      width: string;
      height: string;
      videoId: string;
      playerVars: Record<string, number>;
      events: { onError: () => void };
    },
  ) => YouTubePlayer;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const PLAYING = 1;

let api: Promise<YouTubeApi> | undefined;

export function loadYouTube() {
  api ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = undefined; // allow another try
      reject(new Error("YouTube API failed to load"));
    };
    document.head.append(script);
  });
  return api;
}

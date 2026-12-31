/** The few parts of the YouTube player this page uses. */
export interface Player {
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
}

interface PlayerApi {
  Player: new (element: HTMLElement, options: object) => Player;
}

declare global {
  interface Window {
    YT?: PlayerApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<PlayerApi> | undefined;

/** Nothing is asked of YouTube until a visitor wants to hear the song. */
function loadApi(): Promise<PlayerApi> {
  api ??= new Promise<PlayerApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      api = undefined;
      reject(new Error('YouTube is not reachable'));
    };
    document.head.append(script);
  });
  return api;
}

interface Callbacks {
  onReady: () => void;
  onPlaying: (playing: boolean) => void;
  onError: () => void;
}

/** Puts a player in `box` and starts it. */
export async function playVideo(box: HTMLElement, videoId: string, { onReady, onPlaying, onError }: Callbacks): Promise<Player> {
  const { Player } = await loadApi();
  const place = document.createElement('div');
  box.replaceChildren(place);
  const PLAYING = 1;
  const BUFFERING = 3;
  return new Player(place, {
    host: 'https://www.youtube-nocookie.com',
    videoId,
    width: '100%',
    height: '100%',
    playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
    events: {
      onReady: ({ target }: { target: Player }) => {
        target.playVideo();
        onReady();
      },
      onStateChange: ({ data }: { data: number }) => data !== BUFFERING && onPlaying(data === PLAYING),
      onError,
    },
  });
}

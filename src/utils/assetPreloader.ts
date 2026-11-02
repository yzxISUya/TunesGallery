import { loadArtistReliefMaps } from './proceduralRelief';
import { artists } from '../data/tracks';

export interface PreloadProgressCallback {
  (progress: number): void;
}

/**
 * Preload an image URL into browser memory.
 */
function preloadImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve(); // Graceful fallback
    img.src = url;
  });
}

/**
 * Preload audio metadata to warm the audio cache.
 */
function preloadAudioMetadata(url: string): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;

    const onDone = () => {
      if (settled) return;
      settled = true;
      audio.removeEventListener('loadedmetadata', onDone);
      audio.removeEventListener('canplay', onDone);
      audio.removeEventListener('error', onDone);
      resolve();
    };

    audio.addEventListener('loadedmetadata', onDone, { once: true });
    audio.addEventListener('canplay', onDone, { once: true });
    audio.addEventListener('error', onDone, { once: true });
    audio.src = url;

    // Fail-safe timeout (max 1s for audio metadata)
    setTimeout(onDone, 1000);
  });
}

/**
 * Wait for web typography to be ready (avoids layout shift / FOUT).
 */
function preloadFonts(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    return document.fonts.ready.then(() => {}).catch(() => {});
  }
  return Promise.resolve();
}

/**
 * Master preloader orchestrator.
 * Coordinates fonts, Three.js 16-bit relief maps, editorial portrait images, and initial audio.
 * Smoothly reports progress from 0 to 100 with weighted completion.
 */
export function preloadCoreAssets(onProgress?: PreloadProgressCallback): Promise<void> {
  return new Promise((resolve) => {
    const firstArtist = artists[0];

    const tasks: Array<{ weight: number; run: () => Promise<void> }> = [
      {
        weight: 15,
        run: preloadFonts,
      },
      {
        weight: 35,
        run: () => loadArtistReliefMaps(firstArtist.reliefDir).then(() => {}).catch(() => {}),
      },
      {
        weight: 15,
        run: () =>
          Promise.all([
            preloadImage('/textures/White_Marble.png'),
            preloadImage('/textures/plaster-grain.jpg'),
          ]).then(() => {}),
      },
      {
        weight: 20,
        run: () => preloadImage(firstArtist.portraitUrl),
      },
      {
        weight: 15,
        run: () => preloadAudioMetadata(firstArtist.tracks[0].audioSrc),
      },
    ];

    const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0);
    let loadedWeight = 0;

    let isDone = false;
    const finish = () => {
      if (isDone) return;
      isDone = true;
      onProgress?.(100);
      resolve();
    };

    // Global fail-safe timeout: never hang splash screen longer than 3.8s even on extreme throttling
    const timeoutTimer = setTimeout(finish, 3800);

    let completedTasks = 0;
    tasks.forEach(({ weight, run }) => {
      run()
        .catch(() => {})
        .finally(() => {
          completedTasks++;
          loadedWeight += weight;
          const currentPct = Math.min(100, (loadedWeight / totalWeight) * 100);
          onProgress?.(currentPct);

          if (completedTasks === tasks.length) {
            clearTimeout(timeoutTimer);
            finish();
          }
        });
    });

    // Quietly warm other artists' assets in background after initial priority queue starts
    setTimeout(() => {
      artists.slice(1).forEach((artist) => {
        loadArtistReliefMaps(artist.reliefDir).catch(() => {});
        preloadImage(artist.portraitUrl).catch(() => {});
      });
    }, 400);
  });
}

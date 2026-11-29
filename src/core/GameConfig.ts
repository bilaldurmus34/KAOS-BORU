export type PlatformType = 'pc' | 'mobile';

export const GameConfig = {
  GAME_TITLE: 'KAOS-BÖRÜ | Türkiye Battle Royale',
  APP_ID: 'com.kaosboru.ig',
  DATA_PATH: 'Android/data/com.kaosboru.ig',
  MAP: {
    width: 4200,
    depth: 1400,
    chunkSize: 280
  },
  PLAYER: {
    eyeHeight: 1.66,
    walkSpeed: 6.4,
    sprintSpeed: 10.2,
    jumpVelocity: 8.4,
    gravity: 21.0
  }
} as const;

export function detectPlatform(): PlatformType {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return isTouch && window.innerWidth < 1024 ? 'mobile' : 'pc';
}

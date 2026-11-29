import { ActiveBackend } from '../core/EngineManager';
import { GameConfig, PlatformType } from '../core/GameConfig';

export class LobbyAndHud {
  private readonly lobbyEl: HTMLDivElement;
  private readonly hudEl: HTMLDivElement;

  constructor(root: HTMLElement, platform: PlatformType, backend: ActiveBackend, onStart: () => void) {
    this.lobbyEl = document.createElement('div');
    this.lobbyEl.style.cssText =
      'pointer-events:auto;position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:20px;background:radial-gradient(circle at 55% 45%, rgba(10,15,24,0.1) 20%, rgba(5,9,15,0.85) 100%);color:#f8fafc;font-family:sans-serif;z-index:40;';

    this.lobbyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div style="background:rgba(12,18,28,0.9);border:1px solid #facc15;padding:10px 16px;border-radius:8px;">
          <div style="font-size:20px;font-weight:900;color:#facc15;letter-spacing:2px;">${GameConfig.GAME_TITLE}</div>
          <div style="font-size:11px;color:#94a3b8;">${backend} • ${platform.toUpperCase()} • ${GameConfig.DATA_PATH}</div>
        </div>
        <div style="background:rgba(12,18,28,0.9);padding:10px 16px;border-radius:8px;font-size:12px;">
          🎖️ <strong>BÖRÜ-01</strong> • Kademe: <span style="color:#38bdf8;">Özel Kuvvetler</span>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;">
        <div style="background:rgba(12,18,28,0.92);border:1px solid #facc15;padding:16px;border-radius:10px;min-width:260px;">
          <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">HARİTA: <strong>İSTANBUL – KOCAELİ – SAKARYA</strong></div>
          <button id="kb-start-btn" style="width:100%;padding:14px;background:linear-gradient(180deg,#facc15,#eab308);color:#090c10;font-size:18px;font-weight:900;border:none;border-radius:7px;cursor:pointer;">
            ▶ BAŞLAT
          </button>
        </div>
        <div style="background:rgba(12,18,28,0.85);padding:10px 14px;border-radius:8px;font-size:11px;color:#cbd5e1;">
          [WASD] Hareket • [Sol Tık] Ateş • [Sağ Tık] Dürbün • [V] FPS/TPS • [F] Araç Bin/İn • [1-2-3] Silah
        </div>
      </div>
    `;
    root.appendChild(this.lobbyEl);

    this.hudEl = document.createElement('div');
    this.hudEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;font-family:sans-serif;color:#f8fafc;z-index:25;';
    this.hudEl.innerHTML = `
      <div id="kb-top" style="position:absolute;top:14px;left:14px;background:rgba(10,15,24,0.8);padding:8px 14px;border-radius:7px;font-size:13px;"></div>
      <div id="kb-prompt" style="position:absolute;bottom:130px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.9);border:1px solid #facc15;padding:7px 16px;border-radius:6px;font-weight:bold;display:none;"></div>
      <div style="position:absolute;top:50%;left:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#22c55e;border-radius:50%;"></div>
      <div id="kb-bottom" style="position:absolute;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(10,15,24,0.88);padding:10px 20px;border-radius:8px;text-align:center;min-width:280px;"></div>
    `;
    root.appendChild(this.hudEl);

    (this.lobbyEl.querySelector('#kb-start-btn') as HTMLButtonElement).addEventListener('click', (e) => {
      e.stopPropagation();
      this.lobbyEl.remove();
      this.hudEl.style.display = 'block';
      onStart();
    });
  }

  public update(region: string, hp: number, armor: number, weapon: string, ammo: string, alive: number, kills: number, prompt: string): void {
    (this.hudEl.querySelector('#kb-top') as HTMLDivElement).innerHTML =
      `📍 <strong>${region}</strong> | ❤️ ${hp} | 🛡️ ${armor} | 🎯 Leş: ${kills} | 👥 Kalan: ${alive}`;
    (this.hudEl.querySelector('#kb-bottom') as HTMLDivElement).innerHTML =
      `<div style="color:#facc15;font-weight:bold;">${weapon}</div><div style="font-size:14px;">${ammo}</div>`;
    const pEl = this.hudEl.querySelector('#kb-prompt') as HTMLDivElement;
    pEl.style.display = prompt ? 'block' : 'none';
    pEl.textContent = prompt;
  }
}

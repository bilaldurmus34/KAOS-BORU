import { ActiveBackend } from '../core/EngineManager';
import { GameConfig, PlatformType } from '../core/GameConfig';
import { InputManager } from '../systems/InputManager';

export class LobbyAndHud {
  private readonly lobbyEl: HTMLDivElement;
  private readonly hudEl: HTMLDivElement;
  private readonly deathEl: HTMLDivElement;
  private readonly feedEl: HTMLDivElement;
  private readonly radarCtx: CanvasRenderingContext2D;

  constructor(root: HTMLElement, platform: PlatformType, backend: ActiveBackend, input: InputManager, onStart: () => void) {
    this.lobbyEl = document.createElement('div');
    this.lobbyEl.style.cssText =
      'pointer-events:auto;position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:20px;background:radial-gradient(circle at 55% 45%, rgba(10,15,24,0.12) 20%, rgba(5,9,15,0.85) 100%);color:#f8fafc;font-family:sans-serif;z-index:40;';

    this.lobbyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div style="background:rgba(12,18,28,0.9);border:1px solid #facc15;padding:10px 16px;border-radius:8px;">
          <div style="font-size:20px;font-weight:900;color:#facc15;letter-spacing:2px;">${GameConfig.GAME_TITLE}</div>
          <div style="font-size:11px;color:#94a3b8;">${backend} • ${platform.toUpperCase()} • ${GameConfig.DATA_PATH}</div>
        </div>
        <div style="background:rgba(12,18,28,0.9);padding:10px 16px;border-radius:8px;font-size:12px;">
          🎖️ <strong>BÖRÜ-01 & BÖRÜ-02</strong> • <span style="color:#38bdf8;">Özel Kuvvetler Timi</span>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
        <div style="background:rgba(12,18,28,0.92);border:1px solid #facc15;padding:16px;border-radius:10px;min-width:260px;">
          <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">HARİTA: <strong>İSTANBUL – KOCAELİ – SAKARYA</strong></div>
          <button id="kb-start-btn" style="width:100%;padding:14px;background:linear-gradient(180deg,#facc15,#eab308);color:#090c10;font-size:18px;font-weight:900;border:none;border-radius:7px;cursor:pointer;">
            ▶ UÇAKLA BAŞLAT
          </button>
        </div>
        <div style="background:rgba(12,18,28,0.85);padding:10px 14px;border-radius:8px;font-size:11px;color:#cbd5e1;">
          [BOŞLUK] Atla/Zıpla • [WASD] Hareket • [G] El Bombası • [F] Araç/Sandık • [V] FPS/TPS • [1-2-3] Silah
        </div>
      </div>
    `;
    root.appendChild(this.lobbyEl);

    this.hudEl = document.createElement('div');
    this.hudEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;font-family:sans-serif;color:#f8fafc;z-index:25;';
    this.hudEl.innerHTML = `
      <div id="kb-top" style="position:absolute;top:14px;left:14px;background:rgba(10,15,24,0.82);padding:8px 14px;border-radius:7px;font-size:13px;"></div>
      <div id="kb-feed" style="position:absolute;top:145px;right:14px;display:flex;flex-direction:column;gap:4px;font-size:11px;align-items:flex-end;"></div>
      <canvas id="kb-radar" width="120" height="120" style="position:absolute;top:14px;right:14px;border-radius:50%;border:2px solid #facc15;background:#0a192f;"></canvas>
      <div id="kb-prompt" style="position:absolute;bottom:135px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.92);border:1px solid #facc15;padding:7px 16px;border-radius:6px;font-weight:bold;display:none;"></div>
      <div id="kb-hit" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#ef4444;font-size:22px;font-weight:900;display:none;">✕</div>
      <div style="position:absolute;top:50%;left:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#22c55e;border-radius:50%;"></div>
      <div id="kb-bottom" style="position:absolute;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(10,15,24,0.88);padding:10px 20px;border-radius:8px;text-align:center;min-width:260px;"></div>
      <div id="kb-mob-pad" style="pointer-events:auto;position:absolute;bottom:24px;left:24px;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,0.12);border:2px solid rgba(255,255,255,0.3);display:${platform === 'mobile' ? 'block' : 'none'};"></div>
      <div style="pointer-events:auto;position:absolute;bottom:24px;right:24px;display:${platform === 'mobile' ? 'flex' : 'none'};gap:10px;">
        <button id="m-fire" style="width:62px;height:62px;border-radius:50%;background:#ef4444;color:#fff;font-weight:bold;border:none;">ATEŞ</button>
        <button id="m-aim" style="width:52px;height:52px;border-radius:50%;background:#1e293b;color:#fff;border:1px solid #fff;">DÜRBÜN</button>
        <button id="m-act" style="width:52px;height:52px;border-radius:50%;background:#facc15;color:#000;font-weight:bold;border:none;">F</button>
      </div>
    `;
    root.appendChild(this.hudEl);
    this.feedEl = this.hudEl.querySelector('#kb-feed') as HTMLDivElement;

    this.deathEl = document.createElement('div');
    this.deathEl.style.cssText = 'pointer-events:auto;position:fixed;inset:0;background:rgba(120,10,10,0.82);display:none;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:sans-serif;z-index:50;';
    this.deathEl.innerHTML = `
      <h1 style="font-size:32px;margin-bottom:8px;">ELENDİN!</h1>
      <p id="kb-death-stat" style="margin-bottom:18px;"></p>
      <button id="kb-retry-btn" style="padding:12px 26px;background:#facc15;color:#000;font-weight:900;border:none;border-radius:7px;cursor:pointer;font-size:16px;">↻ YENİDEN BAŞLAT</button>
    `;
    root.appendChild(this.deathEl);
    (this.deathEl.querySelector('#kb-retry-btn') as HTMLButtonElement).addEventListener('click', () => window.location.reload());

    this.radarCtx = (this.hudEl.querySelector('#kb-radar') as HTMLCanvasElement).getContext('2d')!;
    this.bindMobileControls(input);

    (this.lobbyEl.querySelector('#kb-start-btn') as HTMLButtonElement).addEventListener('click', (e) => {
      e.stopPropagation();
      this.lobbyEl.remove();
      this.hudEl.style.display = 'block';
      onStart();
    });
  }

  private bindMobileControls(input: InputManager): void {
    const pad = this.hudEl.querySelector('#kb-mob-pad') as HTMLDivElement;
    pad.addEventListener('touchmove', (e) => {
      const t = e.touches.item(0);
      if (!t) return;
      const r = pad.getBoundingClientRect();
      input.virtualX = Math.max(-1, Math.min(1, (t.clientX - (r.left + r.width / 2)) / 40));
      input.virtualZ = Math.max(-1, Math.min(1, -((t.clientY - (r.top + r.height / 2)) / 40)));
    });
    pad.addEventListener('touchend', () => { input.virtualX = 0; input.virtualZ = 0; });

    const fireBtn = this.hudEl.querySelector('#m-fire') as HTMLButtonElement;
    fireBtn.addEventListener('touchstart', () => input.setVirtualFire(true));
    fireBtn.addEventListener('touchend', () => input.setVirtualFire(false));
    (this.hudEl.querySelector('#m-aim') as HTMLButtonElement).addEventListener('click', () => input.toggleVirtualAim());
    (this.hudEl.querySelector('#m-act') as HTMLButtonElement).addEventListener('click', () => input.triggerInteract());
  }

  public pushKillFeed(text: string): void {
    const row = document.createElement('div');
    row.style.cssText = 'background:rgba(15,23,42,0.85);border-right:3px solid #facc15;padding:3px 8px;border-radius:4px;';
    row.textContent = text;
    this.feedEl.prepend(row);
    setTimeout(() => row.remove(), 4000);
  }

  public showHitmarker(isHead: boolean): void {
    const el = this.hudEl.querySelector('#kb-hit') as HTMLDivElement;
    el.style.color = isHead ? '#facc15' : '#ef4444';
    el.style.display = 'block';
    setTimeout(() => (el.style.display = 'none'), 140);
  }

  public update(region: string, hp: number, armor: number, weapon: string, ammo: string, alive: number, kills: number, zoneR: number, prompt: string, px: number, pz: number, yaw: number): void {
    if (hp <= 0) {
      try { document.exitPointerLock(); } catch {}
      (this.deathEl.querySelector('#kb-death-stat') as HTMLParagraphElement).textContent = `Bölge: ${region} • Toplam Leş: ${kills}`;
      this.deathEl.style.display = 'flex';
      return;
    }

    (this.hudEl.querySelector('#kb-top') as HTMLDivElement).innerHTML =
      `📍 <strong>${region}</strong> | ❤️ ${hp} | 🛡️ ${armor} | 🎯 Leş: ${kills} | 👥 ${alive} | 🔵 Alan: ${zoneR}m`;
    (this.hudEl.querySelector('#kb-bottom') as HTMLDivElement).innerHTML =
      `<div style="color:#facc15;font-weight:bold;">${weapon}</div><div style="font-size:14px;">${ammo}</div>`;
    const pEl = this.hudEl.querySelector('#kb-prompt') as HTMLDivElement;
    pEl.style.display = prompt ? 'block' : 'none';
    pEl.textContent = prompt;

    const ctx = this.radarCtx;
    ctx.fillStyle = '#0f291e';
    ctx.fillRect(0, 0, 120, 120);
    const seaX = 60 + (-1655 - px) * 0.08;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(seaX - 4, 0, 8, 120);

    const mosqueX = 60 + (-1825 - px) * 0.08;
    const mosqueY = 60 - (-195 - pz) * 0.08;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(mosqueX, mosqueY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(60, 60);
    ctx.rotate(yaw);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export interface InputState {
  moveX: number;
  moveZ: number;
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  jumpPressed: boolean;
  crouchPressed: boolean;
  fireHeld: boolean;
  aimHeld: boolean;
  reloadPressed: boolean;
  interactPressed: boolean;
  cameraTogglePressed: boolean;
}

export class InputManager {
  private readonly keys = new Set<string>();
  private enabled = false;
  private lookDx = 0;
  private lookDy = 0;
  private jumpQ = false;
  private crouchQ = false;
  private reloadQ = false;
  private interactQ = false;
  private camQ = false;
  private fireHeld = false;
  private aimHeld = false;
  public virtualX = 0;
  public virtualZ = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.canvas.tabIndex = 1;
    this.bindEvents();
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (val) {
      this.canvas.focus();
      try { this.canvas.requestPointerLock(); } catch {}
    }
  }

  public addVirtualLook(dx: number, dy: number): void {
    if (this.enabled) { this.lookDx += dx; this.lookDy += dy; }
  }
  public setVirtualFire(v: boolean): void { if (this.enabled) this.fireHeld = v; }
  public toggleVirtualAim(): void { if (this.enabled) this.aimHeld = !this.aimHeld; }
  public triggerJump(): void { if (this.enabled) this.jumpQ = true; }
  public triggerCrouch(): void { if (this.enabled) this.crouchQ = true; }
  public triggerReload(): void { if (this.enabled) this.reloadQ = true; }
  public triggerInteract(): void { if (this.enabled) this.interactQ = true; }
  public triggerCamToggle(): void { if (this.enabled) this.camQ = true; }

  private bindEvents(): void {
    document.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) {
        if (e.code === 'Space') this.jumpQ = true;
        if (e.code === 'KeyC') this.crouchQ = true;
        if (e.code === 'KeyR') this.reloadQ = true;
        if (e.code === 'KeyF') this.interactQ = true;
        if (e.code === 'KeyV') this.camQ = true;
      }
      this.keys.add(e.code);
    });
    document.addEventListener('keyup', (e) => this.keys.delete(e.code));

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      this.canvas.focus();
      if (document.pointerLockElement !== this.canvas) {
        try { this.canvas.requestPointerLock(); } catch {}
      }
      if (e.button === 0) this.fireHeld = true;
      if (e.button === 2) this.aimHeld = true;
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.fireHeld = false;
      if (e.button === 2) this.aimHeld = false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas || this.fireHeld || this.aimHeld) {
        this.lookDx += e.movementX;
        this.lookDy += e.movementY;
      }
    });
  }

  public poll(): InputState {
    let mx = this.virtualX;
    let mz = this.virtualZ;
    if (this.enabled) {
      if (this.keys.has('KeyA')) mx -= 1;
      if (this.keys.has('KeyD')) mx += 1;
      if (this.keys.has('KeyW')) mz += 1;
      if (this.keys.has('KeyS')) mz -= 1;
    }
    const s: InputState = {
      moveX: Math.max(-1, Math.min(1, mx)),
      moveZ: Math.max(-1, Math.min(1, mz)),
      lookDeltaX: this.lookDx,
      lookDeltaY: this.lookDy,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpPressed: this.jumpQ,
      crouchPressed: this.crouchQ,
      fireHeld: this.fireHeld,
      aimHeld: this.aimHeld,
      reloadPressed: this.reloadQ,
      interactPressed: this.interactQ,
      cameraTogglePressed: this.camQ
    };
    this.lookDx = 0; this.lookDy = 0;
    this.jumpQ = false; this.crouchQ = false; this.reloadQ = false; this.interactQ = false; this.camQ = false;
    return s;
  }
}

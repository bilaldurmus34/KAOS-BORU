import { Scene, TransformNode, UniversalCamera, Vector3 } from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';

export class CameraRig {
  private readonly camera: UniversalCamera;
  private mode: 'FPS' | 'TPS' = 'TPS';
  private yaw = 0;
  private pitch = 0.08;
  private eyeHeight: number = GameConfig.PLAYER.eyeHeight;

  constructor(scene: Scene, private readonly anchor: TransformNode) {
    this.camera = new UniversalCamera('kbMainCam', new Vector3(0, 2, -4), scene);
    this.camera.minZ = 0.12;
    this.camera.maxZ = 4500;
    scene.activeCamera = this.camera;
  }

  public getCamera(): UniversalCamera { return this.camera; }
  public getYaw(): number { return this.yaw; }
  public getMode(): 'FPS' | 'TPS' { return this.mode; }
  public setEyeHeight(h: number): void { this.eyeHeight = h; }

  public togglePerspective(): 'FPS' | 'TPS' {
    this.mode = this.mode === 'TPS' ? 'FPS' : 'TPS';
    return this.mode;
  }

  public addRecoil(pitchKick: number, yawKick: number): void {
    this.pitch = Math.max(-1.35, this.pitch - pitchKick);
    this.yaw += yawKick;
  }

  public update(dx: number, dy: number, dt: number, isAiming: boolean): void {
    const sens = isAiming ? 0.0014 : 0.0024;
    this.yaw += dx * sens;
    this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch + dy * sens));

    const targetFov = isAiming ? 0.52 : 0.88;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);

    const headPos = this.anchor.position.add(new Vector3(0, this.eyeHeight, 0));
    const forward = new Vector3(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch)
    );

    if (this.mode === 'FPS' || isAiming) {
      this.camera.position.copyFrom(headPos);
    } else {
      const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const desired = headPos.subtract(forward.scale(3.4)).add(right.scale(0.55)).add(new Vector3(0, 0.35, 0));
      Vector3.LerpToRef(this.camera.position, desired, Math.min(1, dt * 18), this.camera.position);
    }

    this.camera.setTarget(headPos.add(forward.scale(25)));
  }
}

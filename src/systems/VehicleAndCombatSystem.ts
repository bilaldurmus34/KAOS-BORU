import { Color3, Mesh, MeshBuilder, PBRMaterial, Ray, Scene, TransformNode, UniversalCamera, Vector3 } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from '../world/MarmaraWorld';

export interface WeaponSpec {
  name: string;
  damage: number;
  fireRateMs: number;
  magSize: number;
  recoil: number;
}

export const WEAPONS: WeaponSpec[] = [
  { name: 'MPT-76', damage: 34, fireRateMs: 115, magSize: 30, recoil: 0.016 },
  { name: 'MP5 SMG', damage: 24, fireRateMs: 75, magSize: 35, recoil: 0.01 },
  { name: 'JNG-90 Bora', damage: 95, fireRateMs: 950, magSize: 8, recoil: 0.045 }
];

export interface DriveableVehicle {
  name: string;
  root: TransformNode;
  wheels: Mesh[];
  speed: number;
  steerAngle: number;
}

export class VehicleAndCombatSystem {
  public readonly vehicles: DriveableVehicle[] = [];
  public mounted: DriveableVehicle | null = null;
  public weaponIdx = 0;
  public ammoInMag = 30;
  public reserveAmmo = 180;
  public isReloading = false;
  public health = 100;
  public armor = 65;
  public kills = 0;
  private lastFireMs = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.spawnVehicles();
  }

  private spawnVehicles(): void {
    const bodyMat = new PBRMaterial('kbVehBody', this.scene);
    bodyMat.albedoColor = new Color3(0.2, 0.25, 0.17);
    bodyMat.roughness = 0.45;

    const wheelMat = new PBRMaterial('kbWheelMat', this.scene);
    wheelMat.albedoColor = new Color3(0.08, 0.08, 0.09);
    wheelMat.roughness = 0.85;

    const glassMat = new PBRMaterial('kbGlassMat', this.scene);
    glassMat.albedoColor = new Color3(0.1, 0.22, 0.32);
    glassMat.alpha = 0.65;

    MARMARA_REGIONS.slice(0, 6).forEach((reg, idx) => {
      const root = new TransformNode(`veh_${idx}`, this.scene);
      const vx = reg.x + 14;
      const vz = reg.z + 10;
      root.position.set(vx, Math.max(0.4, this.world.getHeightAt(vx, vz)), vz);

      const chassis = MeshBuilder.CreateBox(`vChas_${idx}`, { width: 2.1, height: 0.72, depth: 4.3 }, this.scene);
      chassis.parent = root;
      chassis.position.y = 0.72;
      chassis.material = bodyMat;

      const cabin = MeshBuilder.CreateBox(`vCab_${idx}`, { width: 1.88, height: 0.68, depth: 2.2 }, this.scene);
      cabin.parent = root;
      cabin.position.set(0, 1.38, -0.2);
      cabin.material = glassMat;

      const wheels: Mesh[] = [];
      const wOffsets = [[-1.08, 1.35], [1.08, 1.35], [-1.08, -1.35], [1.08, -1.35]];
      wOffsets.forEach(([wx, wz], wIdx) => {
        const w = MeshBuilder.CreateCylinder(`vWheel_${idx}_${wIdx}`, { diameter: 0.78, height: 0.32, tessellation: 18 }, this.scene);
        w.rotation.z = Math.PI / 2;
        w.parent = root;
        w.position.set(wx, 0.4, wz);
        w.material = wheelMat;
        wheels.push(w);
      });

      root.getChildMeshes().forEach((m) => (m.isPickable = false));
      this.vehicles.push({ name: idx % 2 === 0 ? 'Kobra Taktik 4x4' : 'Börü Zırhlı Pikap', root, wheels, speed: 0, steerAngle: 0 });
    });
  }

  public tryFire(cam: UniversalCamera, onRecoil: (p: number, y: number) => void, onHit: (name: string, dmg: number) => void): boolean {
    const w = WEAPONS.at(this.weaponIdx)!;
    const now = performance.now();
    if (this.isReloading || this.ammoInMag <= 0 || now - this.lastFireMs < w.fireRateMs) return false;

    this.lastFireMs = now;
    this.ammoInMag--;
    onRecoil(w.recoil, (Math.random() - 0.5) * w.recoil * 0.6);

    const origin = cam.globalPosition;
    const dir = cam.getDirection(Vector3.Forward());
    const hit = this.scene.pickWithRay(new Ray(origin, dir, 450), (m) => m.isPickable);
    if (hit?.hit && hit.pickedMesh) {
      onHit(hit.pickedMesh.name, w.damage);
    }
    return true;
  }

  public reload(): void {
    const w = WEAPONS.at(this.weaponIdx)!;
    if (this.isReloading || this.ammoInMag >= w.magSize || this.reserveAmmo <= 0) return;
    this.isReloading = true;
    setTimeout(() => {
      const need = w.magSize - this.ammoInMag;
      const take = Math.min(need, this.reserveAmmo);
      this.ammoInMag += take;
      this.reserveAmmo -= take;
      this.isReloading = false;
    }, 1100);
  }

  public updateVehicles(dt: number, throttle: number, steer: number): void {
    if (!this.mounted) return;
    const v = this.mounted;
    v.speed += (throttle * 26 - v.speed) * Math.min(1, dt * 3.5);
    v.steerAngle += (steer * 0.45 - v.steerAngle) * Math.min(1, dt * 8);

    if (Math.abs(v.speed) > 0.3) {
      v.root.rotation.y += v.steerAngle * (v.speed / 16) * dt * 2.2;
    }
    const fwd = new Vector3(Math.sin(v.root.rotation.y), 0, Math.cos(v.root.rotation.y));
    v.root.position.addInPlace(fwd.scale(v.speed * dt));
    v.root.position.y = Math.max(0.35, this.world.getHeightAt(v.root.position.x, v.root.position.z));

    v.wheels.forEach((w, idx) => {
      w.rotation.x += v.speed * dt * 2.5;
      if (idx < 2) w.rotation.y = v.steerAngle;
    });
  }
}

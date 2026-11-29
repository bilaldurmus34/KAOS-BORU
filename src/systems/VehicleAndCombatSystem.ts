import { Color3, Mesh, MeshBuilder, PBRMaterial, Ray, Scene, StandardMaterial, TransformNode, UniversalCamera, Vector3 } from '@babylonjs/core';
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
    bodyMat.albedoColor = new Color3(0.22, 0.28, 0.18);
    bodyMat.metallic = 0.35;
    bodyMat.roughness = 0.42;

    const bumperMat = new PBRMaterial('kbBumperMat', this.scene);
    bumperMat.albedoColor = new Color3(0.1, 0.11, 0.12);
    bumperMat.metallic = 0.8;

    const wheelMat = new PBRMaterial('kbWheelMat', this.scene);
    wheelMat.albedoColor = new Color3(0.07, 0.07, 0.08);
    wheelMat.roughness = 0.85;

    const glassMat = new PBRMaterial('kbGlassMat', this.scene);
    glassMat.albedoColor = new Color3(0.14, 0.28, 0.38);
    glassMat.alpha = 0.65;

    const headLightMat = new StandardMaterial('kbHeadLight', this.scene);
    headLightMat.emissiveColor = new Color3(1.0, 0.95, 0.75);

    const tailLightMat = new StandardMaterial('kbTailLight', this.scene);
    tailLightMat.emissiveColor = new Color3(0.95, 0.12, 0.12);

    MARMARA_REGIONS.forEach((reg, idx) => {
      const root = new TransformNode(`veh_${idx}`, this.scene);
      const vx = reg.x + 14;
      const vz = reg.z + 10;
      root.position.set(vx, Math.max(1.8, this.world.getHeightAt(vx, vz)), vz);

      const chassis = MeshBuilder.CreateBox(`vChas_${idx}`, { width: 2.15, height: 0.68, depth: 4.5 }, this.scene);
      chassis.parent = root;
      chassis.position.y = 0.72;
      chassis.material = bodyMat;

      const bumperF = MeshBuilder.CreateBox(`vBmpF_${idx}`, { width: 2.24, height: 0.28, depth: 0.35 }, this.scene);
      bumperF.parent = root;
      bumperF.position.set(0, 0.52, 2.25);
      bumperF.material = bumperMat;

      const bumperR = MeshBuilder.CreateBox(`vBmpR_${idx}`, { width: 2.24, height: 0.28, depth: 0.35 }, this.scene);
      bumperR.parent = root;
      bumperR.position.set(0, 0.52, -2.25);
      bumperR.material = bumperMat;

      const cabin = MeshBuilder.CreateBox(`vCab_${idx}`, { width: 1.9, height: 0.65, depth: 2.2 }, this.scene);
      cabin.parent = root;
      cabin.position.set(0, 1.36, -0.15);
      cabin.material = glassMat;

      const roof = MeshBuilder.CreateBox(`vRoof_${idx}`, { width: 1.94, height: 0.1, depth: 2.25 }, this.scene);
      roof.parent = root;
      roof.position.set(0, 1.72, -0.15);
      roof.material = bodyMat;

      [-0.75, 0.75].forEach((lx, lIdx) => {
        const hl = MeshBuilder.CreateSphere(`vHL_${idx}_${lIdx}`, { diameter: 0.22 }, this.scene);
        hl.parent = root;
        hl.position.set(lx, 0.78, 2.26);
        hl.material = headLightMat;

        const tl = MeshBuilder.CreateBox(`vTL_${idx}_${lIdx}`, { width: 0.28, height: 0.16, depth: 0.1 }, this.scene);
        tl.parent = root;
        tl.position.set(lx, 0.78, -2.26);
        tl.material = tailLightMat;
      });

      const wheels: Mesh[] = [];
      const wOffsets = [[-1.12, 1.4], [1.12, 1.4], [-1.12, -1.4], [1.12, -1.4]];
      wOffsets.forEach(([wx, wz], wIdx) => {
        const w = MeshBuilder.CreateCylinder(`vWheel_${idx}_${wIdx}`, { diameter: 0.84, height: 0.36, tessellation: 20 }, this.scene);
        w.rotation.z = Math.PI / 2;
        w.parent = root;
        w.position.set(wx, 0.42, wz);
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
    v.speed += (throttle * 28 - v.speed) * Math.min(1, dt * 3.5);
    v.steerAngle += (steer * 0.45 - v.steerAngle) * Math.min(1, dt * 8);

    if (Math.abs(v.speed) > 0.3) {
      v.root.rotation.y += v.steerAngle * (v.speed / 16) * dt * 2.2;
    }
    const fwd = new Vector3(Math.sin(v.root.rotation.y), 0, Math.cos(v.root.rotation.y));
    v.root.position.addInPlace(fwd.scale(v.speed * dt));
    v.root.position.y = Math.max(1.8, this.world.getHeightAt(v.root.position.x, v.root.position.z));

    v.wheels.forEach((w, idx) => {
      w.rotation.x += v.speed * dt * 2.5;
      if (idx < 2) w.rotation.y = v.steerAngle;
    });
  }
}

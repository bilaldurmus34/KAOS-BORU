import { Color3, Mesh, MeshBuilder, PBRMaterial, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import { MarmaraWorld } from '../world/MarmaraWorld';

export type DropStage = 'plane' | 'parachute' | 'landed';

interface GrenadeObj {
  mesh: Mesh;
  vel: Vector3;
  timer: number;
}

export class BattleRoyaleCore {
  public stage: DropStage = 'plane';
  public zoneRadius = 1100;
  public readonly zoneCenter = new Vector3(-450, 0, 20);
  private readonly planeRoot: TransformNode;
  private readonly canopy: Mesh;
  private readonly zoneWall: Mesh;
  private readonly grenades: GrenadeObj[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    // C-130 Nakliye Uçağı
    this.planeRoot = new TransformNode('c130Root', scene);
    const bodyMat = new PBRMaterial('c130Mat', scene);
    bodyMat.albedoColor = new Color3(0.24, 0.28, 0.25);
    bodyMat.roughness = 0.5;

    const fuse = MeshBuilder.CreateCylinder('c130Fuse', { diameter: 3.8, height: 22, tessellation: 18 }, scene);
    fuse.rotation.z = Math.PI / 2;
    fuse.parent = this.planeRoot;
    fuse.material = bodyMat;

    const wing = MeshBuilder.CreateBox('c130Wing', { width: 5, height: 0.4, depth: 28 }, scene);
    wing.parent = this.planeRoot;
    wing.position.y = 1.2;
    wing.material = bodyMat;

    // Paraşüt Kubbesi
    this.canopy = MeshBuilder.CreateSphere('paraCanopy', { diameter: 5.5, slice: 0.5, segments: 18 }, scene);
    const pMat = new PBRMaterial('paraMat', scene);
    pMat.albedoColor = new Color3(0.85, 0.2, 0.2);
    this.canopy.material = pMat;
    this.canopy.isVisible = false;

    // Daralan Mavi Çember Duvarı
    this.zoneWall = MeshBuilder.CreateCylinder('safeZoneCyl', { diameter: 2, height: 140, tessellation: 48, sideOrientation: Mesh.DOUBLESIDE }, scene);
    const zMat = new StandardMaterial('zoneMat', scene);
    zMat.emissiveColor = new Color3(0.1, 0.55, 1.0);
    zMat.alpha = 0.22;
    this.zoneWall.material = zMat;
    this.zoneWall.isPickable = false;
  }

  public jump(): void {
    if (this.stage !== 'plane') return;
    this.stage = 'parachute';
    this.canopy.isVisible = true;
    this.planeRoot.setEnabled(false);
  }

  public landed(): void {
    this.stage = 'landed';
    this.canopy.isVisible = false;
  }

  public throwGrenade(origin: Vector3, dir: Vector3): void {
    const g = MeshBuilder.CreateSphere('fragG', { diameter: 0.24 }, this.scene);
    g.position.copyFrom(origin).addInPlace(dir.scale(0.8));
    const mat = new PBRMaterial('gMat', this.scene);
    mat.albedoColor = new Color3(0.18, 0.26, 0.14);
    g.material = mat;
    this.grenades.push({ mesh: g, vel: dir.scale(22).add(new Vector3(0, 6.5, 0)), timer: 2.6 });
  }

  public update(dt: number, playerRoot: TransformNode, onZoneDmg: (d: number) => void, onExplode: (pos: Vector3, rad: number) => void): void {
    // Mavi Çember Daralması
    this.zoneRadius = Math.max(85, this.zoneRadius - dt * 2.8);
    this.zoneWall.position.set(this.zoneCenter.x, 45, this.zoneCenter.z);
    this.zoneWall.scaling.set(this.zoneRadius, 1, this.zoneRadius);

    if (this.stage === 'plane') {
      playerRoot.position.x += 48 * dt;
      playerRoot.position.y = 240;
      this.planeRoot.position.set(playerRoot.position.x, 244, playerRoot.position.z);
      if (playerRoot.position.x > 1400) this.jump();
    } else if (this.stage === 'parachute') {
      this.canopy.position.set(playerRoot.position.x, playerRoot.position.y + 3.6, playerRoot.position.z);
    } else {
      const distOut = Math.hypot(playerRoot.position.x - this.zoneCenter.x, playerRoot.position.z - this.zoneCenter.z) - this.zoneRadius;
      if (distOut > 0) onZoneDmg(dt * 4.5);
    }

    // El Bombaları Fiziği
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades.at(i)!;
      g.timer -= dt;
      g.vel.y -= 18 * dt;
      g.mesh.position.addInPlace(g.vel.scale(dt));
      const gy = Math.max(0.2, this.world.getHeightAt(g.mesh.position.x, g.mesh.position.z));
      if (g.mesh.position.y <= gy) {
        g.mesh.position.y = gy;
        g.vel.scaleInPlace(0.45);
      }
      if (g.timer <= 0) {
        onExplode(g.mesh.position.clone(), 12);
        g.mesh.dispose();
        this.grenades.splice(i, 1);
      }
    }
  }
}

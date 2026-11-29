import { Color3, Mesh, MeshBuilder, PBRMaterial, Scene, StandardMaterial, TransformNode, Vector3 } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export interface LootBox {
  mesh: Mesh;
  type: 'heal' | 'armor';
  amount: number;
}

export class AtmosphereAndSquad {
  public readonly allyRoot: TransformNode;
  public readonly loots: LootBox[] = [];
  private readonly clouds: Mesh[] = [];
  private allyFireCd = 0;

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    // Atmosferik Ufuk Sisi & Gökyüzü Bulutları
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3(0.68, 0.78, 0.88);
    scene.fogDensity = 0.00085;

    const cloudMat = new StandardMaterial('kbCloudMat', scene);
    cloudMat.emissiveColor = new Color3(0.95, 0.97, 1.0);
    cloudMat.alpha = 0.78;

    for (let i = 0; i < 38; i++) {
      const c = MeshBuilder.CreateSphere(`cloud_${i}`, { diameter: 34 + (i % 4) * 12, segments: 10 }, scene);
      c.scaling.set(2.4, 0.45, 1.5);
      c.position.set(-1900 + ((i * 211) % 3600), 155 + (i % 5) * 14, -600 + ((i * 173) % 1200));
      c.material = cloudMat;
      c.isPickable = false;
      this.clouds.push(c);
    }

    // Börü-02 Takım Arkadaşı
    this.allyRoot = new TransformNode('boru02Root', scene);
    this.allyRoot.position.set(-1824, 2, -164);

    const allyMat = new PBRMaterial('allyBlueMat', scene);
    allyMat.albedoColor = new Color3(0.14, 0.38, 0.68);
    allyMat.roughness = 0.6;

    const torso = MeshBuilder.CreateCylinder('allyTorso', { diameterTop: 0.44, diameterBottom: 0.34, height: 1.45, tessellation: 18 }, scene);
    torso.parent = this.allyRoot;
    torso.position.y = 0.75;
    torso.material = allyMat;

    const head = MeshBuilder.CreateSphere('allyHead', { diameter: 0.26, segments: 16 }, scene);
    head.parent = this.allyRoot;
    head.position.y = 1.62;
    head.material = allyMat;

    // Can ve Zırh Sandıkları
    const medMat = new PBRMaterial('lootMedMat', scene);
    medMat.albedoColor = new Color3(0.86, 0.18, 0.18);
    const armMat = new PBRMaterial('lootArmMat', scene);
    armMat.albedoColor = new Color3(0.18, 0.52, 0.88);

    MARMARA_REGIONS.forEach((reg, idx) => {
      for (let k = 0; k < 2; k++) {
        const lx = reg.x + (k === 0 ? 7 : -7);
        const lz = reg.z + 7;
        const ly = Math.max(1.6, world.getHeightAt(lx, lz));
        const box = MeshBuilder.CreateBox(`loot_${idx}_${k}`, { width: 0.75, height: 0.42, depth: 0.55 }, scene);
        box.position.set(lx, ly + 0.22, lz);
        box.material = k === 0 ? medMat : armMat;
        box.isPickable = false;
        this.loots.push({ mesh: box, type: k === 0 ? 'heal' : 'armor', amount: 45 });
      }
    });
  }

  public update(dt: number, playerPos: Vector3, isLanded: boolean, enemyPos: Vector3 | null, onAllyHit: (dmg: number) => void): void {
    for (const c of this.clouds) {
      c.position.x += 4.5 * dt;
      if (c.position.x > 1900) c.position.x = -1900;
    }

    this.allyRoot.setEnabled(isLanded);
    if (!isLanded) return;

    const followTarget = playerPos.add(new Vector3(-3.0, 0, -2.5));
    const diff = followTarget.subtract(this.allyRoot.position);
    diff.y = 0;
    if (diff.length() > 2.2) {
      diff.normalize();
      this.allyRoot.position.addInPlace(diff.scale(6.2 * dt));
      this.allyRoot.rotation.y = Math.atan2(diff.x, diff.z);
    }
    this.allyRoot.position.y = Math.max(1.6, this.world.getHeightAt(this.allyRoot.position.x, this.allyRoot.position.z));

    if (enemyPos && Vector3.Distance(this.allyRoot.position, enemyPos) < 55) {
      this.allyFireCd += dt;
      if (this.allyFireCd >= 1.5) {
        this.allyFireCd = 0;
        const line = MeshBuilder.CreateLines('allyShot', { points: [this.allyRoot.position.add(new Vector3(0, 1.3, 0)), enemyPos.add(new Vector3(0, 1.2, 0))] }, this.scene);
        line.color = new Color3(0.2, 0.85, 1.0);
        setTimeout(() => line.dispose(), 55);
        onAllyHit(22);
      }
    }
  }
}

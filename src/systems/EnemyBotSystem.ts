import { Color3, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from '../world/MarmaraWorld';

export interface EnemyBot {
  id: number;
  root: TransformNode;
  hp: number;
}

export class EnemyBotSystem {
  public readonly bots: EnemyBot[] = [];

  constructor(scene: Scene, private readonly world: MarmaraWorld) {
    const suitMat = new PBRMaterial('kbEnemyCamo', scene);
    suitMat.albedoColor = new Color3(0.32, 0.22, 0.16);
    suitMat.roughness = 0.72;

    const helmMat = new PBRMaterial('kbEnemyHelm', scene);
    helmMat.albedoColor = new Color3(0.14, 0.14, 0.14);
    helmMat.roughness = 0.45;

    for (let i = 0; i < 22; i++) {
      const reg = MARMARA_REGIONS.at(i % MARMARA_REGIONS.length)!;
      const root = new TransformNode(`enemyRoot_${i}`, scene);
      const bx = reg.x + ((i % 4) - 1.5) * 22 + 12;
      const bz = reg.z + (Math.floor(i / 4) - 1) * 22 + 12;
      root.position.set(bx, Math.max(1.6, world.getHeightAt(bx, bz)), bz);

      const torso = MeshBuilder.CreateCylinder(`enemyBody_${i}`, { diameterTop: 0.44, diameterBottom: 0.34, height: 0.62, tessellation: 18 }, scene);
      torso.parent = root;
      torso.position.y = 1.15;
      torso.material = suitMat;
      torso.isPickable = true;

      const legs = MeshBuilder.CreateCylinder(`enemyLegs_${i}`, { diameter: 0.32, height: 0.85, tessellation: 16 }, scene);
      legs.parent = root;
      legs.position.y = 0.43;
      legs.material = helmMat;
      legs.isPickable = true;

      const head = MeshBuilder.CreateSphere(`enemyHead_${i}`, { diameter: 0.25, segments: 18 }, scene);
      head.parent = root;
      head.position.y = 1.62;
      head.material = helmMat;
      head.isPickable = true;

      const rifle = MeshBuilder.CreateBox(`enemyGun_${i}`, { width: 0.05, height: 0.08, depth: 0.68 }, scene);
      rifle.parent = root;
      rifle.position.set(0.22, 1.25, 0.3);
      rifle.material = helmMat;

      this.bots.push({ id: i, root, hp: 100 });
    }
  }

  public damageMesh(meshName: string, dmg: number): { hit: boolean; eliminated: boolean; isHead: boolean; pos?: Vector3 } {
    const isHead = meshName.startsWith('enemyHead_');
    const isBody = meshName.startsWith('enemyBody_') || meshName.startsWith('enemyLegs_');
    if (!isHead && !isBody) return { hit: false, eliminated: false, isHead: false };

    const id = Number(meshName.split('_'));
    const idx = this.bots.findIndex((b) => b.id === id);
    if (idx < 0) return { hit: false, eliminated: false, isHead };

    const bot = this.bots.at(idx)!;
    bot.hp -= isHead ? dmg * 2.2 : dmg;
    const pos = bot.root.position.clone();

    if (bot.hp <= 0) {
      bot.root.dispose();
      this.bots.splice(idx, 1);
      return { hit: true, eliminated: true, isHead, pos };
    }
    return { hit: true, eliminated: false, isHead, pos };
  }

  public update(dt: number, playerPos: Vector3, onPlayerHit: (dmg: number) => void): void {
    for (const b of this.bots) {
      const dist = Vector3.Distance(b.root.position, playerPos);
      if (dist < 42 && dist > 7) {
        const dir = playerPos.subtract(b.root.position);
        dir.y = 0;
        dir.normalize();
        b.root.rotation.y = Math.atan2(dir.x, dir.z);
        b.root.position.addInPlace(dir.scale(3.0 * dt));
        b.root.position.y = Math.max(1.6, this.world.getHeightAt(b.root.position.x, b.root.position.z));
        if (Math.random() < dt * 0.25) onPlayerHit(4);
      }
    }
  }
}

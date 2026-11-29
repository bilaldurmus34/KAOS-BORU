import { Color3, Mesh, MeshBuilder, PBRMaterial, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from '../world/MarmaraWorld';

export interface EnemyBot {
  id: number;
  root: TransformNode;
  hp: number;
}

export class EnemyBotSystem {
  public readonly bots: EnemyBot[] = [];

  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    const suitMat = new PBRMaterial('kbEnemySuit', scene);
    suitMat.albedoColor = new Color3(0.45, 0.14, 0.14);
    suitMat.roughness = 0.65;

    for (let i = 0; i < 18; i++) {
      const reg = MARMARA_REGIONS.at(i % MARMARA_REGIONS.length)!;
      const root = new TransformNode(`enemyRoot_${i}`, scene);
      const bx = reg.x + ((i % 4) - 1.5) * 18;
      const bz = reg.z + (Math.floor(i / 4) - 1) * 18;
      root.position.set(bx, Math.max(0.4, world.getHeightAt(bx, bz)), bz);

      const body = MeshBuilder.CreateCylinder(`enemyBody_${i}`, { diameterTop: 0.48, diameterBottom: 0.38, height: 1.4, tessellation: 18 }, scene);
      body.parent = root;
      body.position.y = 0.72;
      body.material = suitMat;
      body.isPickable = true;

      const head = MeshBuilder.CreateSphere(`enemyHead_${i}`, { diameter: 0.28, segments: 16 }, scene);
      head.parent = root;
      head.position.y = 1.58;
      head.material = suitMat;
      head.isPickable = true;

      this.bots.push({ id: i, root, hp: 100 });
    }
  }

  public damageMesh(meshName: string, dmg: number): { hit: boolean; eliminated: boolean; pos?: Vector3 } {
    const isHead = meshName.startsWith('enemyHead_');
    const isBody = meshName.startsWith('enemyBody_');
    if (!isHead && !isBody) return { hit: false, eliminated: false };

    const id = Number(meshName.split('_')[1]);
    const idx = this.bots.findIndex((b) => b.id === id);
    if (idx < 0) return { hit: false, eliminated: false };

    const bot = this.bots.at(idx)!;
    bot.hp -= isHead ? dmg * 2.2 : dmg;
    const pos = bot.root.position.clone();

    if (bot.hp <= 0) {
      bot.root.dispose();
      this.bots.splice(idx, 1);
      return { hit: true, eliminated: true, pos };
    }
    return { hit: true, eliminated: false, pos };
  }

  public update(dt: number, playerPos: Vector3, onPlayerHit: (dmg: number) => void): void {
    for (const b of this.bots) {
      const dist = Vector3.Distance(b.root.position, playerPos);
      if (dist < 65 && dist > 6) {
        const dir = playerPos.subtract(b.root.position);
        dir.y = 0;
        dir.normalize();
        b.root.position.addInPlace(dir.scale(3.4 * dt));
        b.root.position.y = Math.max(0.4, this.world.getHeightAt(b.root.position.x, b.root.position.z));
        if (Math.random() < dt * 0.45) onPlayerHit(6);
      }
    }
  }
}

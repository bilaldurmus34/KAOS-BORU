import {
  BoundingInfo,
  Color3,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  Vector3
} from '@babylonjs/core';
import { GameConfig } from '../core/GameConfig';
import { HighDetailPbrTextures } from '../core/HighDetailPbrTextures';

export interface RegionInfo {
  city: string;
  district: string;
  x: number;
  z: number;
  isMilitary?: boolean;
}

export const MARMARA_REGIONS: RegionInfo[] = [
  { city: 'İstanbul', district: 'Sultanahmet', x: -1820, z: -160 },
  { city: 'İstanbul', district: 'Taksim', x: -1780, z: 180 },
  { city: 'İstanbul', district: 'Maslak', x: -1740, z: 480 },
  { city: 'İstanbul', district: 'Kadıköy', x: -1580, z: -180 },
  { city: 'İstanbul', district: 'Üsküdar', x: -1560, z: 160 },
  { city: 'Kocaeli', district: 'Gebze', x: -950, z: -60 },
  { city: 'Kocaeli', district: 'İzmit', x: -320, z: -40 },
  { city: 'Kocaeli', district: 'Kartepe Üssü', x: -180, z: 360, isMilitary: true },
  { city: 'Sakarya', district: 'Sapanca', x: 240, z: -120 },
  { city: 'Sakarya', district: 'Adapazarı', x: 680, z: -80 },
  { city: 'Düzce', district: 'Düzce Merkez Üs', x: 1480, z: 60, isMilitary: true }
];

export class MarmaraWorld {
  private readonly chunks = new Map<string, Mesh>();
  private readonly terrainMat: PBRMaterial;
  public readonly buildingBounds: BoundingInfo[] = [];

  constructor(private readonly scene: Scene) {
    this.terrainMat = HighDetailPbrTextures.createTerrainMaterial(scene);
    this.buildWaterAndBridges();
  }

  public getHeightAt(x: number, z: number): number {
    // İstanbul Boğazı su kanalı (-1695 ile -1615 arası)
    if (x > -1695 && x < -1615) return -3.8;
    // İzmit Körfezi ve Sapanca Gölü
    if (x > -880 && x < -340 && z < -220) return -3.2;
    if (Math.hypot(x - 240, z + 260) < 130) return -2.6;

    const hills =
      Math.sin(x * 0.0028) * Math.cos(z * 0.0032) * 18 +
      Math.sin(x * 0.007 + z * 0.005) * 6;
    const mountainBoost = x > -250 && z > 220 ? (z - 220) * 0.14 : 0;
    return Math.max(0.4, 2.2 + hills + mountainBoost);
  }

  private buildWaterAndBridges(): void {
    const waterMat = HighDetailPbrTextures.createWaterMaterial(this.scene);
    const sea = MeshBuilder.CreateGround('marmaraSea', { width: 4600, height: 1800 }, this.scene);
    sea.position.y = -0.35;
    sea.material = waterMat;
    sea.isPickable = false;

    const asphaltMat = HighDetailPbrTextures.createAsphaltMaterial(this.scene);
    const towerMat = new PBRMaterial('bridgeTowerPBR', this.scene);
    towerMat.albedoColor = new Color3(0.75, 0.78, 0.82);
    towerMat.metallic = 0.75;
    towerMat.roughness = 0.3;

    // 15 Temmuz Şehitler & FSM Boğaz Köprüleri
    [115, 420].forEach((bz, idx) => {
      const deck = MeshBuilder.CreateBox(`bosphorusDeck_${idx}`, { width: 220, height: 1.1, depth: 15 }, this.scene);
      deck.position.set(-1655, 13.5, bz);
      deck.material = asphaltMat;
      deck.isPickable = false;

      [-1705, -1605].forEach((tx, tIdx) => {
        const pylon = MeshBuilder.CreateBox(`bridgePylon_${idx}_${tIdx}`, { width: 3.2, height: 42, depth: 17 }, this.scene);
        pylon.position.set(tx, 20, bz);
        pylon.material = towerMat;
        pylon.isPickable = false;
      });
    });
  }

  public updateChunks(playerPos: Vector3, viewRadius: number): void {
    const cs = GameConfig.MAP.chunkSize;
    const cx = Math.floor(playerPos.x / cs);
    const cz = Math.floor(playerPos.z / cs);
    const range = Math.ceil(viewRadius / cs);

    for (let dx = -range; dx <= range; dx++) {
      for (let dz = -range; dz <= range; dz++) {
        const gx = cx + dx;
        const gz = cz + dz;
        const key = `${gx}_${gz}`;
        if (this.chunks.has(key)) continue;

        const mesh = this.createChunkMesh(gx, gz, cs);
        this.chunks.set(key, mesh);
      }
    }
  }

  private createChunkMesh(gx: number, gz: number, size: number): Mesh {
    const startX = gx * size;
    const startZ = gz * size;
    const subs = 14;
    const step = size / subs;
    const positions: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];

    for (let z = 0; z <= subs; z++) {
      for (let x = 0; x <= subs; x++) {
        const wx = startX + x * step;
        const wz = startZ + z * step;
        const wy = this.getHeightAt(wx, wz);
        positions.push(wx, wy, wz);
        uvs.push(x / subs, z / subs);
      }
    }

    for (let z = 0; z < subs; z++) {
      for (let x = 0; x < subs; x++) {
        const a = z * (subs + 1) + x;
        const b = a + 1;
        const c = a + subs + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const ground = new Mesh(`chunk_${gx}_${gz}`, this.scene);
    ground.setVerticesData('position', positions);
    ground.setVerticesData('uv', uvs);
    ground.setIndices(indices);
    ground.createNormals(true);
    ground.material = this.terrainMat;
    ground.isPickable = false;
    return ground;
  }

  public getNearestRegion(pos: Vector3): RegionInfo {
    let best = MARMARA_REGIONS.at(0)!;
    let minD = Infinity;
    for (const r of MARMARA_REGIONS) {
      const d = Math.hypot(r.x - pos.x, r.z - pos.z);
      if (d < minD) {
        minD = d;
        best = r;
      }
    }
    return best;
  }
}

import { DynamicTexture, MeshBuilder, Scene, StandardMaterial } from '@babylonjs/core';
import { MARMARA_REGIONS, MarmaraWorld } from './MarmaraWorld';

export class CityBeaconsAndLabels {
  constructor(private readonly scene: Scene, private readonly world: MarmaraWorld) {
    this.buildCitySigns();
  }

  private buildCitySigns(): void {
    MARMARA_REGIONS.forEach((reg, idx) => {
      const sy = Math.max(2, this.world.getHeightAt(reg.x, reg.z));

      const tex = new DynamicTexture(`citySignTex_${idx}`, { width: 512, height: 128 }, this.scene, false);
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(10, 18, 32, 0.88)';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 504, 120);

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(reg.city.toUpperCase(), 24, 54);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(reg.district, 24, 102);
      tex.update();

      const mat = new StandardMaterial(`citySignMat_${idx}`, this.scene);
      mat.emissiveTexture = tex;
      mat.disableLighting = true;
      mat.backFaceCulling = false;

      const board = MeshBuilder.CreatePlane(`cityBoard_${idx}`, { width: 46, height: 11.5 }, this.scene);
      board.position.set(reg.x, sy + 52, reg.z);
      board.billboardMode = 2;
      board.material = mat;
      board.isPickable = false;
    });
  }
}

import { Color3, DynamicTexture, PBRMaterial, Scene, Texture } from '@babylonjs/core';

export class HighDetailPbrTextures {
  public static createTerrainMaterial(scene: Scene): PBRMaterial {
    const mat = new PBRMaterial('kbTerrainPBR', scene);
    const albedo = new DynamicTexture('kbGrassAlb', { width: 512, height: 512 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    const bump = new DynamicTexture('kbGrassBmp', { width: 512, height: 512 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);

    albedo.anisotropicFilteringLevel = 16;
    bump.anisotropicFilteringLevel = 16;

    const aCtx = albedo.getContext();
    const bCtx = bump.getContext();
    aCtx.fillStyle = '#2d4720';
    aCtx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6500; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      aCtx.fillStyle = i % 3 === 0 ? '#223618' : i % 3 === 1 ? '#3c5b2a' : '#4a5031';
      aCtx.fillRect(x, y, 2, 5);
      bCtx.fillStyle = i % 2 === 0 ? '#a6a6a6' : '#5a5a5a';
      bCtx.fillRect(x, y, 2, 4);
    }

    albedo.uScale = 45;
    albedo.vScale = 45;
    bump.uScale = 45;
    bump.vScale = 45;
    albedo.update();
    bump.update();

    mat.albedoTexture = albedo;
    mat.bumpTexture = bump;
    mat.bumpTexture.level = 0.65;
    mat.roughness = 0.88;
    mat.metallic = 0.0;
    return mat;
  }

  public static createAsphaltMaterial(scene: Scene): PBRMaterial {
    const mat = new PBRMaterial('kbAsphaltPBR', scene);
    const tex = new DynamicTexture('kbAsphaltTex', { width: 512, height: 256 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    tex.anisotropicFilteringLevel = 16;
    const ctx = tex.getContext();

    ctx.fillStyle = '#1b1e23';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 10, 512, 5);
    ctx.fillRect(0, 241, 512, 5);

    ctx.fillStyle = '#f8fafc';
    for (let x = 20; x < 490; x += 80) {
      ctx.fillRect(x, 125, 42, 6);
    }
    tex.uScale = 8;
    tex.update();
    mat.albedoTexture = tex;
    mat.roughness = 0.72;
    return mat;
  }

  public static createWaterMaterial(scene: Scene): PBRMaterial {
    const mat = new PBRMaterial('kbWaterPBR', scene);
    mat.albedoColor = new Color3(0.04, 0.25, 0.38);
    mat.roughness = 0.08;
    mat.metallic = 0.82;
    mat.alpha = 0.92;
    return mat;
  }
}

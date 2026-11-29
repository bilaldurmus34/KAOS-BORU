import {
  AbstractMesh,
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PBRMaterial,
  Scene,
  StandardMaterial,
  TransformNode,
  UniversalCamera
} from '@babylonjs/core';
import { WeaponViewModel } from './WeaponViewModel';

export class SoldierModel {
  public readonly root: TransformNode;
  private readonly bodyGroup: TransformNode;
  private readonly leftArm: TransformNode;
  private readonly rightArm: TransformNode;
  private readonly leftLeg: TransformNode;
  private readonly rightLeg: TransformNode;

  public readonly weapons: WeaponViewModel;
  private readonly muzzleFlash: Mesh;
  private walkPhase = 0;
  private recoilKick = 0;

  constructor(private readonly scene: Scene, parentAnchor: TransformNode, onLoaded?: (meshes: AbstractMesh[]) => void) {
    this.root = new TransformNode('kbSoldierRoot', scene);
    this.root.parent = parentAnchor;

    this.bodyGroup = new TransformNode('kbBodyGroup', scene);
    this.bodyGroup.parent = this.root;

    const camoTex = new DynamicTexture('kbCamoTex', { width: 256, height: 256 }, scene, true);
    const ctx = camoTex.getContext();
    ctx.fillStyle = '#2c3d24';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#1b2616' : i % 3 === 1 ? '#455738' : '#585239';
      ctx.beginPath();
      ctx.ellipse((i * 53) % 256, (i * 97) % 256, 18, 11, (i * 0.4) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    camoTex.update();

    const camoMat = new PBRMaterial('kbCamoPBR', scene);
    camoMat.albedoTexture = camoTex;
    camoMat.roughness = 0.78;

    const gearMat = new PBRMaterial('kbGearPBR', scene);
    gearMat.albedoColor = new Color3(0.11, 0.12, 0.11);
    gearMat.roughness = 0.52;

    const skinMat = new PBRMaterial('kbSkinPBR', scene);
    skinMat.albedoColor = new Color3(0.8, 0.6, 0.46);
    skinMat.roughness = 0.62;

    const visorMat = new PBRMaterial('kbVisorPBR', scene);
    visorMat.albedoColor = new Color3(0.05, 0.14, 0.22);
    visorMat.metallic = 0.9;
    visorMat.roughness = 0.12;

    // Pürüzsüz 24-segment anatomik gövde, omuz, kafa ve kask
    const torso = MeshBuilder.CreateCylinder('kbTorso', { diameterTop: 0.45, diameterBottom: 0.34, height: 0.62, tessellation: 24 }, scene);
    torso.parent = this.bodyGroup;
    torso.position.y = 1.16;
    torso.material = camoMat;

    const vest = MeshBuilder.CreateCylinder('kbVest', { diameterTop: 0.49, diameterBottom: 0.42, height: 0.45, tessellation: 24 }, scene);
    vest.parent = this.bodyGroup;
    vest.position.y = 1.21;
    vest.material = gearMat;

    const head = MeshBuilder.CreateSphere('kbHead', { diameter: 0.24, segments: 24 }, scene);
    head.parent = this.bodyGroup;
    head.position.y = 1.63;
    head.material = skinMat;

    const helmet = MeshBuilder.CreateSphere('kbHelmet', { diameter: 0.28, slice: 0.6, segments: 24 }, scene);
    helmet.parent = this.bodyGroup;
    helmet.position.y = 1.66;
    helmet.material = gearMat;

    const goggles = MeshBuilder.CreateBox('kbGoggles', { width: 0.19, height: 0.055, depth: 0.07 }, scene);
    goggles.parent = this.bodyGroup;
    goggles.position.set(0, 1.64, 0.11);
    goggles.material = visorMat;

    this.leftLeg = this.createSmoothLimb('kbLeftLeg', -0.12, 0.86, 0.78, 0.135, camoMat, gearMat);
    this.rightLeg = this.createSmoothLimb('kbRightLeg', 0.12, 0.86, 0.78, 0.135, camoMat, gearMat);
    this.leftArm = this.createSmoothLimb('kbLeftArm', -0.28, 1.4, 0.54, 0.105, camoMat, skinMat);
    this.rightArm = this.createSmoothLimb('kbRightArm', 0.28, 1.4, 0.54, 0.105, camoMat, skinMat);

    this.weapons = new WeaponViewModel(scene);
    this.weapons.root.parent = this.rightArm;
    this.weapons.root.position.set(0, -0.45, 0.28);

    this.muzzleFlash = MeshBuilder.CreateSphere('kbMuzzleFlash', { diameter: 0.22 }, scene);
    this.muzzleFlash.parent = this.weapons.root;
    this.muzzleFlash.position.set(0, 0.015, 0.72);
    const fMat = new StandardMaterial('kbFlashMat', scene);
    fMat.emissiveColor = new Color3(1, 0.74, 0.18);
    this.muzzleFlash.material = fMat;
    this.muzzleFlash.isVisible = false;

    const allMeshes = this.root.getChildMeshes();
    allMeshes.forEach((m) => (m.isPickable = false));
    onLoaded?.(allMeshes);
  }

  private createSmoothLimb(name: string, x: number, y: number, len: number, thick: number, limbMat: PBRMaterial, tipMat: PBRMaterial): TransformNode {
    const pivot = new TransformNode(name, this.scene);
    pivot.parent = this.bodyGroup;
    pivot.position.set(x, y, 0);

    const joint = MeshBuilder.CreateSphere(`${name}Joint`, { diameter: thick * 1.18, segments: 18 }, this.scene);
    joint.parent = pivot;
    joint.material = limbMat;

    const tube = MeshBuilder.CreateCylinder(`${name}Tube`, { diameterTop: thick, diameterBottom: thick * 0.82, height: len, tessellation: 20 }, this.scene);
    tube.parent = pivot;
    tube.position.y = -len / 2;
    tube.material = limbMat;

    const tip = MeshBuilder.CreateBox(`${name}Tip`, { width: thick * 0.96, height: 0.14, depth: thick * 1.45 }, this.scene);
    tip.parent = pivot;
    tip.position.set(0, -len + 0.05, 0.02);
    tip.material = tipMat;
    return pivot;
  }

  public setPerspective(mode: 'FPS' | 'TPS', camera: UniversalCamera): void {
    const isTps = mode === 'TPS';
    this.bodyGroup.getChildMeshes().forEach((m) => (m.isVisible = isTps));
    this.weapons.setFpsArmsVisible(!isTps);

    if (isTps) {
      this.weapons.root.parent = this.rightArm;
      this.weapons.root.position.set(0, -0.45, 0.28);
      this.weapons.root.rotation.set(0, 0, 0);
    } else {
      this.weapons.root.parent = camera;
      this.weapons.root.position.set(0.2, -0.2, 0.48);
      this.weapons.root.rotation.set(0, 0, 0);
    }
    this.muzzleFlash.isVisible = false;
  }

  public triggerFireEffect(): void {
    this.recoilKick = 0.075;
    this.muzzleFlash.isVisible = true;
    setTimeout(() => (this.muzzleFlash.isVisible = false), 45);
  }

  public update(dt: number, speed: number, stanceScaleY: number, isAiming: boolean): void {
    this.root.scaling.y = stanceScaleY;
    this.recoilKick = Math.max(0, this.recoilKick - dt * 0.65);

    if (speed > 0.2) {
      this.walkPhase += dt * speed * 1.8;
      const swing = Math.sin(this.walkPhase) * 0.55;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.6;
      this.rightArm.rotation.x = -0.75 + swing * 0.25;
    } else {
      this.leftLeg.rotation.x *= 0.85;
      this.rightLeg.rotation.x *= 0.85;
      this.leftArm.rotation.x *= 0.85;
      this.rightArm.rotation.x = isAiming ? -1.1 : -0.65;
    }

    if (this.weapons.root.parent !== this.rightArm) {
      const tx = isAiming ? 0.0 : 0.2;
      const ty = isAiming ? -0.13 : -0.2;
      this.weapons.root.position.x += (tx - this.weapons.root.position.x) * Math.min(1, dt * 14);
      this.weapons.root.position.y += (ty - this.weapons.root.position.y) * Math.min(1, dt * 14);
      this.weapons.root.position.z = 0.48 - this.recoilKick;
    }
  }
}

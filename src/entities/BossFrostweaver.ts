import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type FrostState =
  | 'dormant'
  | 'hover'
  | 'prism_telegraph'
  | 'refract_fire'
  | 'cage_telegraph'
  | 'blizzard_telegraph'
  | 'blizzard_active'
  | 'recover';

export class BossFrostweaver extends BaseBoss {
  public id = 'boss_frostweaver';
  public name = '永冬织霜者';

  private state: FrostState = 'dormant';
  private hoverPhase = 0;
  private prisms: Array<{ sprite: Phaser.Physics.Arcade.Image; id: string }> = [];
  private frostZones: Array<{ minX: number; maxX: number; visual: Phaser.GameObjects.Rectangle; timer: number }> = [];
  private shelterPillar: Phaser.GameObjects.Image | null = null;
  private blizzardDir = -1;
  private blizzardTick = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_frostweaver', 2700, 38, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: true,
      bodyW: 60,
      bodyH: 94,
      offsetX: 16,
      offsetY: 10,
      phase2Tint: 0x48cae4,
    });
  }

  protected onActivate(): void {
    this.state = 'hover';
    this.stateTimer = 650;
  }

  protected onRecoverFromStagger(): void {
    this.clearBlizzard();
    this.state = 'hover';
    this.stateTimer = 440;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '绝对零度 · 暴风雪降临';
    this.freezeArenaFloor((this.arenaMinX + this.arenaMaxX) / 2, this.arenaMaxX - this.arenaMinX - 120, 7000);
  }

  protected onUpdateAI(delta: number, playerX: number, playerY: number, player: Player): void {
    this.hoverPhase += delta * 0.0045;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.facing = playerX >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing > 0);

    // Update temporary icy floor zones -> apply slippery physics to player!
    this.frostZones = this.frostZones.filter((fz) => {
      fz.timer -= delta;
      if (player.sprite.x >= fz.minX && player.sprite.x <= fz.maxX && player.sprite.y > 505) {
        player.onIceSurface = true;
      }
      if (fz.timer <= 0) {
        fz.visual.destroy();
        return false;
      }
      return true;
    });

    // Clean destroyed prisms
    this.prisms = this.prisms.filter((p) => p.sprite.active);

    switch (this.state) {
      case 'hover': {
        const ty = 345 + Math.sin(this.hoverPhase) * 24;
        body.setVelocity(0, (ty - this.sprite.y) * 3);
        if (this.stateTimer <= 0) {
          this.pickNextSkill(playerX);
        }
        break;
      }

      case 'prism_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.summonIcePrisms();
          this.state = 'refract_fire';
          this.stateTimer = 1400; // Give player window to smash prisms before laser refracts!
        }
        break;
      }

      case 'refract_fire': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 14);
        if (this.stateTimer <= 0) {
          this.fireRefractingBeams(playerX, playerY);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 780 : 1020;
        }
        break;
      }

      case 'cage_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.dropIcicleCage(playerX);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 760 : 980;
        }
        break;
      }

      case 'blizzard_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.state = 'blizzard_active';
          this.stateTimer = 3200;
          this.blizzardTick = 0;
          audio.playOverdrive();
        }
        break;
      }

      case 'blizzard_active': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 3) * 18);
        this.updateBlizzard(delta, player);
        if (this.stateTimer <= 0) {
          this.clearBlizzard();
          this.state = 'recover';
          this.stateTimer = 920;
        }
        break;
      }

      case 'recover': {
        const ty = 420 + Math.sin(this.hoverPhase) * 14;
        body.setVelocity(0, (ty - this.sprite.y) * 2.5);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.state = 'hover';
          this.stateTimer = this.phase === 2 ? 360 : 520;
        }
        break;
      }
    }
  }

  private pickNextSkill(playerX: number): void {
    const roll = Math.random();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;

    if (this.phase === 2 && roll < 0.34) {
      // Phase 2 Signature: 绝对零度暴风雪 + 冰柱避风！
      this.blizzardDir = Math.random() < 0.5 ? -1 : 1;
      const bossX = this.blizzardDir < 0 ? this.arenaMaxX - 130 : this.arenaMinX + 130;
      this.blinkTo(bossX, 340);
      this.spawnShelterPillar(midX + Phaser.Math.Between(-90, 90));
      this.state = 'blizzard_telegraph';
      this.stateTimer = 1150;
      this.showTelegraph('🌨️ 绝对零度暴风雪 · 躲到冰柱后方！', 'arcane');
    } else if (this.prisms.length === 0 && roll < 0.66) {
      // 冰晶棱镜折射阵
      this.blinkTo(midX, 300);
      this.state = 'prism_telegraph';
      this.stateTimer = 500;
      this.showTelegraph('💎 冰晶棱镜 · 击碎棱镜阻断折射！', 'arcane');
    } else {
      // 冰锥牢笼 + 冰面覆盖
      const tx = playerX > midX ? this.arenaMinX + 150 : this.arenaMaxX - 150;
      this.blinkTo(tx, 340);
      this.state = 'cage_telegraph';
      this.stateTimer = this.phase === 2 ? 480 : 600;
      this.showTelegraph('❄️ 寒霜冰锥牢笼 · 寻找缺口冲刺！', 'red');
    }
  }

  private blinkTo(x: number, y: number): void {
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0x90e0ef, 8);
    this.sprite.setPosition(x, y);
    this.spawnSparkBurst(x, y, 0x48cae4, 8);
    audio.playWave();
  }

  private freezeArenaFloor(centerX: number, width: number, duration: number): void {
    const clampedX = Phaser.Math.Clamp(centerX, this.arenaMinX + width / 2, this.arenaMaxX - width / 2);
    const visual = this.scene.add.rectangle(clampedX, 566, width, 12, 0x90e0ef, 0.55).setDepth(6);
    visual.setStrokeStyle(2, 0xe0fbff, 0.8);
    this.frostZones.push({
      minX: clampedX - width / 2,
      maxX: clampedX + width / 2,
      visual,
      timer: duration,
    });
  }

  private summonIcePrisms(): void {
    audio.playWave();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;
    const positions =
      this.phase === 2
        ? [
            { x: midX - 240, y: 420 },
            { x: midX, y: 455 },
            { x: midX + 240, y: 420 },
          ]
        : [
            { x: midX - 200, y: 440 },
            { x: midX + 200, y: 440 },
          ];

    positions.forEach((pos, idx) => {
      const prism = this.scene.physics.add.image(pos.x, pos.y, 'boss_ice_prism').setDepth(10);
      (prism.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.scene.tweens.add({ targets: prism, y: pos.y - 10, yoyo: true, repeat: -1, duration: 800 });

      const item = {
        id: `prism_${Date.now()}_${idx}`,
        sprite: prism,
        hp: 45,
        maxHp: 45,
        pogoable: true,
        isDestroyed: false,
        onHit: (damage: number) => {
          if (item.isDestroyed) return;
          item.hp -= damage;
          prism.setTintFill(0xffffff);
          this.scene.time.delayedCall(60, () => {
            if (prism.active) prism.clearTint();
          });
          if (item.hp <= 0) {
            item.isDestroyed = true;
            audio.playParry();
            this.spawnSparkBurst(prism.x, prism.y, 0x90e0ef, 14);
            prism.destroy();
          }
        },
      };
      this.registerInteractable(item);
      this.prisms.push({ sprite: prism, id: item.id });

      this.scene.time.delayedCall(4800, () => {
        if (!item.isDestroyed && prism.active) {
          item.isDestroyed = true;
          prism.destroy();
        }
      });
    });
  }

  private fireRefractingBeams(playerX: number, playerY: number): void {
    if (this.prisms.length === 0) {
      // All prisms destroyed! Bonus stagger!
      this.stagger(950);
      return;
    }

    audio.playLightning();
    this.prisms.forEach((p) => {
      if (!p.sprite.active) return;
      // Beam from Boss -> Prism
      const beamLine = this.scene.add
        .line(0, 0, this.sprite.x, this.sprite.y, p.sprite.x, p.sprite.y, 0x90e0ef, 0.95)
        .setOrigin(0)
        .setDepth(14);
      beamLine.setLineWidth(5);
      this.scene.tweens.add({ targets: beamLine, alpha: 0, duration: 300, onComplete: () => beamLine.destroy() });

      // Refracted frost bolts from Prism toward player + spread!
      const baseAng = Math.atan2(playerY - p.sprite.y, playerX - p.sprite.x);
      [-0.35, 0, 0.35].forEach((off) => {
        const ang = baseAng + off;
        const orb = this.enemyBullets.create(p.sprite.x, p.sprite.y, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
        orb.setTint(0x90e0ef).setScale(1.25).setDepth(11).setData('damage', 22).setData('reflected', false);
        const b = orb.body as Phaser.Physics.Arcade.Body;
        b.setAllowGravity(false);
        b.setVelocity(Math.cos(ang) * 340, Math.sin(ang) * 340);
        this.scene.time.delayedCall(2400, () => {
          if (orb.active) orb.destroy();
        });
      });
    });
  }

  private dropIcicleCage(playerX: number): void {
    audio.playBossSlam();
    // Freeze floor where player stands
    this.freezeArenaFloor(playerX, 340, 5200);

    // Drop 7 icicles across arena leaving a deliberate safe gap near player
    const gapIndex = Phaser.Math.Between(2, 4);
    const startX = this.arenaMinX + 80;
    const step = (this.arenaMaxX - this.arenaMinX - 160) / 6;

    for (let i = 0; i < 7; i++) {
      if (i === gapIndex) continue; // Safe gap!
      const ix = startX + i * step;
      const warn = this.scene.add.rectangle(ix, 558, 32, 10, 0x4cc9f0, 0.85).setDepth(7);
      this.scene.tweens.add({
        targets: warn,
        alpha: 0.2,
        yoyo: true,
        repeat: 2,
        duration: 110,
        onComplete: () => {
          warn.destroy();
          if (this.isDead) return;
          const icicle = this.hazards.create(ix, 110, 'boss_icicle') as Phaser.Physics.Arcade.Image;
          icicle.setDepth(11).setData('damage', 26);
          const b = icicle.body as Phaser.Physics.Arcade.Body;
          b.setAllowGravity(false);
          b.setVelocityY(520);
          this.scene.time.delayedCall(1050, () => {
            if (icicle.active) icicle.destroy();
          });
        },
      });
    }
  }

  private spawnShelterPillar(x: number): void {
    this.clearBlizzard();
    this.shelterPillar = this.scene.add.image(x, 518, 'boss_ice_pillar').setDepth(8);
    this.spawnSparkBurst(x, 518, 0xe0fbff, 12);
  }

  private updateBlizzard(delta: number, player: Player): void {
    // Visual snow streaks
    if (Math.random() < 0.45) {
      const sx = this.blizzardDir < 0 ? this.arenaMaxX : this.arenaMinX;
      const sy = Phaser.Math.Between(260, 560);
      const flake = this.scene.add.rectangle(sx, sy, 26, 3, 0xe0fbff, 0.75).setDepth(14);
      this.scene.tweens.add({
        targets: flake,
        x: sx + this.blizzardDir * 850,
        y: sy + 40,
        alpha: 0,
        duration: 550,
        onComplete: () => flake.destroy(),
      });
    }

    // Check if player is sheltered behind the Ice Pillar!
    let sheltered = false;
    if (this.shelterPillar && this.shelterPillar.active) {
      const px = this.shelterPillar.x;
      // Sheltered if on the downwind side within 75px and grounded-ish
      if (this.blizzardDir < 0 && player.sprite.x < px && player.sprite.x > px - 85 && player.sprite.y > 460) {
        sheltered = true;
      } else if (this.blizzardDir > 0 && player.sprite.x > px && player.sprite.x < px + 85 && player.sprite.y > 460) {
        sheltered = true;
      }
    }

    if (!sheltered) {
      const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
      pBody.setVelocityX(pBody.velocity.x + this.blizzardDir * 28);
      this.blizzardTick += delta;
      if (this.blizzardTick >= 680) {
        this.blizzardTick = 0;
        player.takeDamage(12, this.sprite.x, false);
      }
    }
  }

  private clearBlizzard(): void {
    if (this.shelterPillar) {
      this.spawnSparkBurst(this.shelterPillar.x, this.shelterPillar.y, 0x90e0ef, 10);
      this.shelterPillar.destroy();
      this.shelterPillar = null;
    }
  }

  protected onCleanupExtra(): void {
    this.clearBlizzard();
    this.frostZones.forEach((fz) => fz.visual.destroy());
    this.frostZones = [];
    this.prisms = [];
  }
}

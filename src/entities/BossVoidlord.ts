import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type VoidState =
  | 'dormant'
  | 'hover'
  | 'blackhole_telegraph'
  | 'ambush_vanish'
  | 'ambush_lunge'
  | 'portal_beams_telegraph'
  | 'recover';

export class BossVoidlord extends BaseBoss {
  public id = 'boss_voidlord';
  public name = '虚空吞噬者';

  private state: VoidState = 'dormant';
  private hoverPhase = 0;
  private afterimageAccum = 0;
  private blackhole: { x: number; y: number; visual: Phaser.GameObjects.Image; timer: number; shootAccum: number } | null = null;
  private zeroGTimer = 0;
  private zeroGCooldown = 4000;
  private ambushTargetX = 0;
  private ambushTargetY = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_voidlord', 3200, 42, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: true,
      bodyW: 66,
      bodyH: 96,
      offsetX: 15,
      offsetY: 10,
      phase2Tint: 0x9d4edd,
    });
  }

  protected onActivate(): void {
    this.state = 'hover';
    this.stateTimer = 650;
  }

  protected onRecoverFromStagger(): void {
    this.sprite.setVisible(true);
    this.sprite.setAlpha(1);
    this.state = 'hover';
    this.stateTimer = 440;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '空间塌缩 · 失重空战';
    this.zeroGTimer = 5500;
  }

  protected onUpdateAI(delta: number, playerX: number, playerY: number, player: Player): void {
    this.hoverPhase += delta * 0.005;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.facing = playerX >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing > 0);

    // Phase 2: Periodic Low Gravity Zero-G Arena!
    if (this.phase === 2) {
      if (this.zeroGTimer > 0) {
        this.zeroGTimer -= delta;
        player.inLowGravity = true;
        if (Math.random() < 0.18) {
          const rx = Phaser.Math.Between(this.arenaMinX + 40, this.arenaMaxX - 40);
          const p = this.scene.add.image(rx, 560, 'spark').setTint(0x9d4edd).setAlpha(0.55).setDepth(5);
          this.scene.tweens.add({ targets: p, y: 240, alpha: 0, duration: 1100, onComplete: () => p.destroy() });
        }
        if (this.zeroGTimer <= 0) {
          this.zeroGCooldown = 6500;
        }
      } else {
        this.zeroGCooldown -= delta;
        if (this.zeroGCooldown <= 0) {
          this.zeroGTimer = 5200;
          audio.playWave();
        }
      }
    }

    // Active Black Hole pulls player + fires spiral void orbs!
    if (this.blackhole) {
      this.blackhole.timer -= delta;
      this.blackhole.visual.angle += delta * 0.35;
      const dx = this.blackhole.x - player.sprite.x;
      const dy = this.blackhole.y - player.sprite.y;
      const dist = Math.max(40, Math.hypot(dx, dy));
      if (dist < 420) {
        const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
        const pull = 24;
        pBody.setVelocity(pBody.velocity.x + (dx / dist) * pull, pBody.velocity.y + (dy / dist) * pull * 0.45);
      }

      this.blackhole.shootAccum += delta;
      if (this.blackhole.shootAccum >= 520) {
        this.blackhole.shootAccum = 0;
        const baseA = this.animTime * 0.004;
        for (let k = 0; k < 3; k++) {
          const a = baseA + (k * Math.PI * 2) / 3;
          const orb = this.enemyBullets.create(this.blackhole.x, this.blackhole.y, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
          orb.setTint(0xb5179e).setScale(1.2).setDepth(11).setData('damage', 22).setData('reflected', false);
          const b = orb.body as Phaser.Physics.Arcade.Body;
          b.setAllowGravity(false);
          b.setVelocity(Math.cos(a) * 250, Math.sin(a) * 250);
          this.scene.time.delayedCall(2200, () => {
            if (orb.active) orb.destroy();
          });
        }
      }

      if (this.blackhole.timer <= 0) {
        audio.playExplosion();
        this.spawnSparkBurst(this.blackhole.x, this.blackhole.y, 0x9d4edd, 20);
        this.blackhole.visual.destroy();
        this.blackhole = null;
      }
    }

    switch (this.state) {
      case 'hover': {
        const ty = 340 + Math.sin(this.hoverPhase) * 28;
        body.setVelocity(0, (ty - this.sprite.y) * 3);
        if (this.stateTimer <= 0) {
          this.pickNextSkill(playerX, playerY);
        }
        break;
      }

      case 'blackhole_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.spawnBlackHole();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 780 : 1020;
        }
        break;
      }

      case 'ambush_vanish': {
        body.setVelocity(0, 0);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.sprite.setVisible(true);
          this.sprite.setAlpha(1);
          this.state = 'ambush_lunge';
          this.stateTimer = 520;
          this.canParryContact = true;
          audio.playDash();
          const ang = Math.atan2(this.ambushTargetY - this.sprite.y, this.ambushTargetX - this.sprite.x);
          const spd = this.phase === 2 ? 640 : 540;
          body.setVelocity(Math.cos(ang) * spd, Math.sin(ang) * spd);
        }
        break;
      }

      case 'ambush_lunge': {
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 50) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(0xb5179e, 0.5, 220);
        }
        if (
          this.stateTimer <= 0 ||
          this.sprite.x <= this.arenaMinX + 55 ||
          this.sprite.x >= this.arenaMaxX - 55 ||
          this.sprite.y >= 520
        ) {
          body.setVelocity(0, 0);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 760 : 980;
        }
        break;
      }

      case 'portal_beams_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 16);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.firePortalCrossBeams();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 820 : 1050;
        }
        break;
      }

      case 'recover': {
        const ty = 410 + Math.sin(this.hoverPhase) * 16;
        body.setVelocity(0, (ty - this.sprite.y) * 2.5);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.state = 'hover';
          this.stateTimer = this.phase === 2 ? 320 : 480;
        }
        break;
      }
    }
  }

  private pickNextSkill(playerX: number, playerY: number): void {
    const roll = Math.random();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;

    if (!this.blackhole && roll < 0.34) {
      // 虚空黑洞引力奇点
      this.sprite.setPosition(midX, 300);
      this.state = 'blackhole_telegraph';
      this.stateTimer = 560;
      this.showTelegraph('🌀 虚空黑洞 · 抵抗引力脱离中心！', 'arcane');
    } else if (roll < 0.68) {
      // 裂隙穿梭突袭（开 3 个裂隙，从亮金色的真裂隙扑出，可弹反！）
      this.startRiftAmbush(playerX, playerY);
    } else {
      // 对射裂隙激光
      this.state = 'portal_beams_telegraph';
      this.stateTimer = this.phase === 2 ? 480 : 600;
      this.showTelegraph('⚡ 虚空裂隙对射 · 注意激光高度！', 'red');
    }
  }

  private spawnBlackHole(): void {
    audio.playOverdrive();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;
    const visual = this.scene.add.image(midX, 415, 'boss_blackhole').setScale(1.3).setDepth(8);
    this.blackhole = { x: midX, y: 415, visual, timer: 3800, shootAccum: 0 };
  }

  private startRiftAmbush(playerX: number, playerY: number): void {
    audio.playWave();
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0x9d4edd, 12);
    this.sprite.setVisible(false);
    this.ambushTargetX = playerX;
    this.ambushTargetY = Math.min(510, playerY);

    const spots = [
      { x: Phaser.Math.Clamp(playerX - 240, this.arenaMinX + 80, this.arenaMaxX - 80), y: 420 },
      { x: Phaser.Math.Clamp(playerX + 240, this.arenaMinX + 80, this.arenaMaxX - 80), y: 420 },
      { x: Phaser.Math.Clamp(playerX, this.arenaMinX + 120, this.arenaMaxX - 120), y: 270 },
    ];
    const realIdx = Phaser.Math.Between(0, spots.length - 1);
    const realSpot = spots[realIdx];
    this.sprite.setPosition(realSpot.x, realSpot.y);

    spots.forEach((pt, i) => {
      const rift = this.scene.add.image(pt.x, pt.y, 'boss_void_rift').setDepth(10);
      if (i === realIdx) {
        rift.setTint(0xffd166).setScale(1.2);
      } else {
        rift.setAlpha(0.65);
      }
      this.scene.tweens.add({
        targets: rift,
        scaleX: 0.2,
        alpha: 0,
        delay: 780,
        duration: 240,
        onComplete: () => rift.destroy(),
      });
    });

    this.state = 'ambush_vanish';
    this.stateTimer = this.phase === 2 ? 660 : 800;
    this.showTelegraph('⚡ 金色裂隙突袭 · 按 S 弹反！', 'gold');
  }

  private firePortalCrossBeams(): void {
    const heights = this.phase === 2 ? [510, 420, 325] : [510, 395];
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;
    const width = this.arenaMaxX - this.arenaMinX - 80;

    heights.forEach((hy, idx) => {
      this.scene.time.delayedCall(idx * 260, () => {
        if (this.isDead) return;
        const leftPortal = this.scene.add.image(this.arenaMinX + 55, hy, 'boss_void_rift').setDepth(10).setScale(0.8);
        const rightPortal = this.scene.add.image(this.arenaMaxX - 55, hy, 'boss_void_rift').setDepth(10).setScale(0.8);
        const warn = this.scene.add.rectangle(midX, hy, width, 8, 0xb5179e, 0.55).setDepth(7);

        this.scene.time.delayedCall(420, () => {
          warn.destroy();
          if (this.isDead) {
            leftPortal.destroy();
            rightPortal.destroy();
            return;
          }
          audio.playLightning();
          const beam = this.hazards.create(midX, hy, 'boss_hbeam') as Phaser.Physics.Arcade.Image;
          beam.setDisplaySize(width, 24).setTint(0xb5179e).setDepth(11).setData('damage', 28);
          const b = beam.body as Phaser.Physics.Arcade.Body;
          b.setAllowGravity(false);
          b.setSize(width, 16);
          this.scene.tweens.add({
            targets: [beam, leftPortal, rightPortal],
            alpha: 0,
            duration: 360,
            onComplete: () => {
              if (beam.active) beam.destroy();
              leftPortal.destroy();
              rightPortal.destroy();
            },
          });
        });
      });
    });
  }

  protected onCleanupExtra(): void {
    if (this.blackhole) {
      this.blackhole.visual.destroy();
      this.blackhole = null;
    }
  }
}

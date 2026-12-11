import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type ChronoState =
  | 'dormant'
  | 'hover'
  | 'rewind_telegraph'
  | 'gear_telegraph'
  | 'blink_slash_telegraph'
  | 'blink_slash_dash'
  | 'beam_telegraph'
  | 'recover';

export class BossChronomancer extends BaseBoss {
  public id = 'boss_chronomancer';
  public name = '失序时计师';

  private state: ChronoState = 'dormant';
  private hoverPhase = 0;
  private afterimageAccum = 0;
  private slowField: { x: number; y: number; radius: number; visual: Phaser.GameObjects.Arc; timer: number } | null = null;
  private slowFieldCooldown = 4000;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_chronomancer', 1050, 28, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: true,
      bodyW: 54,
      bodyH: 86,
      offsetX: 15,
      offsetY: 10,
      phase2Tint: 0xc77dff,
    });
  }

  protected onActivate(): void {
    this.state = 'hover';
    this.stateTimer = 700;
  }

  protected onRecoverFromStagger(): void {
    this.state = 'hover';
    this.stateTimer = 420;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '时序过载 · 时间逆流';
    this.slowFieldCooldown = 1200;
  }

  protected onUpdateAI(delta: number, playerX: number, _playerY: number, player: Player): void {
    this.hoverPhase += delta * 0.005;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.facing = playerX >= this.sprite.x ? 1 : -1;
    this.sprite.setFlipX(this.facing > 0);

    // Phase 2: Periodic Time Dilation Dome that slows player inside it
    if (this.phase === 2) {
      if (this.slowField) {
        this.slowField.timer -= delta;
        this.slowField.visual.setScale(1 + Math.sin(this.animTime * 0.008) * 0.04);
        const d = Phaser.Math.Distance.Between(player.sprite.x, player.sprite.y, this.slowField.x, this.slowField.y);
        if (d < this.slowField.radius) {
          const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
          pBody.setVelocityX(pBody.velocity.x * 0.86);
        }
        if (this.slowField.timer <= 0) {
          this.slowField.visual.destroy();
          this.slowField = null;
          this.slowFieldCooldown = 6200;
        }
      } else {
        this.slowFieldCooldown -= delta;
        if (this.slowFieldCooldown <= 0) {
          this.spawnSlowField(Phaser.Math.Clamp(playerX, this.arenaMinX + 160, this.arenaMaxX - 160));
        }
      }
    }

    switch (this.state) {
      case 'hover': {
        const targetY = 385 + Math.sin(this.hoverPhase) * 26;
        body.setVelocity(0, (targetY - this.sprite.y) * 3);
        if (this.stateTimer <= 0) {
          this.pickNextSkill(playerX);
        }
        break;
      }

      case 'rewind_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 18);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.fireRewindFan(playerX);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 850 : 1080;
        }
        break;
      }

      case 'gear_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 18);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.deployClockworkGears(playerX);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 800 : 1000;
        }
        break;
      }

      case 'beam_telegraph': {
        body.setVelocity(0, Math.sin(this.hoverPhase * 2) * 18);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.summonClockHandBeams(playerX);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 880 : 1120;
        }
        break;
      }

      case 'blink_slash_telegraph': {
        body.setVelocity(0, (500 - this.sprite.y) * 5);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'blink_slash_dash';
          this.stateTimer = 580;
          const speed = this.phase === 2 ? 580 : 490;
          body.setVelocity(this.facing * speed, 0);
          audio.playDash();
        }
        break;
      }

      case 'blink_slash_dash': {
        const speed = this.phase === 2 ? 580 : 490;
        body.setVelocity(this.facing * speed, 0);
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 65) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(0x52e5ff, 0.45, 220);
        }
        if (
          this.stateTimer <= 0 ||
          this.sprite.x <= this.arenaMinX + 60 ||
          this.sprite.x >= this.arenaMaxX - 60
        ) {
          body.setVelocity(0, 0);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 780 : 1020;
        }
        break;
      }

      case 'recover': {
        const targetY = 460 + Math.sin(this.hoverPhase) * 14;
        body.setVelocity(0, (targetY - this.sprite.y) * 2.5);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.canParryContact = true;
          this.state = 'hover';
          this.stateTimer = this.phase === 2 ? 340 : 500;
        }
        break;
      }
    }
  }

  private pickNextSkill(playerX: number): void {
    const roll = Math.random();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;

    if (roll < 0.28) {
      // 回溯弹幕：飞出后悬停并倒带收回！
      const tx = playerX > midX ? this.arenaMinX + 140 : this.arenaMaxX - 140;
      this.teleportTo(tx, 345);
      this.state = 'rewind_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 580;
      this.showTelegraph('⏳ 回溯弹幕 · 会倒带飞回！', 'arcane');
    } else if (roll < 0.56) {
      // 部署可击碎时间齿轮
      this.teleportTo(midX + Phaser.Math.Between(-150, 150), 310);
      this.state = 'gear_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 580;
      this.showTelegraph('⚙️ 时间齿轮 · 斩碎可破阵！', 'arcane');
    } else if (roll < 0.78) {
      // 节拍指针光柱
      this.teleportTo(midX + Phaser.Math.Between(-120, 120), 295);
      this.state = 'beam_telegraph';
      this.stateTimer = this.phase === 2 ? 460 : 560;
      this.showTelegraph('⚡ 指针节拍光柱 · 连续躲避！', 'red');
    } else {
      // 瞬移低空穿梭斩（金光可弹反！）
      const fromLeft = playerX > midX;
      const tx = fromLeft ? this.arenaMinX + 95 : this.arenaMaxX - 95;
      this.teleportTo(tx, 500);
      this.facing = fromLeft ? 1 : -1;
      this.state = 'blink_slash_telegraph';
      this.stateTimer = this.phase === 2 ? 500 : 640;
      this.showTelegraph('⚡ 金光穿梭斩 · 按 S 弹反！', 'gold');
      this.showGroundZone(midX, this.arenaMaxX - this.arenaMinX - 120, 0xffd166);
    }
  }

  private teleportTo(x: number, y: number): void {
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0x52e5ff, 8);
    this.sprite.setPosition(x, y);
    this.spawnSparkBurst(x, y, 0xc77dff, 8);
    audio.playWave();
  }

  private fireRewindFan(playerX: number): void {
    audio.playWave();
    const count = this.phase === 2 ? 7 : 5;
    const baseAngle = Math.atan2(520 - this.sprite.y, playerX - this.sprite.x);
    const spread = this.phase === 2 ? 1.05 : 0.78;
    const originX = this.sprite.x;
    const originY = this.sprite.y;
    const orbs: Phaser.Physics.Arcade.Image[] = [];

    for (let i = 0; i < count; i++) {
      const ratio = i / (count - 1) - 0.5;
      const angle = baseAngle + ratio * spread;
      const orb = this.enemyBullets.create(originX, originY, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
      orb.setScale(1.3).setTint(0x52e5ff).setDepth(11).setData('damage', 22).setData('reflected', false);
      const b = orb.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      const speed = this.phase === 2 ? 320 : 275;
      b.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      orbs.push(orb);
    }

    // Freeze mid-air after 750ms, then REWIND back!
    this.scene.time.delayedCall(750, () => {
      if (this.isDead) return;
      audio.playParry();
      orbs.forEach((orb) => {
        if (!orb.active || orb.getData('reflected')) return;
        const b = orb.body as Phaser.Physics.Arcade.Body;
        b.setVelocity(0, 0);
        orb.setTint(0xc77dff);
      });

      this.scene.time.delayedCall(340, () => {
        if (this.isDead) return;
        orbs.forEach((orb) => {
          if (!orb.active || orb.getData('reflected')) return;
          const angBack = Math.atan2(this.sprite.y - orb.y, this.sprite.x - orb.x);
          const b = orb.body as Phaser.Physics.Arcade.Body;
          b.setVelocity(Math.cos(angBack) * 360, Math.sin(angBack) * 360);
        });
        this.scene.time.delayedCall(1400, () => {
          orbs.forEach((orb) => {
            if (orb.active && !orb.getData('reflected')) orb.destroy();
          });
        });
      });
    });
  }

  private deployClockworkGears(playerX: number): void {
    const count = this.phase === 2 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const gx = Phaser.Math.Clamp(
        playerX + (i - (count - 1) / 2) * 210 + Phaser.Math.Between(-30, 30),
        this.arenaMinX + 90,
        this.arenaMaxX - 90
      );
      const gy = Phaser.Math.Between(360, 480);
      const gear = this.scene.physics.add.image(gx, gy, 'boss_gear').setDepth(10);
      (gear.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);

      this.scene.tweens.add({
        targets: gear,
        angle: 360,
        repeat: -1,
        duration: 1400,
      });

      const item = {
        id: `gear_${Date.now()}_${i}`,
        sprite: gear,
        hp: 40,
        maxHp: 40,
        pogoable: true,
        isDestroyed: false,
        onHit: (damage: number) => {
          if (item.isDestroyed) return;
          item.hp -= damage;
          gear.setTintFill(0xffffff);
          this.scene.time.delayedCall(60, () => {
            if (gear.active) gear.clearTint();
          });
          if (item.hp <= 0) {
            item.isDestroyed = true;
            audio.playExplosion();
            this.spawnSparkBurst(gear.x, gear.y, 0xffe066, 14);
            gear.destroy();
          }
        },
      };
      this.registerInteractable(item);

      // Gear fires 2 pulses if not destroyed
      [950, 2100].forEach((delay) => {
        this.scene.time.delayedCall(delay, () => {
          if (item.isDestroyed || !gear.active || this.isDead) return;
          audio.playWave();
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2 + (delay > 1500 ? Math.PI / 4 : 0);
            const orb = this.enemyBullets.create(gear.x, gear.y, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
            orb.setTint(0xffbe0b).setDepth(11).setData('damage', 18).setData('reflected', false);
            const b = orb.body as Phaser.Physics.Arcade.Body;
            b.setAllowGravity(false);
            b.setVelocity(Math.cos(a) * 260, Math.sin(a) * 260);
            this.scene.time.delayedCall(2000, () => {
              if (orb.active) orb.destroy();
            });
          }
        });
      });

      this.scene.time.delayedCall(3400, () => {
        if (!item.isDestroyed && gear.active) {
          item.isDestroyed = true;
          gear.destroy();
        }
      });
    }
  }

  private summonClockHandBeams(playerX: number): void {
    // Sequential rhythmic beams (tick... tick... tick...)
    const count = this.phase === 2 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      this.scene.time.delayedCall(i * 220, () => {
        if (this.isDead || this.isStaggered) return;
        const tx =
          i === 0
            ? Phaser.Math.Clamp(playerX, this.arenaMinX + 70, this.arenaMaxX - 70)
            : Phaser.Math.Between(this.arenaMinX + 80, this.arenaMaxX - 80);
        const marker = this.scene.add.rectangle(tx, 558, 46, 10, 0x52e5ff, 0.85).setDepth(7);
        const guide = this.scene.add.rectangle(tx, 380, 4, 360, 0x52e5ff, 0.25).setDepth(6);
        this.scene.tweens.add({
          targets: [marker, guide],
          alpha: 0.15,
          yoyo: true,
          repeat: 2,
          duration: 110,
          onComplete: () => {
            marker.destroy();
            guide.destroy();
            if (this.isDead) return;
            audio.playBossSlam();
            this.scene.cameras.main.shake(100, 0.006);
            const beam = this.hazards.create(tx, 380, 'chrono_beam') as Phaser.Physics.Arcade.Image;
            beam.setDepth(11).setData('damage', 26);
            (beam.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
            this.scene.tweens.add({
              targets: beam,
              alpha: 0,
              scaleX: 0.3,
              duration: 320,
              onComplete: () => {
                if (beam.active) beam.destroy();
              },
            });
          },
        });
      });
    }
  }

  private spawnSlowField(cx: number): void {
    const visual = this.scene.add.circle(cx, 500, 145, 0x52e5ff, 0.12).setDepth(5);
    visual.setStrokeStyle(3, 0x52e5ff, 0.65);
    this.slowField = { x: cx, y: 500, radius: 145, visual, timer: 4200 };
    audio.playWave();
  }

  protected onCleanupExtra(): void {
    if (this.slowField) {
      this.slowField.visual.destroy();
      this.slowField = null;
    }
  }
}

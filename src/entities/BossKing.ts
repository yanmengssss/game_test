import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type KingState =
  | 'dormant'
  | 'idle'
  | 'combo_windup'
  | 'combo_lunge'
  | 'iaijutsu_telegraph'
  | 'iaijutsu_dash'
  | 'rising_telegraph'
  | 'rising_air'
  | 'backstep'
  | 'recover';

export class BossKing extends BaseBoss {
  public id = 'boss_king';
  public name = '熄灭之王';

  private state: KingState = 'dormant';
  private comboStep = 0;
  private afterimageAccum = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    hazards: Phaser.Physics.Arcade.Group,
    enemyBullets: Phaser.Physics.Arcade.Group
  ) {
    super(scene, x, y, 'boss_king', 2250, 38, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: false,
      bodyW: 66,
      bodyH: 102,
      offsetX: 20,
      offsetY: 16,
      phase2Tint: 0xff2a44,
    });
  }

  protected onActivate(): void {
    this.state = 'idle';
    this.stateTimer = 600;
  }

  protected onRecoverFromStagger(): void {
    this.state = 'idle';
    this.stateTimer = 380;
  }

  protected onEnterPhase2(): void {
    this.customPhaseLabel = '王者余晖 · 幻影剑舞';
    this.state = 'backstep';
    this.stateTimer = 320;
  }

  protected onUpdateAI(delta: number, playerX: number, _playerY: number, _player: Player): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.sprite.x;
    const dist = Math.abs(dx);
    const speedMult = this.phase === 2 ? 1.22 : 1;

    switch (this.state) {
      case 'idle': {
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing > 0);
        body.setVelocityX(dist > 220 ? this.facing * 200 * speedMult : 0);
        if (this.stateTimer <= 0) {
          this.pickNextSkill(dist);
        }
        break;
      }

      case 'backstep': {
        body.setVelocityX(-this.facing * 380);
        this.spawnAfterimage(0xff2a44, 0.35, 180);
        if (this.stateTimer <= 0) {
          body.setVelocityX(0);
          this.facing = dx >= 0 ? 1 : -1;
          this.sprite.setFlipX(this.facing > 0);
          // Immediately follow backstep with Iaijutsu!
          this.startIaijutsu();
        }
        break;
      }

      case 'combo_windup': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'combo_lunge';
          const isFinal = this.comboStep === 2;
          this.stateTimer = isFinal ? 260 : 180;
          body.setVelocityX(this.facing * (isFinal ? 480 : 340) * speedMult);
          this.spawnSwordArc(this.sprite.x + this.facing * 52, this.sprite.y, this.facing, isFinal);
          if (this.phase === 2) {
            this.spawnPhantomSlash(this.sprite.x, this.sprite.y, this.facing, isFinal);
          }
        }
        break;
      }

      case 'combo_lunge': {
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 55) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(0xffbe0b, 0.42, 180);
        }
        if (this.stateTimer <= 0) {
          body.setVelocityX(0);
          this.comboStep++;
          if (this.comboStep < 3) {
            this.facing = dx >= 0 ? 1 : -1;
            this.sprite.setFlipX(this.facing > 0);
            this.state = 'combo_windup';
            // Fast-fast-SLOW rhythm! Final hit is Gold Parryable!
            const isFinal = this.comboStep === 2;
            this.stateTimer = isFinal ? (this.phase === 2 ? 460 : 560) : 220;
            if (isFinal) {
              this.showTelegraph('⚡ 金光重斩 · 按 S 拼刀弹反！', 'gold');
            } else {
              this.showTelegraph('! 连斩 !', 'arcane');
            }
          } else {
            this.state = 'recover';
            this.stateTimer = this.phase === 2 ? 680 : 880;
          }
        }
        break;
      }

      case 'iaijutsu_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.state = 'iaijutsu_dash';
          this.stateTimer = 460;
          this.canParryContact = false; // Red unblockable!
          audio.playDash();
          const startX = this.sprite.x;
          body.setVelocityX(this.facing * 720 * speedMult);
          // Delayed crimson blade wake along path
          this.scene.time.delayedCall(260, () => {
            if (this.isDead) return;
            this.spawnIaijutsuTrail(startX, this.sprite.x, this.sprite.y);
          });
          if (this.phase === 2) {
            this.spawnPhantomDash(startX, this.sprite.y, this.facing);
          }
        }
        break;
      }

      case 'iaijutsu_dash': {
        body.setVelocityX(this.facing * 720 * speedMult);
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 45) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(0xff2a44, 0.55, 240);
        }
        if (
          this.stateTimer <= 0 ||
          this.sprite.x <= this.arenaMinX + 55 ||
          this.sprite.x >= this.arenaMaxX - 55
        ) {
          body.setVelocityX(0);
          this.canParryContact = true;
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 720 : 940;
        }
        break;
      }

      case 'rising_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.warningText.setVisible(false);
          this.state = 'rising_air';
          this.stateTimer = 280;
          audio.playJump();
          body.setVelocity(this.facing * 180, -610);
          this.spawnSwordArc(this.sprite.x + this.facing * 36, this.sprite.y - 20, this.facing, true);
        }
        break;
      }

      case 'rising_air': {
        if (this.stateTimer <= 0 && body.blocked.down) {
          body.setVelocityX(0);
          this.triggerKingSlamWaves();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 760 : 980;
        }
        break;
      }

      case 'recover': {
        body.setVelocityX(body.velocity.x * 0.8);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.canParryContact = true;
          this.state = 'idle';
          this.stateTimer = this.phase === 2 ? 300 : 440;
        }
        break;
      }
    }
  }

  private pickNextSkill(dist: number): void {
    const roll = Math.random();
    if (dist < 140 && roll < 0.25) {
      // Tactical backstep into Iaijutsu!
      this.state = 'backstep';
      this.stateTimer = 260;
      audio.playDash();
    } else if (roll < 0.58) {
      // 快慢刀三连斩
      this.comboStep = 0;
      this.state = 'combo_windup';
      this.stateTimer = this.phase === 2 ? 320 : 400;
      this.showTelegraph('⚔️ 快慢三连斩 · 第三刀可弹反！', 'arcane');
    } else if (roll < 0.82) {
      this.startIaijutsu();
    } else {
      // 升龙裂空斩
      this.state = 'rising_telegraph';
      this.stateTimer = this.phase === 2 ? 420 : 520;
      this.showTelegraph('🔥 升龙落雷斩 · 拉开距离！', 'red');
    }
  }

  private startIaijutsu(): void {
    this.state = 'iaijutsu_telegraph';
    this.stateTimer = this.phase === 2 ? 500 : 620;
    this.showTelegraph('🔴 猩红居合 · 不可格挡，冲刺穿越！', 'red');
    this.showGroundZone(this.sprite.x + this.facing * 240, 460, 0xff2a44);
  }

  private spawnSwordArc(x: number, y: number, dir: number, heavy: boolean): void {
    audio.playSlash(heavy ? 3 : 1);
    const arc = this.hazards.create(x, y, 'slash_katana') as Phaser.Physics.Arcade.Image;
    arc.setFlipX(dir < 0).setScale(heavy ? 1.55 : 1.15).setTint(heavy ? 0xffbe0b : 0xff2a44).setDepth(13);
    arc.setData('damage', heavy ? 34 : 24);
    (arc.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.scene.tweens.add({
      targets: arc,
      alpha: 0,
      scaleX: heavy ? 1.9 : 1.35,
      duration: 180,
      onComplete: () => {
        if (arc.active) arc.destroy();
      },
    });
  }

  private spawnIaijutsuTrail(x1: number, x2: number, y: number): void {
    audio.playSlash(3);
    const midX = (x1 + x2) / 2;
    const width = Math.max(80, Math.abs(x2 - x1));
    const slash = this.hazards.create(midX, y, 'boss_hbeam') as Phaser.Physics.Arcade.Image;
    slash.setDisplaySize(width, 22).setTint(0xff2a44).setDepth(12).setData('damage', 30);
    const b = slash.body as Phaser.Physics.Arcade.Body;
    b.setAllowGravity(false);
    b.setSize(width, 16);
    this.scene.tweens.add({
      targets: slash,
      alpha: 0,
      scaleY: 0.15,
      duration: 300,
      onComplete: () => {
        if (slash.active) slash.destroy();
      },
    });
  }

  private triggerKingSlamWaves(): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(200, 0.011);
    // Fires 3 fanned ember waves (parryable bullets) + ground shockwave
    [-1, 1].forEach((dir) => {
      const wave = this.hazards.create(this.sprite.x + dir * 40, 548, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
      wave.setTint(0xffbe0b).setDepth(11).setData('damage', 26);
      const b = wave.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocityX(dir * 350);
      this.scene.time.delayedCall(1800, () => {
        if (wave.active) wave.destroy();
      });
    });

    const angles = [-0.55, 0, 0.55];
    angles.forEach((off) => {
      const ang = (this.facing > 0 ? 0 : Math.PI) + off * 0.45;
      const orb = this.enemyBullets.create(this.sprite.x, this.sprite.y - 10, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
      orb.setTint(0xffbe0b).setScale(1.35).setDepth(11).setData('damage', 24).setData('reflected', false);
      const b = orb.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocity(Math.cos(ang) * 340, Math.sin(ang) * 340);
      this.scene.time.delayedCall(2000, () => {
        if (orb.active) orb.destroy();
      });
    });
  }

  private spawnPhantomSlash(x: number, y: number, dir: number, heavy: boolean): void {
    // Phase 2: Crimson Phantom repeats the slash 450ms later!
    const phantom = this.scene.add.image(x, y, 'boss_king').setFlipX(dir > 0).setTint(0xff2a44).setAlpha(0.55).setDepth(8);
    this.scene.time.delayedCall(450, () => {
      if (this.isDead || !phantom.active) {
        phantom.destroy();
        return;
      }
      this.spawnSwordArc(x + dir * 56, y, dir, heavy);
      this.scene.tweens.add({
        targets: phantom,
        alpha: 0,
        duration: 180,
        onComplete: () => phantom.destroy(),
      });
    });
  }

  private spawnPhantomDash(startX: number, y: number, dir: number): void {
    const phantom = this.scene.add.image(startX, y, 'boss_king').setFlipX(dir > 0).setTint(0xff2a44).setAlpha(0.5).setDepth(8);
    this.scene.time.delayedCall(500, () => {
      if (this.isDead || !phantom.active) {
        phantom.destroy();
        return;
      }
      const endX = Phaser.Math.Clamp(startX + dir * 320, this.arenaMinX + 60, this.arenaMaxX - 60);
      this.scene.tweens.add({
        targets: phantom,
        x: endX,
        alpha: 0,
        duration: 240,
        onComplete: () => phantom.destroy(),
      });
      this.spawnIaijutsuTrail(startX, endX, y);
    });
  }
}

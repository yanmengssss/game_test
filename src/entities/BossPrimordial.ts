import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';
import { BaseBoss } from './BaseBoss';
import { Player } from './Player';

type ElementStance = 'ember' | 'frost' | 'void';
type PrimordialState =
  | 'dormant'
  | 'idle'
  | 'skill_telegraph'
  | 'slam_drop'
  | 'charge_dash'
  | 'dps_check'
  | 'recover';

const STANCE_META: Record<ElementStance, { label: string; tint: number; colorCss: string }> = {
  ember: { label: '🔥 炽焰炉心形态', tint: 0xff6b35, colorCss: '#ff6b35' },
  frost: { label: '❄️ 寒霜炉心形态', tint: 0x4cc9f0, colorCss: '#4cc9f0' },
  void: { label: '🌀 虚空炉心形态', tint: 0xb5179e, colorCss: '#c77dff' },
};

export class BossPrimordial extends BaseBoss {
  public id = 'boss_primordial';
  public name = '原初炉心 · 终焉化身';

  private state: PrimordialState = 'dormant';
  private stance: ElementStance = 'ember';
  private stanceTimer = 11000;
  private resonanceTimer = 6500;
  private pendingMove: 'ember_slam' | 'ember_pillars' | 'frost_nova' | 'void_dash' | 'void_beams' = 'ember_slam';
  private dpsCheck50Done = false;
  private dpsCheck20Done = false;
  private dpsCountdownRing: Phaser.GameObjects.Arc | null = null;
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
    super(scene, x, y, 'boss_primordial', 3900, 44, arenaMinX, arenaMaxX, hazards, enemyBullets, {
      floating: false,
      bodyW: 74,
      bodyH: 108,
      offsetX: 19,
      offsetY: 16,
      phase2Tint: 0xffbe0b,
    });
  }

  protected onActivate(): void {
    this.setStance('ember');
    this.state = 'idle';
    this.stateTimer = 700;
  }

  protected onRecoverFromStagger(): void {
    this.clearDpsCheckVisual();
    this.state = 'idle';
    this.stateTimer = 420;
  }

  protected onEnterPhase2(): void {
    this.startDpsCheck();
  }

  protected onShieldBroken(): void {
    if (this.state === 'dps_check') {
      this.clearDpsCheckVisual();
      this.customPhaseLabel = '终焉炉核击破 · 大破防！';
      this.emitHud();
      this.stagger(2500);
      this.scene.time.delayedCall(2600, () => {
        if (!this.isDead) {
          this.setStance(this.stance);
        }
      });
    }
  }

  protected onUpdateAI(delta: number, playerX: number, playerY: number, player: Player): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.sprite.x;
    const dist = Math.abs(dx);

    // Check 20% HP second Genesis Nova DPS Check!
    if (!this.dpsCheck20Done && this.hp <= this.maxHp * 0.22 && this.state !== 'dps_check') {
      this.dpsCheck20Done = true;
      this.startDpsCheck();
      return;
    }

    // Periodic Resonance Orbs that charge player's Ult (R)!
    this.resonanceTimer -= delta;
    if (this.resonanceTimer <= 0) {
      this.resonanceTimer = 7200;
      this.spawnResonanceOrb(player);
    }

    // Stance rotation timer
    if (this.state !== 'dps_check') {
      this.stanceTimer -= delta;
      if (this.stanceTimer <= 0) {
        this.stanceTimer = this.phase === 2 ? 9000 : 11500;
        const order: ElementStance[] = ['ember', 'frost', 'void'];
        const next = order[(order.indexOf(this.stance) + 1) % order.length];
        this.setStance(next);
      }
    }

    // Void stance subtle pull
    if (this.stance === 'void' && this.state !== 'dps_check') {
      const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
      const pullDir = this.sprite.x > player.sprite.x ? 1 : -1;
      if (dist > 90 && dist < 380) {
        pBody.setVelocityX(pBody.velocity.x + pullDir * 8);
      }
    }

    switch (this.state) {
      case 'dps_check': {
        body.setVelocityX(0);
        if (this.dpsCountdownRing && this.dpsCountdownRing.active) {
          const ratio = Math.max(0.1, this.stateTimer / 6000);
          this.dpsCountdownRing.setScale(ratio * 2.4);
        }
        if (this.stateTimer <= 0) {
          // Player failed to break shield in time -> Genesis Nova!
          this.clearDpsCheckVisual();
          this.shieldHp = 0;
          this.destroyShieldVisuals();
          this.unleashGenesisNova();
          this.setStance(this.stance);
          this.state = 'recover';
          this.stateTimer = 1000;
        }
        break;
      }

      case 'idle': {
        this.facing = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.facing > 0);
        body.setVelocityX(dist > 260 ? this.facing * 175 : 0);
        if (this.stateTimer <= 0) {
          this.pickStanceSkill(playerX);
        }
        break;
      }

      case 'skill_telegraph': {
        body.setVelocityX(0);
        if (this.stateTimer <= 0) {
          this.clearDangerObjects();
          this.warningText.setVisible(false);
          this.executePendingMove(playerX, playerY);
        }
        break;
      }

      case 'slam_drop': {
        if (this.stateTimer <= 0 && body.blocked.down) {
          body.setVelocityX(0);
          this.triggerEmberSlam();
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 740 : 940;
        }
        break;
      }

      case 'charge_dash': {
        const speed = this.phase === 2 ? 600 : 510;
        body.setVelocityX(this.facing * speed);
        this.afterimageAccum += delta;
        if (this.afterimageAccum >= 55) {
          this.afterimageAccum = 0;
          this.spawnAfterimage(STANCE_META[this.stance].tint, 0.5, 220);
        }
        if (
          this.stateTimer <= 0 ||
          this.sprite.x <= this.arenaMinX + 60 ||
          this.sprite.x >= this.arenaMaxX - 60
        ) {
          body.setVelocityX(0);
          this.state = 'recover';
          this.stateTimer = this.phase === 2 ? 740 : 960;
        }
        break;
      }

      case 'recover': {
        body.setVelocityX(body.velocity.x * 0.8);
        if (this.stateTimer <= 0) {
          this.resetTint();
          this.canParryContact = true;
          this.state = 'idle';
          this.stateTimer = this.phase === 2 ? 320 : 460;
        }
        break;
      }
    }
  }

  private setStance(next: ElementStance): void {
    this.stance = next;
    const meta = STANCE_META[next];
    this.baseTint = meta.tint;
    this.phase2Tint = meta.tint;
    this.customPhaseLabel = `${meta.label}${this.phase === 2 ? ' · 觉醒' : ''}`;
    this.resetTint();
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, meta.tint, 18);
    audio.playWeaponSwitch();
    this.emitHud();
  }

  private startDpsCheck(): void {
    this.dpsCheck50Done = true;
    this.clearDangerObjects();
    const midX = (this.arenaMinX + this.arenaMaxX) / 2;
    this.sprite.setPosition(midX, 460);
    (this.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);

    this.state = 'dps_check';
    this.stateTimer = 6000;
    this.customPhaseLabel = '⚠️ 终焉蓄力 · 6秒内击碎护盾！';
    this.setShield(260, 0xffbe0b);
    this.showTelegraph('☀️ 终焉炉心过载 · 集火破盾打断！', 'gold');

    this.dpsCountdownRing = this.scene.add.circle(midX, 460, 56, 0xffbe0b, 0.1).setDepth(10);
    this.dpsCountdownRing.setStrokeStyle(4, 0xff5400, 0.9);
    audio.playOverdrive();
  }

  private unleashGenesisNova(): void {
    audio.playExplosion();
    this.scene.cameras.main.shake(450, 0.022);
    this.spawnSparkBurst(this.sprite.x, this.sprite.y, 0xffbe0b, 32);

    // Massive expanding ring of 12 bullets
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const orb = this.enemyBullets.create(this.sprite.x, this.sprite.y, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
      orb.setTint(0xffbe0b).setScale(1.6).setDepth(12).setData('damage', 36).setData('reflected', false);
      const b = orb.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocity(Math.cos(a) * 340, Math.sin(a) * 340);
      this.scene.time.delayedCall(2400, () => {
        if (orb.active) orb.destroy();
      });
    }
  }

  private pickStanceSkill(_playerX: number): void {
    const roll = Math.random();
    this.state = 'skill_telegraph';
    this.stateTimer = this.phase === 2 ? 460 : 580;

    if (this.stance === 'ember') {
      if (roll < 0.5) {
        this.pendingMove = 'ember_slam';
        this.showTelegraph('🔥 原初炽焰砸击 · 跳跃躲避！', 'red');
        this.showGroundZone(this.sprite.x + this.facing * 120, 220, 0xff5400);
      } else {
        this.pendingMove = 'ember_pillars';
        this.showTelegraph('🌋 炉心火柱齐射 · 走位躲避！', 'red');
      }
    } else if (this.stance === 'frost') {
      this.pendingMove = 'frost_nova';
      this.showTelegraph('❄️ 霜华星环弹幕 · 按 S 反弹！', 'gold');
    } else {
      if (roll < 0.55) {
        this.pendingMove = 'void_dash';
        this.showTelegraph('⚡ 虚空裂隙突袭 · 按 S 弹反！', 'gold');
        this.showGroundZone(this.sprite.x + this.facing * 240, 460, 0xffd166);
      } else {
        this.pendingMove = 'void_beams';
        this.showTelegraph('🌀 虚空天罚光柱 · 躲避紫光！', 'arcane');
      }
    }
  }

  private executePendingMove(playerX: number, playerY: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    switch (this.pendingMove) {
      case 'ember_slam': {
        this.state = 'slam_drop';
        body.setVelocity(this.facing * 210, -560);
        this.stateTimer = 240;
        break;
      }
      case 'ember_pillars': {
        const count = this.phase === 2 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const tx = Phaser.Math.Clamp(
            playerX + (i - Math.floor(count / 2)) * 135,
            this.arenaMinX + 60,
            this.arenaMaxX - 60
          );
          const warn = this.scene.add.rectangle(tx, 558, 46, 10, 0xff5400, 0.85).setDepth(7);
          this.scene.time.delayedCall(340, () => {
            warn.destroy();
            if (this.isDead) return;
            audio.playExplosion();
            const pillar = this.hazards.create(tx, 476, 'lava_pillar') as Phaser.Physics.Arcade.Image;
            pillar.setDepth(11).setData('damage', 32).setScale(1.1, 0.25);
            (pillar.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
            this.scene.tweens.add({
              targets: pillar,
              scaleY: 1.15,
              duration: 140,
              yoyo: true,
              hold: 160,
              onComplete: () => {
                if (pillar.active) pillar.destroy();
              },
            });
          });
        }
        this.state = 'recover';
        this.stateTimer = 860;
        break;
      }
      case 'frost_nova': {
        audio.playWave();
        const count = this.phase === 2 ? 9 : 7;
        const baseA = Math.atan2(playerY - this.sprite.y, playerX - this.sprite.x);
        for (let i = 0; i < count; i++) {
          const a = baseA + (i / (count - 1) - 0.5) * 1.45;
          const orb = this.enemyBullets.create(this.sprite.x, this.sprite.y - 12, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
          orb.setTint(0x4cc9f0).setScale(1.35).setDepth(11).setData('damage', 26).setData('reflected', false);
          const b = orb.body as Phaser.Physics.Arcade.Body;
          b.setAllowGravity(false);
          b.setVelocity(Math.cos(a) * 350, Math.sin(a) * 350);
          this.scene.time.delayedCall(2500, () => {
            if (orb.active) orb.destroy();
          });
        }
        this.state = 'recover';
        this.stateTimer = 820;
        break;
      }
      case 'void_dash': {
        this.state = 'charge_dash';
        this.stateTimer = 560;
        audio.playDash();
        break;
      }
      case 'void_beams': {
        const count = this.phase === 2 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const tx =
            i === 0
              ? Phaser.Math.Clamp(playerX, this.arenaMinX + 70, this.arenaMaxX - 70)
              : Phaser.Math.Between(this.arenaMinX + 80, this.arenaMaxX - 80);
          const warn = this.scene.add.rectangle(tx, 558, 44, 10, 0xb5179e, 0.85).setDepth(7);
          this.scene.time.delayedCall(380, () => {
            warn.destroy();
            if (this.isDead) return;
            audio.playLightning();
            const beam = this.hazards.create(tx, 380, 'chrono_beam') as Phaser.Physics.Arcade.Image;
            beam.setTint(0xb5179e).setDepth(11).setData('damage', 32);
            (beam.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
            this.scene.tweens.add({
              targets: beam,
              alpha: 0,
              scaleX: 0.25,
              duration: 320,
              onComplete: () => {
                if (beam.active) beam.destroy();
              },
            });
          });
        }
        this.state = 'recover';
        this.stateTimer = 880;
        break;
      }
    }
  }

  private triggerEmberSlam(): void {
    audio.playBossSlam();
    this.scene.cameras.main.shake(240, 0.014);
    [-1, 1].forEach((dir) => {
      const wave = this.hazards.create(this.sprite.x + dir * 46, 548, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
      wave.setTint(0xffbe0b).setScale(1.25).setDepth(11).setData('damage', 32);
      const b = wave.body as Phaser.Physics.Arcade.Body;
      b.setAllowGravity(false);
      b.setVelocityX(dir * (this.phase === 2 ? 400 : 320));
      this.scene.time.delayedCall(2100, () => {
        if (wave.active) wave.destroy();
      });
    });
  }

  private spawnResonanceOrb(player: Player): void {
    const ox = Phaser.Math.Between(this.arenaMinX + 120, this.arenaMaxX - 120);
    const oy = Phaser.Math.Between(360, 470);
    const orb = this.scene.physics.add.image(ox, oy, 'boss_resonance_orb').setDepth(10);
    (orb.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.scene.tweens.add({ targets: orb, y: oy - 10, yoyo: true, repeat: -1, duration: 700 });

    const item = {
      id: `resonance_${Date.now()}`,
      sprite: orb,
      hp: 1,
      maxHp: 1,
      pogoable: true,
      isDestroyed: false,
      onHit: () => {
        if (item.isDestroyed) return;
        item.isDestroyed = true;
        audio.playHeal();
        this.spawnSparkBurst(orb.x, orb.y, 0xffbe0b, 16);
        player.gainUlt(30);
        orb.destroy();
      },
    };
    this.registerInteractable(item);

    this.scene.time.delayedCall(6000, () => {
      if (!item.isDestroyed && orb.active) {
        item.isDestroyed = true;
        orb.destroy();
      }
    });
  }

  private clearDpsCheckVisual(): void {
    if (this.dpsCountdownRing) {
      this.dpsCountdownRing.destroy();
      this.dpsCountdownRing = null;
    }
  }

  protected onCleanupExtra(): void {
    this.clearDpsCheckVisual();
  }
}

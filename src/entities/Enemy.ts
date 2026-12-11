import Phaser from 'phaser';
import { audio } from '../core/AudioSynth';

export type EnemyType =
  | 'patrol'
  | 'charger'
  | 'turret'
  | 'drone'
  | 'shield'
  | 'assassin'
  | 'bomber'
  | 'mage'
  | 'sniper'
  | 'brute';

export type StatusType = 'burn' | 'shock' | 'frost';
export type EliteAffix = 'flame' | 'storm' | 'iron' | 'frost';

const AFFIX_LABEL: Record<EliteAffix, string> = {
  flame: '👑炽焰',
  storm: '👑迅雷',
  iron: '👑霸体',
  frost: '👑寒霜',
};

const AFFIX_TINT: Record<EliteAffix, number> = {
  flame: 0xff6b35,
  storm: 0xffe066,
  iron: 0xffbe0b,
  frost: 0x52e5ff,
};

export interface EnemyAttackHitbox {
  rect: Phaser.Geom.Rectangle;
  damage: number;
  sourceX: number;
  hitPlayer: boolean;
}

let nextEnemyId = 1;

export class Enemy {
  public id: string;
  public type: EnemyType;
  public isElite: boolean;
  public eliteAffix: EliteAffix | null = null;
  public sprite: Phaser.Physics.Arcade.Sprite;
  public hp: number;
  public maxHp: number;
  public contactDamage: number;
  public emberReward: number;
  public isDead = false;
  public activeAttack: EnemyAttackHitbox | null = null;
  public isCharging = false;

  // 元素异常状态与太刀印记
  public burnTimer = 0;
  public shockTimer = 0;
  public frostTimer = 0;
  public katanaMarked = false;
  private reactionIcd = 0;
  private burnTickTimer = 0;

  private scene: Phaser.Scene;
  private originX: number;
  private originY: number;
  private patrolMinX: number;
  private patrolMaxX: number;
  private dir = -1;
  private state: 'patrol' | 'windup' | 'swing' | 'telegraph' | 'charge' | 'leap' | 'recover' = 'patrol';
  private stateTimer = 0;
  private staggerTimer = 0;
  private shootCooldown = 1200;
  private skillCooldown = 2600;
  private eliteSkillCooldown = 3600;
  private turretShotCount = 0;
  private blinkCooldown = 0;
  private hoverPhase = Math.random() * Math.PI * 2;
  private aimAngle = 0;
  private laserSight: Phaser.GameObjects.Line | null = null;
  private eliteAura: Phaser.GameObjects.Arc | null = null;

  private hpBarBg: Phaser.GameObjects.Rectangle;
  private hpBarFill: Phaser.GameObjects.Rectangle;
  private warnIcon: Phaser.GameObjects.Text;
  private statusText: Phaser.GameObjects.Text;
  private enemyBullets: Phaser.Physics.Arcade.Group;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: EnemyType,
    patrolRange: number,
    enemyBullets: Phaser.Physics.Arcade.Group,
    isElite = false,
    chapter = 1
  ) {
    this.id = `enemy_${nextEnemyId++}`;
    this.scene = scene;
    this.type = type;
    this.isElite = isElite;
    this.enemyBullets = enemyBullets;
    this.originX = x;
    this.originY = y;
    this.patrolMinX = x - patrolRange;
    this.patrolMaxX = x + patrolRange;

    const cfg: Record<EnemyType, { key: string; hp: number; dmg: number; reward: number }> = {
      patrol: { key: 'enemy_patrol', hp: 115, dmg: 18, reward: 15 },
      charger: { key: 'enemy_charger', hp: 175, dmg: 24, reward: 24 },
      turret: { key: 'enemy_turret', hp: 105, dmg: 18, reward: 18 },
      drone: { key: 'enemy_drone', hp: 95, dmg: 17, reward: 18 },
      shield: { key: 'enemy_shield', hp: 220, dmg: 22, reward: 30 },
      assassin: { key: 'enemy_assassin', hp: 135, dmg: 24, reward: 28 },
      bomber: { key: 'enemy_bomber', hp: 95, dmg: 36, reward: 22 },
      mage: { key: 'enemy_mage', hp: 130, dmg: 20, reward: 26 },
      sniper: { key: 'enemy_sniper', hp: 115, dmg: 28, reward: 28 },
      brute: { key: 'enemy_brute', hp: 300, dmg: 30, reward: 42 },
    };

    const hpScaleTable = [1.0, 1.25, 1.55, 1.9, 2.3, 2.75, 3.25, 3.8];
    const dmgScaleTable = [1.0, 1.12, 1.24, 1.37, 1.5, 1.64, 1.79, 1.95];
    const chIdx = Phaser.Math.Clamp(chapter - 1, 0, hpScaleTable.length - 1);
    const chHpMult = hpScaleTable[chIdx];
    const chDmgMult = dmgScaleTable[chIdx];
    const chRewardMult = 1 + chIdx * 0.22;

    if (isElite) {
      const affixes: EliteAffix[] = ['flame', 'storm', 'iron', 'frost'];
      this.eliteAffix = affixes[(nextEnemyId + chapter) % affixes.length];
    }

    const base = cfg[type];
    this.maxHp = Math.round(base.hp * chHpMult * (isElite ? 1.75 : 1));
    this.hp = this.maxHp;
    this.contactDamage = Math.round(base.dmg * chDmgMult * (isElite ? 1.25 : 1));
    this.emberReward = Math.round(base.reward * chRewardMult * (isElite ? 2.0 : 1));

    this.sprite = scene.physics.add.sprite(x, y, base.key);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(8);
    this.sprite.setData('entity', this);
    if (isElite && this.eliteAffix) {
      this.sprite.setScale(1.2);
      this.eliteAura = scene.add
        .circle(x, y, 28, AFFIX_TINT[this.eliteAffix], 0.14)
        .setStrokeStyle(2, AFFIX_TINT[this.eliteAffix], 0.7)
        .setDepth(7);
      scene.tweens.add({
        targets: this.eliteAura,
        scale: { from: 0.92, to: 1.16 },
        alpha: { from: 0.55, to: 1 },
        yoyo: true,
        repeat: -1,
        duration: 650,
      });
    }

    if (type === 'drone' || type === 'mage') {
      (this.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    }

    const barW = type === 'brute' || isElite ? 52 : 38;
    this.hpBarBg = scene.add.rectangle(x, y - 38, barW, 5, 0x111111, 0.85).setDepth(14);
    this.hpBarFill = scene.add
      .rectangle(x - (barW - 2) / 2, y - 38, barW - 2, 3, isElite ? 0xffbe0b : 0xe63946, 1)
      .setOrigin(0, 0.5)
      .setDepth(15);

    this.warnIcon = scene.add
      .text(x, y - 54, '!', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ff4d4d',
        stroke: '#000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setVisible(false);

    this.statusText = scene.add
      .text(x, y - 48, isElite && this.eliteAffix ? AFFIX_LABEL[this.eliteAffix] : '', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);
  }

  public applyStatus(status: StatusType, durationMs = 3200): void {
    if (this.isDead) return;
    if (status === 'burn') {
      this.burnTimer = Math.max(this.burnTimer, durationMs);
      if (this.burnTickTimer <= 0) this.burnTickTimer = 500;
    } else if (status === 'shock') {
      this.shockTimer = Math.max(this.shockTimer, durationMs);
    } else if (status === 'frost') {
      this.frostTimer = Math.max(this.frostTimer, durationMs);
    }
    this.refreshStatusText();
  }

  public applyOrReactStatus(
    status: StatusType,
    durationMs = 3200
  ): 'melt' | 'superconduct' | 'overload' | null {
    if (this.isDead) return null;
    if (this.reactionIcd <= 0) {
      if ((status === 'burn' && this.frostTimer > 0) || (status === 'frost' && this.burnTimer > 0)) {
        this.burnTimer = 0;
        this.frostTimer = 0;
        this.reactionIcd = 1800;
        this.refreshStatusText();
        return 'melt';
      }
      if ((status === 'shock' && this.frostTimer > 0) || (status === 'frost' && this.shockTimer > 0)) {
        this.shockTimer = 0;
        this.frostTimer = 0;
        this.reactionIcd = 1800;
        this.refreshStatusText();
        return 'superconduct';
      }
      if ((status === 'burn' && this.shockTimer > 0) || (status === 'shock' && this.burnTimer > 0)) {
        this.burnTimer = 0;
        this.shockTimer = 0;
        this.reactionIcd = 1800;
        this.refreshStatusText();
        return 'overload';
      }
    }
    this.applyStatus(status, durationMs);
    return null;
  }

  public markKatana(): void {
    if (this.isDead) return;
    this.katanaMarked = true;
    this.refreshStatusText();
  }

  public consumeKatanaMark(): boolean {
    if (!this.katanaMarked) return false;
    this.katanaMarked = false;
    this.refreshStatusText();
    return true;
  }

  private refreshStatusText(): void {
    const icons: string[] = [];
    if (this.isElite && this.eliteAffix) icons.push(AFFIX_LABEL[this.eliteAffix]);
    if (this.katanaMarked) icons.push('🎯');
    if (this.burnTimer > 0) icons.push('🔥');
    if (this.shockTimer > 0) icons.push('⚡');
    if (this.frostTimer > 0) icons.push('❄️');
    this.statusText.setText(icons.join(''));
  }

  public stagger(ms: number): void {
    if (this.isDead) return;
    this.staggerTimer = Math.max(this.staggerTimer, ms);
    this.state = 'recover';
    this.stateTimer = ms;
    this.isCharging = false;
    this.activeAttack = null;
    this.warnIcon.setVisible(false);
    this.clearLaserSight();
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    this.sprite.setTint(0xffe066);
  }

  public update(
    delta: number,
    playerX: number,
    playerY: number,
    frozen: boolean,
    onDotTick?: (enemy: Enemy, dmg: number, killed: boolean) => void
  ): void {
    if (this.isDead || !this.sprite.active) return;

    const barOffsetY = this.type === 'brute' ? 46 : 36;
    const barW = this.type === 'brute' || this.isElite ? 52 : 38;
    this.hpBarBg.setPosition(this.sprite.x, this.sprite.y - barOffsetY);
    this.hpBarFill.setPosition(this.sprite.x - (barW - 2) / 2, this.sprite.y - barOffsetY);
    this.statusText.setPosition(this.sprite.x, this.sprite.y - barOffsetY - 11);
    this.warnIcon.setPosition(this.sprite.x, this.sprite.y - barOffsetY - 22);
    if (this.eliteAura) {
      this.eliteAura.setPosition(this.sprite.x, this.sprite.y);
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (frozen) {
      body.setVelocity(0, this.type === 'drone' || this.type === 'mage' ? 0 : body.velocity.y);
      return;
    }

    // 处理元素异常倒计时
    let statusChanged = false;
    if (this.reactionIcd > 0) this.reactionIcd = Math.max(0, this.reactionIcd - delta);
    if (this.burnTimer > 0) {
      this.burnTimer -= delta;
      this.burnTickTimer -= delta;
      if (this.burnTickTimer <= 0) {
        this.burnTickTimer = 600;
        const dotDmg = Math.max(4, Math.round(this.maxHp * 0.05));
        const killed = this.takeDamage(dotDmg, 0, false, undefined, false, true);
        onDotTick?.(this, dotDmg, killed);
        if (killed) return;
      }
      if (this.burnTimer <= 0) statusChanged = true;
    }
    if (this.shockTimer > 0) {
      this.shockTimer -= delta;
      if (this.shockTimer <= 0) statusChanged = true;
    }
    if (this.frostTimer > 0) {
      this.frostTimer -= delta;
      if (this.frostTimer <= 0) statusChanged = true;
    }
    if (statusChanged) this.refreshStatusText();

    const speedMult = this.frostTimer > 0 ? 0.58 : 1.0;
    const effDelta = delta * speedMult;

    // 轻量程序化步态微摆，缓解静态贴图平移感
    if (this.type !== 'turret') {
      if (Math.abs(body.velocity.x) > 25) {
        this.hoverPhase += delta * 0.015;
        this.sprite.setRotation(Math.sin(this.hoverPhase) * 0.07);
      } else {
        this.sprite.setRotation(Phaser.Math.Linear(this.sprite.rotation, 0, 0.2));
      }
    }

    if (this.staggerTimer > 0) {
      this.staggerTimer -= delta;
      body.setVelocityX(body.velocity.x * 0.82);
      if (this.staggerTimer <= 0 && this.sprite.active) {
        this.restoreDefaultTint();
        this.state = 'patrol';
      }
      return;
    }

    const dx = playerX - this.sprite.x;
    const dy = playerY - this.sprite.y;
    const dist = Math.hypot(dx, dy);

    this.skillCooldown = Math.max(0, this.skillCooldown - effDelta);
    if (this.isElite && this.eliteAffix) {
      this.eliteSkillCooldown = Math.max(0, this.eliteSkillCooldown - effDelta);
      if (this.eliteSkillCooldown <= 0 && dist < 390 && this.state === 'patrol') {
        this.eliteSkillCooldown = 4600;
        this.triggerEliteMiniSkill(playerX, playerY);
      }
    }

    if (this.type === 'patrol' || this.type === 'shield') {
      this.updateMeleeEnemy(effDelta, body, dx, dy, dist, speedMult);
    } else if (this.type === 'charger') {
      this.updateCharger(effDelta, body, dx, dy, dist, speedMult);
    } else if (this.type === 'turret') {
      this.updateTurret(effDelta, body, playerX, playerY, dist);
    } else if (this.type === 'drone') {
      this.updateDrone(effDelta, body, playerX, playerY, dist, speedMult);
    } else if (this.type === 'assassin') {
      this.updateAssassin(effDelta, body, playerX, playerY, dx, dy, dist, speedMult);
    } else if (this.type === 'bomber') {
      this.updateBomber(effDelta, body, dx, dy, dist, speedMult);
    } else if (this.type === 'mage') {
      this.updateMage(effDelta, body, playerX, playerY, dx, dist, speedMult);
    } else if (this.type === 'sniper') {
      this.updateSniper(effDelta, body, playerX, playerY, dx, dist);
    } else if (this.type === 'brute') {
      this.updateBrute(effDelta, body, dx, dy, dist, speedMult);
    }
  }

  private restoreDefaultTint(): void {
    if (!this.sprite.active) return;
    if (this.frostTimer > 0) this.sprite.setTint(0x7be8ff);
    else if (this.isElite) this.sprite.setTint(0xffe9a3);
    else this.sprite.clearTint();
  }

  private updateMeleeEnemy(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    dx: number,
    dy: number,
    dist: number,
    speedMult: number
  ): void {
    const isShield = this.type === 'shield';
    this.stateTimer -= delta;

    if (this.state === 'patrol') {
      this.activeAttack = null;
      this.warnIcon.setVisible(false);

      if (Math.abs(dx) < 68 && Math.abs(dy) < 58) {
        this.dir = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.state = 'windup';
        this.stateTimer = isShield ? 420 : 330;
        body.setVelocityX(0);
        this.sprite.setTint(0xff7b3b);
        this.warnIcon.setVisible(true);
      } else if (this.skillCooldown <= 0 && dist > 110 && dist < 260 && Math.abs(dy) < 90) {
        // 小怪专属小技能：步兵「突进跳劈」/ 重盾「盾击震荡波」
        this.dir = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.skillCooldown = isShield ? 4200 : 3800;
        if (isShield) {
          this.warnIcon.setVisible(true);
          this.sprite.setTint(0x52e5ff);
          this.scene.time.delayedCall(340, () => {
            if (this.isDead || !this.sprite.active) return;
            this.warnIcon.setVisible(false);
            this.restoreDefaultTint();
            const wave = this.enemyBullets.create(this.sprite.x + this.dir * 26, this.sprite.y + 10, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
            wave.setDepth(9).setScale(0.68).setTint(0x52e5ff).setData('damage', Math.round(this.contactDamage * 0.9)).setData('reflected', false);
            const wb = wave.body as Phaser.Physics.Arcade.Body;
            wb.setAllowGravity(false);
            wb.setVelocityX(this.dir * 310);
            this.scene.time.delayedCall(1200, () => {
              if (wave.active) wave.destroy();
            });
          });
        } else {
          this.state = 'windup';
          this.stateTimer = 260;
          body.setVelocity(this.dir * 240 * speedMult, -290);
          this.sprite.setTint(0xffbe0b);
          this.warnIcon.setVisible(true);
        }
      } else if (dist < 290 && Math.abs(dy) < 110) {
        this.dir = dx >= 0 ? 1 : -1;
        body.setVelocityX(this.dir * (isShield ? 88 : 138) * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      } else {
        if (this.sprite.x <= this.patrolMinX) this.dir = 1;
        if (this.sprite.x >= this.patrolMaxX) this.dir = -1;
        body.setVelocityX(this.dir * (isShield ? 58 : 78) * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      }
    } else if (this.state === 'windup') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.warnIcon.setVisible(false);
        this.restoreDefaultTint();
        this.state = 'swing';
        this.stateTimer = 140;
        body.setVelocityX(this.dir * 135 * speedMult);

        const w = isShield ? 66 : 58;
        const h = 48;
        const rx = this.dir > 0 ? this.sprite.x + 4 : this.sprite.x - w - 4;
        this.activeAttack = {
          rect: new Phaser.Geom.Rectangle(rx, this.sprite.y - h / 2, w, h),
          damage: this.contactDamage,
          sourceX: this.sprite.x,
          hitPlayer: false,
        };
        this.spawnEnemySlash(this.sprite.x + this.dir * 30, this.sprite.y, 0xff4d4d, 0.85);
      }
    } else if (this.state === 'swing') {
      if (this.stateTimer <= 0) {
        this.activeAttack = null;
        this.state = 'recover';
        this.stateTimer = isShield ? 600 : 500;
        body.setVelocityX(0);
      }
    } else if (this.state === 'recover') {
      body.setVelocityX(body.velocity.x * 0.8);
      if (this.stateTimer <= 0) this.state = 'patrol';
    }
  }

  private updateCharger(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    dx: number,
    dy: number,
    dist: number,
    speedMult: number
  ): void {
    this.stateTimer -= delta;
    if (this.state === 'patrol') {
      this.isCharging = false;
      this.warnIcon.setVisible(false);
      if (dist < 340 && Math.abs(dy) < 90) {
        this.dir = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.state = 'telegraph';
        this.stateTimer = 500;
        body.setVelocityX(0);
        this.sprite.setTint(0xff595e);
        this.warnIcon.setVisible(true);
      } else {
        if (this.sprite.x <= this.patrolMinX) this.dir = 1;
        if (this.sprite.x >= this.patrolMaxX) this.dir = -1;
        body.setVelocityX(this.dir * 75 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      }
    } else if (this.state === 'telegraph') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.warnIcon.setVisible(false);
        this.state = 'charge';
        this.isCharging = true;
        this.stateTimer = 460;
        this.restoreDefaultTint();
        body.setVelocityX(this.dir * 400 * speedMult);
      }
    } else if (this.state === 'charge') {
      body.setVelocityX(this.dir * 400 * speedMult);
      if (this.stateTimer <= 0 || body.blocked.left || body.blocked.right) {
        this.isCharging = false;
        this.state = 'recover';
        this.stateTimer = 800;
        body.setVelocityX(0);
      }
    } else if (this.state === 'recover') {
      body.setVelocityX(body.velocity.x * 0.85);
      if (this.stateTimer <= 0) this.state = 'patrol';
    }
  }

  private updateTurret(delta: number, body: Phaser.Physics.Arcade.Body, playerX: number, playerY: number, dist: number): void {
    body.setVelocityX(0);
    this.shootCooldown -= delta;
    if (dist < 480 && this.shootCooldown <= 0) {
      this.turretShotCount++;
      this.shootCooldown = this.isElite ? 1400 : 1750;
      const angle = Math.atan2(playerY - this.sprite.y, playerX - this.sprite.x);
      if (this.turretShotCount % 2 === 0) {
        // 小技能：三连速射
        [0, 140, 280].forEach((delay) => {
          this.scene.time.delayedCall(delay, () => {
            if (this.isDead || !this.sprite.active) return;
            this.spawnBullet(this.sprite.x, this.sprite.y - 6, angle, 300, Math.round(this.contactDamage * 0.85), 0xffbe0b);
          });
        });
      } else {
        this.spawnBullet(this.sprite.x, this.sprite.y - 6, angle, 275, this.contactDamage);
      }
    }
  }

  private updateDrone(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    playerX: number,
    playerY: number,
    dist: number,
    speedMult: number
  ): void {
    this.hoverPhase += delta * 0.0045;
    if (dist < 380) {
      const angle = Math.atan2(playerY - 26 - this.sprite.y, playerX - this.sprite.x);
      body.setVelocity(
        Math.cos(angle) * 124 * speedMult,
        Math.sin(angle) * 124 * speedMult + Math.sin(this.hoverPhase) * 28
      );
      if (this.skillCooldown <= 0 && dist < 320) {
        // 小技能：空投电浆弹
        this.skillCooldown = 3600;
        this.spawnBullet(this.sprite.x, this.sprite.y + 8, angle, 260, Math.round(this.contactDamage * 0.9), 0x52e5ff);
      }
    } else {
      const targetX = this.originX + Math.cos(this.hoverPhase * 0.6) * 75;
      const targetY = this.originY + Math.sin(this.hoverPhase) * 24;
      body.setVelocity((targetX - this.sprite.x) * 2, (targetY - this.sprite.y) * 2);
    }
  }

  // 新怪 F：暗影刺客（瞬移背刺 + 快速斩击）
  private updateAssassin(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    playerX: number,
    playerY: number,
    dx: number,
    dy: number,
    dist: number,
    speedMult: number
  ): void {
    this.stateTimer -= delta;
    this.blinkCooldown = Math.max(0, this.blinkCooldown - delta);

    if (this.state === 'patrol') {
      this.activeAttack = null;
      this.warnIcon.setVisible(false);

      if (dist < 340 && dist > 80 && Math.abs(dy) < 120 && this.blinkCooldown <= 0) {
        this.state = 'telegraph';
        this.stateTimer = 340;
        body.setVelocityX(0);
        this.sprite.setTint(0xd966ff);
        this.warnIcon.setVisible(true);
      } else if (Math.abs(dx) < 66 && Math.abs(dy) < 56) {
        this.dir = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.state = 'windup';
        this.stateTimer = 280;
        body.setVelocityX(0);
        this.sprite.setTint(0xd966ff);
        this.warnIcon.setVisible(true);
      } else if (this.skillCooldown <= 0 && dist > 150 && dist < 350 && Math.abs(dy) < 110) {
        // 刺客小技能：双发暗影手里剑
        this.skillCooldown = 4000;
        const baseAng = Math.atan2(playerY - this.sprite.y, playerX - this.sprite.x);
        [-0.14, 0.14].forEach((off) => {
          this.spawnBullet(this.sprite.x, this.sprite.y - 4, baseAng + off, 360, Math.round(this.contactDamage * 0.8), 0xd966ff);
        });
      } else if (dist < 320 && Math.abs(dy) < 110) {
        this.dir = dx >= 0 ? 1 : -1;
        body.setVelocityX(this.dir * 175 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      } else {
        if (this.sprite.x <= this.patrolMinX) this.dir = 1;
        if (this.sprite.x >= this.patrolMaxX) this.dir = -1;
        body.setVelocityX(this.dir * 95 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      }
    } else if (this.state === 'telegraph') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        // 瞬移到玩家身后
        const blinkSide = dx >= 0 ? 1 : -1;
        const targetX = Phaser.Math.Clamp(playerX + blinkSide * 54, 60, this.scene.physics.world.bounds.width - 60);
        this.spawnBurst(this.sprite.x, this.sprite.y, 0xd966ff);
        this.sprite.setPosition(targetX, Math.min(this.sprite.y, playerY));
        this.spawnBurst(this.sprite.x, this.sprite.y, 0x52e5ff);
        this.dir = playerX >= this.sprite.x ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.blinkCooldown = 2900;
        this.state = 'windup';
        this.stateTimer = 290;
      }
    } else if (this.state === 'windup') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.warnIcon.setVisible(false);
        this.restoreDefaultTint();
        this.state = 'swing';
        this.stateTimer = 130;
        body.setVelocityX(this.dir * 220 * speedMult);
        const w = 68;
        const h = 46;
        const rx = this.dir > 0 ? this.sprite.x + 2 : this.sprite.x - w - 2;
        this.activeAttack = {
          rect: new Phaser.Geom.Rectangle(rx, this.sprite.y - h / 2, w, h),
          damage: this.contactDamage,
          sourceX: this.sprite.x,
          hitPlayer: false,
        };
        this.spawnEnemySlash(this.sprite.x + this.dir * 34, this.sprite.y, 0xd966ff, 0.95);
      }
    } else if (this.state === 'swing') {
      if (this.stateTimer <= 0) {
        this.activeAttack = null;
        this.state = 'recover';
        this.stateTimer = 460;
        body.setVelocityX(0);
      }
    } else if (this.state === 'recover') {
      body.setVelocityX(body.velocity.x * 0.8);
      if (this.stateTimer <= 0) this.state = 'patrol';
    }
  }

  // 新怪 G：自爆熔蛛（高速逼近 + 蓄力自爆）
  private updateBomber(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    dx: number,
    dy: number,
    dist: number,
    speedMult: number
  ): void {
    this.stateTimer -= delta;
    if (this.state === 'patrol') {
      if (dist < 76 && Math.abs(dy) < 60) {
        this.state = 'telegraph';
        this.stateTimer = 620;
        body.setVelocityX(0);
        this.warnIcon.setVisible(true);
        this.sprite.setTint(0xff3838);
      } else if (dist < 360 && Math.abs(dy) < 110) {
        this.dir = dx >= 0 ? 1 : -1;
        body.setVelocityX(this.dir * 190 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      } else {
        if (this.sprite.x <= this.patrolMinX) this.dir = 1;
        if (this.sprite.x >= this.patrolMaxX) this.dir = -1;
        body.setVelocityX(this.dir * 95 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      }
    } else if (this.state === 'telegraph') {
      body.setVelocityX(0);
      const pulse = 1 + 0.25 * Math.sin(this.scene.time.now * 0.035);
      this.sprite.setScale(pulse * (this.isElite ? 1.18 : 1));
      if (this.stateTimer <= 0) {
        // 自爆！
        audio.playExplosion();
        const radius = 92;
        this.activeAttack = {
          rect: new Phaser.Geom.Rectangle(this.sprite.x - radius, this.sprite.y - radius, radius * 2, radius * 2),
          damage: this.contactDamage,
          sourceX: this.sprite.x,
          hitPlayer: false,
        };
        const ring = this.scene.add.circle(this.sprite.x, this.sprite.y, 18, 0xff5400, 0.75).setDepth(14);
        this.scene.tweens.add({
          targets: ring,
          scale: 5,
          alpha: 0,
          duration: 280,
          onComplete: () => ring.destroy(),
        });
        this.scene.cameras.main.shake(120, 0.007);
        this.state = 'swing';
        this.stateTimer = 90;
      }
    } else if (this.state === 'swing') {
      if (this.stateTimer <= 0) {
        this.die();
      }
    }
  }

  // 新怪 H：以太祭司（浮空 + 三发散射 + 近身瞬移拉开）
  private updateMage(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    playerX: number,
    playerY: number,
    dx: number,
    dist: number,
    speedMult: number
  ): void {
    this.hoverPhase += delta * 0.004;
    this.shootCooldown -= delta;
    this.blinkCooldown = Math.max(0, this.blinkCooldown - delta);

    if (dist < 110 && this.blinkCooldown <= 0) {
      this.blinkCooldown = 3400;
      const awayDir = dx >= 0 ? -1 : 1;
      const nx = Phaser.Math.Clamp(this.sprite.x + awayDir * 170, 80, this.scene.physics.world.bounds.width - 80);
      this.spawnBurst(this.sprite.x, this.sprite.y, 0x52e5ff);
      this.sprite.setPosition(nx, Math.max(140, this.originY - 20));
      this.spawnBurst(this.sprite.x, this.sprite.y, 0xc77dff);
    }

    const desiredX = dist < 440 ? this.originX + Math.sin(this.hoverPhase * 0.6) * 65 : this.originX;
    const desiredY = this.originY + Math.sin(this.hoverPhase) * 20;
    body.setVelocity((desiredX - this.sprite.x) * 2.2 * speedMult, (desiredY - this.sprite.y) * 2.2 * speedMult);
    this.sprite.setFlipX(dx < 0);

    if (dist < 490 && this.shootCooldown <= 0) {
      this.shootCooldown = this.isElite ? 1750 : 2250;
      const baseAngle = Math.atan2(playerY - this.sprite.y, playerX - this.sprite.x);
      [-0.24, 0, 0.24].forEach((offset) => {
        this.spawnBullet(this.sprite.x, this.sprite.y - 4, baseAngle + offset, 245, this.contactDamage, 0x52e5ff);
      });
    }
  }

  // 新怪 I：星穹狙击手（红线瞄准 + 高速狙击弹）
  private updateSniper(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    playerX: number,
    playerY: number,
    dx: number,
    dist: number
  ): void {
    body.setVelocityX(0);
    this.sprite.setFlipX(dx < 0);
    this.stateTimer -= delta;

    if (this.state === 'patrol') {
      this.clearLaserSight();
      this.shootCooldown -= delta;
      if (dist < 580 && this.shootCooldown <= 0) {
        this.state = 'telegraph';
        this.stateTimer = 850;
        this.aimAngle = Math.atan2(playerY - (this.sprite.y - 6), playerX - this.sprite.x);
        this.warnIcon.setVisible(true);
      }
    } else if (this.state === 'telegraph') {
      // 前 620ms 实时追踪，最后 230ms 锁定弹道方便玩家躲避或弹反
      if (this.stateTimer > 230) {
        this.aimAngle = Math.atan2(playerY - (this.sprite.y - 6), playerX - this.sprite.x);
      }
      this.clearLaserSight();
      const ex = this.sprite.x + Math.cos(this.aimAngle) * 560;
      const ey = this.sprite.y - 6 + Math.sin(this.aimAngle) * 560;
      const color = this.stateTimer <= 230 ? 0xffffff : 0xff2a55;
      this.laserSight = this.scene.add
        .line(0, 0, this.sprite.x, this.sprite.y - 6, ex, ey, color, 0.78)
        .setOrigin(0)
        .setDepth(10);

      if (this.stateTimer <= 0) {
        this.clearLaserSight();
        this.warnIcon.setVisible(false);
        audio.playSniperShot();
        this.spawnBullet(this.sprite.x, this.sprite.y - 6, this.aimAngle, 580, this.contactDamage, 0xff2a55);
        this.state = 'recover';
        this.stateTimer = 500;
        this.shootCooldown = this.isElite ? 1600 : 2100;
      }
    } else if (this.state === 'recover') {
      if (this.stateTimer <= 0) this.state = 'patrol';
    }
  }

  // 新怪 J：重甲巨锤兵（跳砸 + 双向震荡波）
  private updateBrute(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    dx: number,
    dy: number,
    dist: number,
    speedMult: number
  ): void {
    this.stateTimer -= delta;
    const onFloor = body.blocked.down || body.touching.down;

    if (this.state === 'patrol') {
      this.activeAttack = null;
      this.warnIcon.setVisible(false);
      if (dist < 260 && Math.abs(dy) < 110 && onFloor) {
        this.dir = dx >= 0 ? 1 : -1;
        this.sprite.setFlipX(this.dir < 0);
        this.state = 'telegraph';
        this.stateTimer = 520;
        body.setVelocityX(0);
        this.sprite.setTint(0xff5400);
        this.warnIcon.setVisible(true);
      } else if (dist < 360 && Math.abs(dy) < 120) {
        this.dir = dx >= 0 ? 1 : -1;
        body.setVelocityX(this.dir * 86 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      } else {
        if (this.sprite.x <= this.patrolMinX) this.dir = 1;
        if (this.sprite.x >= this.patrolMaxX) this.dir = -1;
        body.setVelocityX(this.dir * 52 * speedMult);
        this.sprite.setFlipX(this.dir < 0);
      }
    } else if (this.state === 'telegraph') {
      body.setVelocityX(0);
      if (this.stateTimer <= 0) {
        this.warnIcon.setVisible(false);
        this.restoreDefaultTint();
        this.state = 'leap';
        this.stateTimer = 900;
        body.setVelocity(this.dir * 210 * speedMult, -460);
      }
    } else if (this.state === 'leap') {
      if ((onFloor && body.velocity.y >= 0 && this.stateTimer < 780) || this.stateTimer <= 0) {
        // 落地重砸！
        audio.playBossSlam();
        this.scene.cameras.main.shake(130, 0.007);
        body.setVelocityX(0);
        this.activeAttack = {
          rect: new Phaser.Geom.Rectangle(this.sprite.x - 72, this.sprite.y - 10, 144, 52),
          damage: this.contactDamage,
          sourceX: this.sprite.x,
          hitPlayer: false,
        };
        // 两侧释放震荡波
        [-1, 1].forEach((d) => {
          const wave = this.enemyBullets.create(this.sprite.x + d * 28, this.sprite.y + 18, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
          wave.setDepth(9).setScale(0.75).setData('damage', Math.round(this.contactDamage * 0.85)).setData('reflected', false);
          const wb = wave.body as Phaser.Physics.Arcade.Body;
          wb.setAllowGravity(false);
          wb.setVelocityX(d * 290);
          this.scene.time.delayedCall(1500, () => {
            if (wave.active) wave.destroy();
          });
        });
        this.state = 'swing';
        this.stateTimer = 140;
      }
    } else if (this.state === 'swing') {
      if (this.stateTimer <= 0) {
        this.activeAttack = null;
        this.state = 'recover';
        this.stateTimer = 920;
      }
    } else if (this.state === 'recover') {
      body.setVelocityX(body.velocity.x * 0.8);
      if (this.stateTimer <= 0) this.state = 'patrol';
    }
  }

  private triggerEliteMiniSkill(playerX: number, playerY: number): void {
    if (!this.eliteAffix || this.isDead) return;
    const tint = AFFIX_TINT[this.eliteAffix];
    this.warnIcon.setText('⚡').setVisible(true);
    this.spawnBurst(this.sprite.x, this.sprite.y, tint);

    this.scene.time.delayedCall(420, () => {
      if (this.isDead || !this.sprite.active) return;
      this.warnIcon.setText('!').setVisible(false);
      if (this.eliteAffix === 'iron') {
        // 霸体精英技：双向强力震荡波
        [-1, 1].forEach((d) => {
          const wave = this.enemyBullets.create(this.sprite.x + d * 24, this.sprite.y + 12, 'boss_shockwave') as Phaser.Physics.Arcade.Image;
          wave.setDepth(9).setScale(0.85).setTint(0xffbe0b).setData('damage', this.contactDamage).setData('reflected', false);
          const wb = wave.body as Phaser.Physics.Arcade.Body;
          wb.setAllowGravity(false);
          wb.setVelocityX(d * 320);
          this.scene.time.delayedCall(1500, () => {
            if (wave.active) wave.destroy();
          });
        });
      } else {
        // 炽焰/迅雷/寒霜精英技：5 发扇形元素弹幕
        const baseAngle = Math.atan2(playerY - this.sprite.y, playerX - this.sprite.x);
        [-0.5, -0.25, 0, 0.25, 0.5].forEach((off) => {
          this.spawnBullet(this.sprite.x, this.sprite.y - 4, baseAngle + off, 275, Math.round(this.contactDamage * 0.85), tint);
        });
      }
    });
  }

  private spawnBullet(x: number, y: number, angle: number, speed: number, damage: number, tint?: number): void {
    const bullet = this.enemyBullets.create(x, y, 'enemy_bullet') as Phaser.Physics.Arcade.Image;
    bullet.setDepth(9);
    if (tint) bullet.setTint(tint);
    bullet.setData('damage', damage);
    bullet.setData('reflected', false);
    const bBody = bullet.body as Phaser.Physics.Arcade.Body;
    bBody.setAllowGravity(false);
    bBody.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.scene.time.delayedCall(2800, () => {
      if (bullet.active) bullet.destroy();
    });
  }

  private spawnEnemySlash(x: number, y: number, tint: number, scale: number): void {
    const arc = this.scene.add
      .image(x, y, 'slash_arc')
      .setFlipX(this.dir < 0)
      .setTint(tint)
      .setScale(scale)
      .setDepth(11);
    this.scene.tweens.add({
      targets: arc,
      alpha: 0,
      duration: 140,
      onComplete: () => arc.destroy(),
    });
  }

  private spawnBurst(x: number, y: number, tint: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.scene.add.image(x, y, 'spark').setTint(tint).setDepth(12);
      this.scene.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-34, 34),
        y: y + Phaser.Math.Between(-34, 34),
        alpha: 0,
        duration: 240,
        onComplete: () => p.destroy(),
      });
    }
  }

  private clearLaserSight(): void {
    if (this.laserSight) {
      this.laserSight.destroy();
      this.laserSight = null;
    }
  }

  public takeDamage(
    damage: number,
    knockbackX: number,
    heavy: boolean,
    attackerX?: number,
    breaksShield = false,
    isDot = false,
    knockbackY?: number
  ): boolean {
    if (this.isDead) return false;

    // 感电状态易伤 +15%
    let finalDmg = this.shockTimer > 0 && !isDot ? Math.round(damage * 1.15) : damage;
    let blockedByShield = false;

    if (this.type === 'shield' && !heavy && !breaksShield && !isDot && this.staggerTimer <= 0 && attackerX !== undefined) {
      const attackFromFront = (this.dir > 0 && attackerX > this.sprite.x) || (this.dir < 0 && attackerX < this.sprite.x);
      if (attackFromFront) {
        finalDmg = Math.max(3, Math.round(finalDmg * 0.25));
        blockedByShield = true;
      }
    }

    this.hp = Math.max(0, this.hp - finalDmg);
    if (!isDot) {
      if (blockedByShield) audio.playParry();
      else audio.playHit(heavy);
    }

    const barW = this.type === 'brute' || this.isElite ? 50 : 36;
    const ratio = this.hp / this.maxHp;
    this.hpBarFill.setDisplaySize(Math.max(0, barW * ratio), 3);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!isDot && this.type !== 'turret' && this.type !== 'sniper') {
      const kbMult = this.type === 'brute' ? 0.35 : blockedByShield ? 0.25 : 1;
      const defaultVy = this.type === 'drone' || this.type === 'mage' ? -35 : heavy ? -135 : -55;
      const vy = knockbackY !== undefined ? knockbackY * (this.type === 'brute' ? 0.45 : 1) : defaultVy;
      body.setVelocity(knockbackX * kbMult, vy);
    }

    if (!isDot && this.type !== 'turret') {
      const hasSuperArmor = this.eliteAffix === 'iron' && !heavy && !breaksShield;
      if (!hasSuperArmor) {
        const stunMs =
          this.type === 'shield' || breaksShield
            ? 560
            : knockbackY !== undefined && knockbackY <= -280
              ? 500
              : heavy
                ? 300
                : 150;
        this.staggerTimer = Math.max(this.staggerTimer, stunMs);
        if (heavy || breaksShield || (knockbackY !== undefined && knockbackY <= -280)) {
          this.activeAttack = null;
          this.warnIcon.setVisible(false);
          this.clearLaserSight();
        }
      }
    }

    if (!isDot) {
      this.sprite.setTintFill(0xffffff);
      this.scene.time.delayedCall(90, () => {
        if (this.sprite.active) {
          if (this.staggerTimer > 0) this.sprite.setTint(0xffe066);
          else if (this.state === 'telegraph' || this.state === 'windup') this.sprite.setTint(0xff595e);
          else this.restoreDefaultTint();
        }
      });
    } else {
      this.spawnBurst(this.sprite.x, this.sprite.y, 0xff6b35);
    }

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  public killByAbyss(): boolean {
    if (this.isDead) return false;
    this.hp = 0;
    this.die();
    return true;
  }

  private die(): void {
    this.isDead = true;
    this.activeAttack = null;
    this.clearLaserSight();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    this.warnIcon.destroy();
    this.statusText.destroy();
    if (this.eliteAura) {
      this.eliteAura.destroy();
      this.eliteAura = null;
    }

    for (let i = 0; i < (this.isElite ? 16 : 10); i++) {
      const p = this.scene.add.image(this.sprite.x, this.sprite.y, 'spark');
      p.setTint(this.isElite ? 0xffbe0b : 0xff9f43);
      p.setDepth(13);
      this.scene.tweens.add({
        targets: p,
        x: this.sprite.x + Phaser.Math.Between(-55, 55),
        y: this.sprite.y + Phaser.Math.Between(-60, 25),
        alpha: 0,
        scale: 0.2,
        duration: 420,
        onComplete: () => p.destroy(),
      });
    }

    this.sprite.destroy();
  }
}

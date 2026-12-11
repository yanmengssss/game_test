import Phaser from 'phaser';
import { Player } from './Player';

export interface BossInteractable {
  id: string;
  sprite: Phaser.Physics.Arcade.Image | Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  pogoable?: boolean;
  isDestroyed: boolean;
  onHit(damage: number, heavy: boolean, isDownSlash?: boolean): void;
}

export interface BossHudPayload {
  visible: boolean;
  name: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  phaseLabel?: string;
  shieldRatio?: number;
}

export interface IBoss {
  id: string;
  name: string;
  sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  contactDamage: number;
  phase: 1 | 2;
  isDead: boolean;
  active: boolean;
  canParryContact: boolean;
  activate(): void;
  stagger(ms?: number): void;
  update(delta: number, playerX: number, playerY: number, frozen: boolean, player: Player): void;
  takeDamage(damage: number, heavy: boolean): boolean;
  onReflectedBulletHit?(damage: number): void;
  getInteractables(): BossInteractable[];
  emitHud(): void;
  cleanup(): void;
}

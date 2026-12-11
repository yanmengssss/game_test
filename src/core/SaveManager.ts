import { WeaponId } from '../data/weapons';
import { RelicId } from '../data/relics';

export interface SaveData {
  embers: number;
  hpLevel: number;
  atkLevel: number;
  critLevel: number;
  energyLevel: number;
  speedLevel: number;
  flaskLevel: number;
  overdriveLevel: number;
  doubleJumpUnlocked: boolean;
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  unlockedRelics: RelicId[];
  equippedRelics: RelicId[];
  chapterCleared: number;
  currentChapter: number;
  kills: number;
  storyFlags: Record<string, boolean>;
}

const SAVE_KEY = 'ember_echo_save_v2';
const LEGACY_KEY = 'ember_echo_save_v1';

export const DEFAULT_SAVE: SaveData = {
  embers: 30,
  hpLevel: 0,
  atkLevel: 0,
  critLevel: 0,
  energyLevel: 0,
  speedLevel: 0,
  flaskLevel: 0,
  overdriveLevel: 0,
  doubleJumpUnlocked: false,
  equippedWeapon: 'katana',
  unlockedWeapons: ['katana'],
  weaponLevels: {
    katana: 1,
    bow: 1,
    spear: 1,
    hammer: 1,
  },
  unlockedRelics: [],
  equippedRelics: [],
  chapterCleared: 0,
  currentChapter: 1,
  kills: 0,
  storyFlags: {},
};

export class SaveManager {
  private static workingState: SaveData | null = null;

  static hasSave(): boolean {
    return localStorage.getItem(SAVE_KEY) !== null || localStorage.getItem(LEGACY_KEY) !== null;
  }

  static loadCommitted(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_KEY);
      if (!raw) return this.cloneDefault();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const legacyMap: Record<string, WeaponId> = {
        sword: 'katana',
        twinblades: 'bow',
        scythe: 'spear',
        hammer: 'hammer',
        katana: 'katana',
        bow: 'bow',
        spear: 'spear',
      };
      const rawUnlocked = Array.isArray(parsed.unlockedWeapons) ? parsed.unlockedWeapons : ['katana'];
      const mappedUnlocked = Array.from(
        new Set(rawUnlocked.map((w) => legacyMap[String(w)] ?? 'katana'))
      ) as WeaponId[];
      const unlockedWeapons: WeaponId[] = mappedUnlocked.length > 0 ? mappedUnlocked : ['katana'];
      const mappedEquip = parsed.equippedWeapon ? legacyMap[String(parsed.equippedWeapon)] : 'katana';
      const equippedWeapon: WeaponId =
        mappedEquip && unlockedWeapons.includes(mappedEquip) ? mappedEquip : 'katana';

      const mappedLevels: Record<WeaponId, number> = { ...DEFAULT_SAVE.weaponLevels };
      if (parsed.weaponLevels && typeof parsed.weaponLevels === 'object') {
        Object.entries(parsed.weaponLevels).forEach(([k, v]) => {
          const nk = legacyMap[k];
          if (nk && typeof v === 'number') {
            mappedLevels[nk] = Math.max(mappedLevels[nk], v);
          }
        });
      }

      return {
        ...this.cloneDefault(),
        ...parsed,
        equippedWeapon,
        unlockedWeapons: [...unlockedWeapons],
        weaponLevels: mappedLevels,
        unlockedRelics: Array.isArray(parsed.unlockedRelics) ? [...parsed.unlockedRelics] : [],
        equippedRelics: Array.isArray(parsed.equippedRelics) ? [...parsed.equippedRelics].slice(0, 3) : [],
        storyFlags: { ...(parsed.storyFlags ?? {}) },
      };
    } catch {
      return this.cloneDefault();
    }
  }

  static load(): SaveData {
    if (!this.workingState) {
      this.workingState = this.loadCommitted();
    }
    return this.clone(this.workingState);
  }

  static updateSession(data: SaveData): void {
    this.workingState = this.clone(data);
  }

  static commit(data: SaveData): void {
    this.workingState = this.clone(data);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.workingState));
    } catch {
      // Ignore storage quota errors
    }
  }

  static save(data: SaveData): void {
    this.commit(data);
  }

  static rollback(): SaveData {
    this.workingState = this.loadCommitted();
    return this.clone(this.workingState);
  }

  static reset(): SaveData {
    const fresh = this.cloneDefault();
    this.commit(fresh);
    return fresh;
  }

  private static clone(data: SaveData): SaveData {
    return {
      ...data,
      unlockedWeapons: [...data.unlockedWeapons],
      weaponLevels: { ...data.weaponLevels },
      unlockedRelics: [...data.unlockedRelics],
      equippedRelics: [...data.equippedRelics],
      storyFlags: { ...data.storyFlags },
    };
  }

  private static cloneDefault(): SaveData {
    return {
      ...DEFAULT_SAVE,
      unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
      weaponLevels: { ...DEFAULT_SAVE.weaponLevels },
      unlockedRelics: [],
      equippedRelics: [],
      storyFlags: {},
    };
  }
}

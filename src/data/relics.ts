export type RelicId =
  | 'vampiric_ember'
  | 'thunder_charm'
  | 'flame_oil'
  | 'frost_core'
  | 'parry_master'
  | 'greed_core'
  | 'berserker_sigil'
  | 'shadow_cloak';

export interface RelicDef {
  id: RelicId;
  name: string;
  icon: string;
  cost: number;
  desc: string;
}

export const RELICS: RelicDef[] = [
  {
    id: 'vampiric_ember',
    name: '嗜血余烬',
    icon: '🩸',
    cost: 40,
    desc: '每击败一名敌人立即回复 5 点生命值，提供稳定探索续航。',
  },
  {
    id: 'thunder_charm',
    name: '雷霆护符',
    icon: '⚡',
    cost: 55,
    desc: '每第 4 次命中敌人时引动连锁闪电，对周围敌人造成额外电击伤害。',
  },
  {
    id: 'flame_oil',
    name: '炽焰刀油',
    icon: '🔥',
    cost: 45,
    desc: '所有近战攻击都会对敌人施加「灼烧」，持续造成火焰伤害。',
  },
  {
    id: 'frost_core',
    name: '寒霜核心',
    icon: '❄️',
    cost: 45,
    desc: '所有武器技能（Q/W/E）命中时施加「冰蚀」，使敌人移速与攻速降低 40%。',
  },
  {
    id: 'parry_master',
    name: '弹反大师',
    icon: '🛡️',
    cost: 50,
    desc: '完美弹反窗口延长 +70ms，弹反成功时爆发冲击波伤害周围敌人。',
  },
  {
    id: 'greed_core',
    name: '贪婪炉核',
    icon: '💎',
    cost: 35,
    desc: '击败敌人、开启宝箱与试炼房获得的余烬碎片额外 +35%。',
  },
  {
    id: 'berserker_sigil',
    name: '狂战印记',
    icon: '💀',
    cost: 60,
    desc: '所有攻击伤害提升 +22%，但自身受到的伤害也会提高 +25%。',
  },
  {
    id: 'shadow_cloak',
    name: '疾影披风',
    icon: '🌪️',
    cost: 55,
    desc: '冲刺时在原地留下余烬残影炸弹，短暂延迟后爆炸伤敌。',
  },
];

export const MAX_EQUIPPED_RELICS = 3;

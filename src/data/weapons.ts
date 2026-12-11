export type WeaponId = 'katana' | 'bow' | 'spear' | 'hammer';

export interface SkillMeta {
  name: string;
  cdMs: number;
  desc: string;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  subtitle: string;
  icon: string;
  unlockCost: number;
  maxLevel: number;
  comboSteps: number;
  atkMult: number;
  cooldownBase: number;
  finisherCooldown: number;
  rangeW: number;
  rangeH: number;
  knockback: number;
  critBonus: number;
  ultGain: number;
  breaksShield: boolean;
  lifesteal: number;
  element: 'none' | 'shock' | 'burn' | 'frost';
  slashTint: number;
  finisherTint: number;
  passiveName: string;
  passiveDesc: string;
  skillQ: SkillMeta;
  skillW: SkillMeta;
  skillE: SkillMeta;
  ultR: {
    name: string;
    desc: string;
  };
  desc: string;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  katana: {
    id: 'katana',
    name: '绯焰太刀',
    subtitle: '居合印记 · 极速连斩',
    icon: '⚔️',
    unlockCost: 0,
    maxLevel: 6,
    comboSteps: 3,
    atkMult: 1.0,
    cooldownBase: 165,
    finisherCooldown: 270,
    rangeW: 82,
    rangeH: 56,
    knockback: 130,
    critBonus: 0.1,
    ultGain: 6,
    breaksShield: false,
    lifesteal: 0,
    element: 'none',
    slashTint: 0xff8c42,
    finisherTint: 0xff2a55,
    passiveName: '绯红印记',
    passiveDesc: '普攻第 3 击与 [Q] 会标记敌人，[E] 可引爆全场印记造成额外爆裂伤害。',
    skillQ: {
      name: '燕返突刺',
      cdMs: 4000,
      desc: '高速突刺贯穿敌阵，拉近身位并对路径敌人施加「绯红印记」。',
    },
    skillW: {
      name: '绯焰升龙',
      cdMs: 5000,
      desc: '短暂霸体向上挑斩，将敌人高高挑飞，可瞬间接跳起空连。',
    },
    skillE: {
      name: '影步居合',
      cdMs: 6500,
      desc: '短无敌后撤蓄刀，闪现穿刺 210px 并在 0.3s 后引爆斩线与全场印记！',
    },
    ultR: {
      name: '樱华·次元斩',
      desc: '前方大范围打出 8 段极速交叉次元斩，最后收刀一闪全屏引爆！',
    },
    desc: '凌厉的拔刀太刀，第 3 击自动触发「居合穿身斩」穿透敌阵。',
  },
  bow: {
    id: 'bow',
    name: '逐风长弓',
    subtitle: '纯远程风筝 · 陷阱狙击',
    icon: '🏹',
    unlockCost: 25,
    maxLevel: 6,
    comboSteps: 3,
    atkMult: 0.82,
    cooldownBase: 215,
    finisherCooldown: 300,
    rangeW: 60,
    rangeH: 48,
    knockback: 90,
    critBonus: 0.12,
    ultGain: 5,
    breaksShield: false,
    lifesteal: 0,
    element: 'shock',
    slashTint: 0x52e5ff,
    finisherTint: 0xffe066,
    passiveName: '风行蓄势',
    passiveDesc: '第 3 箭自动强化为穿透雷爆箭；空中射箭附带轻微滞空，便于拉扯风筝。',
    skillQ: {
      name: '后跳散射',
      cdMs: 4000,
      desc: '向后空翻拉开安全距离，同时朝斜下方扇形射出 5 支感电散箭。',
    },
    skillW: {
      name: '雷霆绊索',
      cdMs: 6000,
      desc: '在前方布设电磁陷阱，敌人踩中触发雷爆并强力禁锢 1.2 秒！',
    },
    skillE: {
      name: '贯星狙击',
      cdMs: 7000,
      desc: '短暂架弓蓄力，射出贯穿全屏的超高速雷光狙击箭，破盾且必暴！',
    },
    ultR: {
      name: '苍穹星落',
      desc: '跃至半空展开巨型天幕箭阵，倾泻 20 支雷电箭雨覆盖轰炸！',
    },
    desc: '纯远程高速射箭流派，善用后跳散射与雷霆陷阱掌控距离。',
  },
  spear: {
    id: 'spear',
    name: '苍穹长枪',
    subtitle: '超长手长 · 龙骑旋风',
    icon: '🔱',
    unlockCost: 35,
    maxLevel: 6,
    comboSteps: 3,
    atkMult: 0.92,
    cooldownBase: 195,
    finisherCooldown: 310,
    rangeW: 138,
    rangeH: 38,
    knockback: 140,
    critBonus: 0.1,
    ultGain: 6,
    breaksShield: false,
    lifesteal: 1,
    element: 'frost',
    slashTint: 0x52e5ff,
    finisherTint: 0xc77dff,
    passiveName: '枪尖破绽',
    passiveDesc: '用枪尖远端命中敌人时暴击率大幅提升，并稳定施加「冰蚀」减速。',
    skillQ: {
      name: '破军冲锋',
      cdMs: 4500,
      desc: '挺枪长距离直线冲锋，将沿途敌人一路贯穿推击并击碎护盾。',
    },
    skillW: {
      name: '龙骑坠击',
      cdMs: 5500,
      desc: '撑枪跃至高空后斜向极速俯冲砸地，引发大范围冰蚀贯穿冲击！',
    },
    skillE: {
      name: '旋风护体',
      cdMs: 6500,
      desc: '展开 1.2 秒可自由移动的旋风枪舞，持续切割并绞碎靠近的敌方弹幕！',
    },
    ultR: {
      name: '苍穹陨龙枪',
      desc: '召唤巨型星穹光枪从天而降轰击战场，并留下持续 3 秒的极寒领域！',
    },
    desc: '拥有全武器最远的 138px 直线突刺，第 3 击触发「百烈三连刺」。',
  },
  hammer: {
    id: 'hammer',
    name: '熔核巨锤',
    subtitle: '霸体碎甲 · 火山末日',
    icon: '🔨',
    unlockCost: 45,
    maxLevel: 6,
    comboSteps: 2,
    atkMult: 1.45,
    cooldownBase: 295,
    finisherCooldown: 400,
    rangeW: 98,
    rangeH: 76,
    knockback: 300,
    critBonus: 0.08,
    ultGain: 9,
    breaksShield: true,
    lifesteal: 0,
    element: 'burn',
    slashTint: 0xff6b35,
    finisherTint: 0xff2a00,
    passiveName: '炉心过热',
    passiveDesc: '每 3 次攻击蓄满炉心过热，下次技能范围与伤害大幅强化并必定灼烧！',
    skillQ: {
      name: '裂地冲击波',
      cdMs: 4500,
      desc: '重锤砸地向前轰出穿透岩浆震荡波，远程起手并直接破盾。',
    },
    skillW: {
      name: '熔核大风车',
      cdMs: 6000,
      desc: '获得霸体与 30% 减伤，高速旋转巨锤 1.2 秒（可移动）击飞周围敌人！',
    },
    skillE: {
      name: '撼地跳砸',
      cdMs: 7000,
      desc: '霸体跃起猛砸地面引发 175px 地震波，破盾并强力晕眩 1 秒！',
    },
    ultR: {
      name: '熔核火山末日',
      desc: '砸碎地脉连续喷发 6 座冲天火山火柱，随后天降熔岩陨石雨清场！',
    },
    desc: '沉重狂暴的破盾重锤，第 2 击重砸会自动在前方地面震出熔岩尖刺。',
  },
};

export const WEAPON_ORDER: WeaponId[] = ['katana', 'bow', 'spear', 'hammer'];

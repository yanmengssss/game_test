export interface DialogueChoice {
  label: string;
  nextIndex?: number;
  flag?: string;
  rewardEmbers?: number;
  replyText: string;
  replySpeaker?: string;
  replyPortrait?: string;
}

export interface DialogueLine {
  speaker: string;
  portrait: string;
  text: string;
  choices?: DialogueChoice[];
}

export interface StoryScript {
  id: string;
  lines: DialogueLine[];
}

export const STORIES: Record<string, StoryScript> = {
  intro: {
    id: 'intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '🔥',
        text: '百年前，维系机械浮空城运转的「原初炉心」骤然熄灭。昔日的守卫被暴走的余烬吞噬，化作游荡在遗迹中的铁锈怪物。',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '……炉心的微光还残留在胸口。我的记忆支离破碎，但双脚记得向上的路。',
      },
      {
        speaker: '系统提示',
        portrait: '📜',
        text: 'A/D 移动，Space 跳跃，左键/J 武器普攻，Q/W/E 三大武器小技能，R 终极大招（满能量释放），S 精准弹反，F 打药回血，Shift/右键 冲刺，1-4/Tab 切武，G 开箱交互，Esc 营地强化！',
      },
    ],
  },
  npc_vera: {
    id: 'npc_vera',
    lines: [
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '竟然还有未完全失控的炉心人偶……你醒得太晚，也醒得恰好。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '矿道尽头的升降梯被「锈铁掘墓者」堵死了。它曾是深层矿井的锻造长，如今只剩狂暴的余烬驱动着那柄巨锤。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '在你去面对它之前，告诉我——你为何还要向上攀登？',
        choices: [
          {
            label: '「我要重燃原初炉心，让这座城市醒来。」',
            flag: 'vow_rekindle',
            rewardEmbers: 25,
            replySpeaker: '引路人 · 维拉',
            replyPortrait: '🕯️',
            replyText: '真是令人怀念的回答……拿上这些余烬碎片吧（+25 余烬），按 Esc 随时可以在营地强化自身。记住：看到掘墓者全身泛红蓄力时，用冲刺穿过去！',
          },
          {
            label: '「我只想找回自己失去的记忆。」',
            flag: 'vow_memory',
            rewardEmbers: 25,
            replySpeaker: '引路人 · 维拉',
            replyPortrait: '🕯️',
            replyText: '诚实的旅人。记忆就藏在那些守门巨像的炉核里……收下这些余烬碎片（+25 余烬），去击败掘墓者，夺回第一块记忆残片吧。',
          },
        ],
      },
    ],
  },
  boss_intro: {
    id: 'boss_intro',
    lines: [
      {
        speaker: '锈铁掘墓者',
        portrait: '👹',
        text: '轰隆——！又一具逃出熔炉的废铁……滚回矿坑里去吧！',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '升降梯就在它身后。看清它的重锤前摇，趁硬直反击！',
      },
    ],
  },
  boss_phase2: {
    id: 'boss_phase2',
    lines: [
      {
        speaker: '锈铁掘墓者',
        portrait: '🔥',
        text: '炉核……过载了！！尝尝深层矿井的余烬震荡吧！！',
      },
    ],
  },
  boss_victory: {
    id: 'boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第一章',
        portrait: '💎',
        text: '随着巨锤轰然倒地，一缕炽热的记忆涌入你的炉核——“他们不是在拯救炉心，而是在用活人的记忆延续永恒……”',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '你做到了！通往第二章「钟楼废墟」的升降梯已经重启。先整备好你的装备，真正的真相还在上方等着你。',
      },
    ],
  },
  lore_mine: {
    id: 'lore_mine',
    lines: [
      {
        speaker: '矿井石碑 · 残缺日志',
        portrait: '🪨',
        text: '「第 412 日：炉心输出再次骤降。议会下令封锁下层矿井，将所有报废的机械人偶投入熔炉——但仍有零星人偶在灰烬中保留了自我意识。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '原来我也是被丢进深渊的“残次品”之一……（获得 +20 余烬碎片）',
      },
    ],
  },
  ch2_intro: {
    id: 'ch2_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '🕰️',
        text: '升降梯冲破厚重铁门，凛冽的夜风灌入视野。巨大的黄铜齿轮在半空缓慢咬合——这里曾是掌控浮空城时间秩序的「钟楼废墟」。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '小心脚下那些仍在运转的齿轮平台。议会派出的「重盾时计护卫」正面极难击穿，试着用重斩、剑气或冲刺绕背对付它们！',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '钟楼顶端盘踞着「失序时计师」。它能撕裂时间并倾泻以太弹幕——记住，你的武器可以劈碎弹幕，按 S 完美弹反甚至能将弹幕反敬给它！',
      },
    ],
  },
  lore_clocktower: {
    id: 'lore_clocktower',
    lines: [
      {
        speaker: '钟楼铭文 · 议会密令',
        portrait: '📜',
        text: '「原初炉心早已无法依靠矿石维持。唯有抽取居民的记忆与时间，方能让浮空城永悬高天。失序时计师将永远守卫钟楼，直至时间尽头。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '以整座城市的记忆为燃料……难怪这里只剩下空壳和回响。（获得 +30 余烬碎片）',
      },
    ],
  },
  ch2_boss_intro: {
    id: 'ch2_boss_intro',
    lines: [
      {
        speaker: '失序时计师',
        portrait: '⏳',
        text: '嘀嗒……嘀嗒……一具脱离时间轨道的残破人偶，竟敢踏足钟楼之巅？',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '把被窃取的记忆还给这座城市。你的时间，到此为止！',
      },
    ],
  },
  ch2_boss_phase2: {
    id: 'ch2_boss_phase2',
    lines: [
      {
        speaker: '失序时计师',
        portrait: '⚡',
        text: '不可能！我的指针正在逆转——展开「时序过载」，将你抹除在时间缝隙之中！！',
      },
    ],
  },
  ch2_boss_victory: {
    id: 'ch2_boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第二章',
        portrait: '💎',
        text: '破碎的怀表化作星尘涌入你的胸口。你终于记起了自己的名字——你曾是守卫原初炉心的第一骑士，因反抗记忆收割而被亲手摧毁。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '钟楼的齿轮彻底停息了……下一站是热浪滚滚的第三章「熔炉深渊」，去切断议会抽取记忆的熔炉管道吧！',
      },
    ],
  },
  ch3_intro: {
    id: 'ch3_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '🌋',
        text: '穿过钟楼暗道，灼热的蒸汽扑面而来。这里是浮空城的心脏供能层——「熔炉深渊」。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '善用绿色的「蒸汽弹跳垫」跃过岩浆峡谷，踩上裂纹踏板后要立刻起跳！深处守着「熔火锻造主」。',
      },
    ],
  },
  lore_forge: {
    id: 'lore_forge',
    lines: [
      {
        speaker: '熔炉石碑 · 锻造记录',
        portrait: '🪨',
        text: '「记忆在千度熔炉中化作金色余烬。第一骑士曾试图砸毁管道，却被锻造主与审判官联手镇压。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '这一次，没有人能再拦住我。（获得 +35 余烬碎片）',
      },
    ],
  },
  ch3_boss_intro: {
    id: 'ch3_boss_intro',
    lines: [
      {
        speaker: '熔火锻造主',
        portrait: '🔥',
        text: '叛逃的第一骑士……竟敢回到熔炉面前！让我把你重新回炉重造！',
      },
    ],
  },
  ch3_boss_phase2: {
    id: 'ch3_boss_phase2',
    lines: [
      {
        speaker: '熔火锻造主',
        portrait: '🌋',
        text: '熔炉全开！！让炽焰吞噬你吧！！',
      },
    ],
  },
  ch3_boss_victory: {
    id: 'ch3_boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第三章',
        portrait: '💎',
        text: '供能管道轰然断裂，熔炉的咆哮逐渐平息。前方星光倾泻——通往第四章「星穹回廊」的跃迁门已经开启。',
      },
    ],
  },
  ch4_intro: {
    id: 'ch4_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '🌌',
        text: '踏入云端之上的紫金圣殿「星穹回廊」，空气中漂浮着闪耀的「以太冲刺水晶」。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '触碰或斩击空中的蓝色水晶，可瞬间刷新你的冲刺与二段跳！跨越星穹深渊，击败「圣殿审判官」就能直抵王座！',
      },
    ],
  },
  lore_astral: {
    id: 'lore_astral',
    lines: [
      {
        speaker: '星穹铭文 · 最后的遗言',
        portrait: '📜',
        text: '「当炉心彻底熄灭，浮空城将缓缓降落大地，人们虽失去永恒，却能重获自由的明天。但王座上的王者不愿放手。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '原来如此……真正的抉择，就在王座之上。（获得 +40 余烬碎片）',
      },
    ],
  },
  ch4_boss_intro: {
    id: 'ch4_boss_intro',
    lines: [
      {
        speaker: '圣殿审判官',
        portrait: '⚖️',
        text: '以星穹议会之名，宣告异端骑士的终结！',
      },
    ],
  },
  ch4_boss_phase2: {
    id: 'ch4_boss_phase2',
    lines: [
      {
        speaker: '圣殿审判官',
        portrait: '✨',
        text: '星光裁决——降临！！',
      },
    ],
  },
  ch4_boss_victory: {
    id: 'ch4_boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第四章',
        portrait: '💎',
        text: '圣殿大门轰然洞开。猩红与暗金交织的终焉之路尽头，便是第五章——「余烬王座」。',
      },
    ],
  },
  ch5_intro: {
    id: 'ch5_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '👑',
        text: '第五章「余烬王座」。整座浮空城在风中颤鸣，所有的机关、守卫与记忆都在此汇合。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '这就是最后一战了，零号。王座尽头等待着「熄灭之王」。愿你的剑锋与意志直至终焉！',
      },
    ],
  },
  ch5_boss_intro: {
    id: 'ch5_boss_intro',
    lines: [
      {
        speaker: '熄灭之王',
        portrait: '👑',
        text: '你终于回来了，我的第一骑士。跨过五重试炼，你是来继承我的王座，还是来终结这座永恒之城？',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '拔剑吧。答案，在剑锋相交之后！',
      },
    ],
  },
  ch5_boss_phase2: {
    id: 'ch5_boss_phase2',
    lines: [
      {
        speaker: '熄灭之王',
        portrait: '🔥',
        text: '好样的！！那就接下原初炉心最后的余晖吧！！',
      },
    ],
  },
  ch5_ending: {
    id: 'ch5_ending',
    lines: [
      {
        speaker: '熄灭之王',
        portrait: '👑',
        text: '……我败了。炉心的权柄如今交到你手中。第一骑士啊，做出你的最终抉择吧——',
        choices: [
          {
            label: '【结局 A】彻底熄灭炉心，让浮空城降落大地，归还所有人的记忆与自由。',
            flag: 'ending_extinguish',
            replySpeaker: '终章 · 自由黎明',
            replyPortrait: '🌅',
            replyText: '你挥剑斩断了最后的余烬锁链。浮空城缓缓降落于青翠大地，无数记忆化作暖风归还人间。属于机械与枷锁的时代，就此落幕。',
          },
          {
            label: '【结局 B】以自身炉核为薪，独自重燃原初炉心，守护浮空城继续翱翔天际。',
            flag: 'ending_rekindle',
            replySpeaker: '终章 · 孤灯守望',
            replyPortrait: '🔥',
            replyText: '你走上王座，将自己的记忆投入炉心。耀眼的金色火焰重新点亮天际，人们免于流离，而你化作永不熄灭的回响，默默守望苍穹。',
          },
        ],
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '等等……王座地底的封印裂开了！冷却核心「寒霜冰窟」正在释放古老的失控回响——如果你还想探寻原初炉心的终极秘密，新的深层章节已向你敞开！',
      },
    ],
  },
  ch6_intro: {
    id: 'ch6_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '❄️',
        text: '王座之下的冰封甬道轰然开启。这里是为原初炉心散热的深层「寒霜冰窟」，连空气都凝结着刺骨的以太霜晶。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '注意脚下泛着浅蓝光泽的「寒冰滑面」，在冰面上惯性极大，起跳与冲刺都需要提前预判！深处沉睡着「永冬织霜者」。',
      },
    ],
  },
  lore_frost: {
    id: 'lore_frost',
    lines: [
      {
        speaker: '冰封石碑 · 冷却日志',
        portrait: '🧊',
        text: '「为防止炉心过热，议会将无法消化的痛苦记忆全部冰封于此。历经百年，这些寒霜记忆已孕育出独立的意志。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '被遗弃的记忆在这里冻结成了永恒的寒冬……（获得 +45 余烬碎片）',
      },
    ],
  },
  ch6_boss_intro: {
    id: 'ch6_boss_intro',
    lines: [
      {
        speaker: '永冬织霜者',
        portrait: '❄️',
        text: '炽热的炉心火种……竟敢踏入寂静冰原？就让万载霜华冻结你的心跳吧！',
      },
    ],
  },
  ch6_boss_phase2: {
    id: 'ch6_boss_phase2',
    lines: [
      {
        speaker: '永冬织霜者',
        portrait: '🌨️',
        text: '绝对零度展开！！一切余烬皆归冰寂！！',
      },
    ],
  },
  ch6_boss_victory: {
    id: 'ch6_boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第六章',
        portrait: '💎',
        text: '冰晶轰然崩解，一道紫蓝色的空间裂缝在冰窟尽头张开——通往第七章「虚空裂隙」的入口显现了。',
      },
    ],
  },
  ch7_intro: {
    id: 'ch7_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '🌀',
        text: '穿过时空裂缝，重力变得轻盈而诡谲。这里是浮空城与虚无边界交汇的「虚空裂隙」。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '利用紫蓝色的「裂隙传送门」瞬间跨越绝壁，在「低重力虚空场」中你能跃得更高、滞空更久！警惕盘踞尽头的「虚空吞噬者」。',
      },
    ],
  },
  lore_void: {
    id: 'lore_void',
    lines: [
      {
        speaker: '虚空碑文 · 观测者手记',
        portrait: '🌀',
        text: '「浮空城之所以能悬浮百年，是因为原初炉心一直在向虚空借取能量。如今债期已至，虚空正在反噬核心。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '原来真正的源头在裂隙彼端……必须彻底了结这一切。（获得 +50 余烬碎片）',
      },
    ],
  },
  ch7_boss_intro: {
    id: 'ch7_boss_intro',
    lines: [
      {
        speaker: '虚空吞噬者',
        portrait: '👁️',
        text: '微小的火光……你的存在正在扰乱虚空的静默。化作尘埃，归于虚无吧！',
      },
    ],
  },
  ch7_boss_phase2: {
    id: 'ch7_boss_phase2',
    lines: [
      {
        speaker: '虚空吞噬者',
        portrait: '🌌',
        text: '空间塌缩！！在无尽裂隙中粉身碎骨吧！！',
      },
    ],
  },
  ch7_boss_victory: {
    id: 'ch7_boss_victory',
    lines: [
      {
        speaker: '记忆残片 · 第七章',
        portrait: '💎',
        text: '虚空的咆哮消散，一道炽金色的核心通道浮现眼前。前方是最终秘境——第八章「原初炉心殿」。',
      },
    ],
  },
  ch8_intro: {
    id: 'ch8_intro',
    lines: [
      {
        speaker: '旁白',
        portrait: '☀️',
        text: '第八章「原初炉心殿」。这里是所有机关、节奏平台与高强度试炼的终极殿堂。',
      },
      {
        speaker: '引路人 · 维拉',
        portrait: '🕯️',
        text: '金蓝交替的「相位闪烁平台」会按节拍切换虚实，看准闪烁前摇起跳！穿过终极试炼，直面「原初炉心·终焉化身」吧！',
      },
    ],
  },
  lore_core: {
    id: 'lore_core',
    lines: [
      {
        speaker: '原初铭文 · 创世之火',
        portrait: '☀️',
        text: '「原初炉心并非冰冷的机器，而是无数先驱者自愿留下的希望火种。唯有真正理解自由与守护的骑士，方能承接它的终极试炼。」',
      },
      {
        speaker: '人偶骑士 · 零号',
        portrait: '⚔️',
        text: '所有记忆终于拼合完整。来吧，最后的试炼！（获得 +60 余烬碎片）',
      },
    ],
  },
  ch8_boss_intro: {
    id: 'ch8_boss_intro',
    lines: [
      {
        speaker: '原初炉心 · 终焉化身',
        portrait: '☀️',
        text: '跨越八重遗迹的骑士啊……向我证明，你足以背负整座世界的黎明！',
      },
    ],
  },
  ch8_boss_phase2: {
    id: 'ch8_boss_phase2',
    lines: [
      {
        speaker: '原初炉心 · 终焉化身',
        portrait: '🔥',
        text: '原初之火全面觉醒！！接下这跨越百年的终极回响！！',
      },
    ],
  },
  ch8_ending: {
    id: 'ch8_ending',
    lines: [
      {
        speaker: '原初炉心 · 终焉化身',
        portrait: '☀️',
        text: '耀眼的剑锋……你已超越了历代所有守望者。从此以后，浮空城与大地不再需要牺牲任何人的记忆。',
      },
      {
        speaker: '真结局 · 永恒黎明',
        portrait: '🌅',
        text: '原初炉心化作漫天金雨洒落人间，寒霜消融、虚空愈合，沉睡百年的城市在晨光中真正苏醒。你收起长剑，与维拉一同望向崭新的地平线。',
      },
    ],
  },
};

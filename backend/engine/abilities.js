// Special Abilities & Fatalities Catalog — "Calangada no Galpão" (9 Fighters, 36 Abilities)
// Every ability is wired to real CC0 VFX PNG assets in /assets/vfx/ (Kenney Particle Pack)
// and supports custom drawn ability sprites in /assets/abilities/<ability_id>.png

import { HIT_ZONE } from './constants.js';

export const ABILITIES = {
  // =========================================================
  // PEDRO - Defesa, controle e invocação
  // =========================================================

  pedro_cabeludos: {
    id: 'pedro_cabeludos',
    name: 'Dupla Cabeluda',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 35,
    cooldown: 6.0,
    startup: 0.34,
    active: 0.40,
    recovery: 0.36,
    damage: 18,
    chipDamage: 4,
    hitstun: 0.48,
    blockstun: 0.24,
    knockbackX: 260,
    knockbackY: -90,
    knockdown: false,
    bloodBurst: false,
    screenShake: 8,
    hitbox: {
      offsetX: 35,
      offsetY: -185,
      width: 235,
      height: 170
    },
    vfx: {
      core: 'smoke_05.png',
      trail: ['slash_01.png', 'scratch_01.png'],
      impact: 'star_04.png',
      burst: 'smoke_08.png',
      color: '#6b4028',
      glowColor: '#d99a5e',
      scale: 0.78
    },
    sfx: 'heavy_hit',
    requiresNewMechanic: {
      mechanic: 'assist_summon',
      summons: 2,
      interval: 0.22,
      damagePerSummon: 9
    },
    assetBrief: {
      startup: 'Pedro aponta para o adversário enquanto dois tufos de cabelo surgem em redemoinhos de fumaça marrom.',
      active: 'Dois brigões cabeludos caricatos atravessam a frente de Pedro, dando um soco cada.',
      impact: 'Estrela bege, riscos de impacto e cabelo espalhado.',
      recovery: 'Os ajudantes desaparecem em fumaça, deixando Pedro em pose de comando.'
    }
  },

  pedro_reclamacao: {
    id: 'pedro_reclamacao',
    name: 'Reclamação Infinita',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 8.0,
    startup: 0.22,
    active: 0.10,
    recovery: 0.30,
    damage: 0,
    chipDamage: 0,
    hitstun: 0,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: 0,
    knockdown: false,
    bloodBurst: false,
    screenShake: 0,
    hitbox: {
      offsetX: 0,
      offsetY: -140,
      width: 1,
      height: 1
    },
    vfx: {
      core: 'star_04.png',
      trail: ['star_04.png', 'smoke_02.png'],
      impact: 'star_08.png',
      burst: 'star_08.png',
      color: '#5fa8ff',
      glowColor: '#bde3ff',
      scale: 0.74
    },
    sfx: 'block',
    requiresNewMechanic: {
      mechanic: 'timed_stat_modifier',
      duration: 4.0,
      selfDamageTakenMultiplier: 0.75,
      selfChipTakenMultiplier: 0.65,
      stackable: false
    },
    assetBrief: {
      startup: 'Pedro cruza os braços e começa a reclamar, com pequenas ondas saindo da boca.',
      active: 'Um escudo circular azul se fecha em torno do corpo.',
      loop: 'Enquanto o bônus estiver ativo, um contorno azul discreto pulsa ao redor dele.',
      end: 'O escudo racha em partículas azuis e desaparece.'
    }
  },

  pedro_livro: {
    id: 'pedro_livro',
    name: 'Livro de Reclamações',
    type: 'projectile',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 25,
    cooldown: 2.4,
    startup: 0.20,
    active: 0.10,
    recovery: 0.28,
    damage: 14,
    chipDamage: 3,
    hitstun: 0.40,
    blockstun: 0.21,
    knockbackX: 220,
    knockbackY: -120,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 5,
    projectile: {
      speed: 700,
      width: 62,
      height: 48,
      offsetY: -145,
      maxRange: 920,
      piercing: false
    },
    vfx: {
      core: 'magic_05.png',
      trail: ['trace_03.png', 'star_02.png'],
      impact: 'star_06.png',
      burst: 'smoke_03.png',
      color: '#8b5a2b',
      glowColor: '#ffe09a',
      scale: 0.56
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'Pedro puxa um livro grosso de capa marrom e segura pelo dorso.',
      projectile: 'Livro fechado girando de quina, com páginas soltas formando o rastro.',
      impact: 'Explosão de páginas, estrela amarela e pequena nuvem de poeira.',
      recovery: 'Pedro ajusta a manga depois do arremesso.'
    }
  },

  pedro_fatality: {
    id: 'pedro_fatality',
    name: 'Reclamação Sem Recurso',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.45,
    active: 1.80,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.20,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: -220,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 18,
    vfx: {
      core: 'magic_05.png',
      trail: ['twirl_03.png', 'smoke_10.png'],
      impact: 'star_09.png',
      burst: 'smoke_08.png',
      color: '#6b4028',
      glowColor: '#ffd27a',
      scale: 1.18
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'A tela escurece e Pedro abre um livro enorme de reclamações.',
      middle: 'Uma multidão de silhuetas cabeludas cerca o adversário em uma nuvem de poeira.',
      climax: 'O livro gigante se fecha sobre o alvo com um impacto seco.',
      finish: 'Pedro carimba a capa; não deve existir texto legível obrigatório no asset.'
    }
  },

  // =========================================================
  // RENATO - Pressão à distância e reposicionamento
  // =========================================================

  renato_pantufa_tubarao: {
    id: 'renato_pantufa_tubarao',
    name: 'Pantufa Tubarão',
    type: 'projectile',
    zone: HIT_ZONE.LOW,
    meterCost: 25,
    cooldown: 2.2,
    startup: 0.18,
    active: 0.10,
    recovery: 0.25,
    damage: 15,
    chipDamage: 3,
    hitstun: 0.42,
    blockstun: 0.20,
    knockbackX: 235,
    knockbackY: -85,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 5,
    projectile: {
      speed: 720,
      width: 82,
      height: 42,
      offsetY: -42,
      maxRange: 980,
      piercing: false
    },
    vfx: {
      core: 'star_08.png',
      trail: ['trace_01.png', 'smoke_01.png'],
      impact: 'star_05.png',
      burst: 'smoke_05.png',
      color: '#3086c7',
      glowColor: '#8de8ff',
      scale: 0.58
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'Renato tira uma pantufa azul em formato de tubarão e a lança rente ao chão.',
      projectile: 'Pantufa caricata deslizando com a boca abrindo e fechando.',
      impact: 'Mordida cartunesca, estrela azul e pequenas gotas estilizadas.',
      recovery: 'Renato equilibra o pé sem pantufa por um instante.'
    }
  },

  renato_dinheiro: {
    id: 'renato_dinheiro',
    name: 'Chuva de Dinheiro',
    type: 'wave_slash',
    zone: HIT_ZONE.HIGH,
    meterCost: 30,
    cooldown: 3.5,
    startup: 0.24,
    active: 0.30,
    recovery: 0.32,
    damage: 16,
    chipDamage: 5,
    hitstun: 0.39,
    blockstun: 0.26,
    knockbackX: 210,
    knockbackY: -100,
    knockdown: false,
    bloodBurst: false,
    screenShake: 5,
    hitbox: {
      offsetX: 35,
      offsetY: -205,
      width: 225,
      height: 175
    },
    vfx: {
      core: 'slash_03.png',
      trail: ['trace_05.png', 'star_03.png'],
      impact: 'star_07.png',
      burst: 'star_04.png',
      color: '#39b54a',
      glowColor: '#e6ff79',
      scale: 0.64
    },
    sfx: 'slash',
    assetBrief: {
      startup: 'Renato abre um leque de cédulas fictícias verdes.',
      active: 'As cédulas cortam o ar em arco largo; não usar moeda ou marca real.',
      impact: 'Notas se dobram, estrelas verdes aparecem e algumas moedas genéricas saltam.',
      recovery: 'Uma última cédula cai lentamente diante de Renato.'
    }
  },

  renato_fuga_romantica: {
    id: 'renato_fuga_romantica',
    name: 'Fuga Romântica',
    type: 'teleport_strike',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 4.4,
    startup: 0.18,
    active: 0.14,
    recovery: 0.26,
    damage: 12,
    chipDamage: 2,
    hitstun: 0.34,
    blockstun: 0.17,
    knockbackX: 185,
    knockbackY: -65,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 4,
    vfx: {
      core: 'smoke_06.png',
      trail: ['trace_07.png', 'twirl_02.png'],
      impact: 'star_04.png',
      burst: 'smoke_09.png',
      color: '#ff65ad',
      glowColor: '#ffd2e8',
      scale: 0.68
    },
    sfx: 'teleport',
    requiresNewMechanic: {
      mechanic: 'escape_teleport',
      preferFarthestSide: true,
      minimumExitDistance: 360
    },
    assetBrief: {
      startup: 'Surge ao fundo uma silhueta feminina original cercada de corações; Renato se assusta.',
      vanish: 'Renato vira um redemoinho rosa e azul.',
      impact: 'Ao cruzar o adversário, deixa uma estrela curta de impacto.',
      recovery: 'Reaparece no lado oposto olhando por cima do ombro.'
    }
  },

  renato_fatality: {
    id: 'renato_fatality',
    name: 'Acerto de Contas',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.42,
    active: 1.80,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.20,
    blockstun: 0,
    knockbackX: 300,
    knockbackY: -180,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 18,
    vfx: {
      core: 'magic_05.png',
      trail: ['star_03.png', 'trace_05.png'],
      impact: 'star_09.png',
      burst: 'smoke_06.png',
      color: '#30b75b',
      glowColor: '#f6e36b',
      scale: 1.16
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Renato estala os dedos e dezenas de cédulas fictícias fecham a tela.',
      middle: 'Pantufas-tubarão gigantes circulam o adversário.',
      climax: 'As pantufas colidem de lados opostos em uma explosão verde e azul.',
      finish: 'Renato recolhe uma única moeda genérica e sai de cena.'
    }
  },

  // =========================================================
  // DRAGO - Zoner e controle de ritmo
  // =========================================================

  drago_miojo: {
    id: 'drago_miojo',
    name: 'Miojo Meteórico',
    type: 'projectile',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 2.1,
    startup: 0.17,
    active: 0.10,
    recovery: 0.25,
    damage: 15,
    chipDamage: 3,
    hitstun: 0.37,
    blockstun: 0.19,
    knockbackX: 225,
    knockbackY: -105,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 5,
    projectile: {
      speed: 750,
      width: 76,
      height: 56,
      offsetY: -125,
      maxRange: 1000,
      piercing: false
    },
    vfx: {
      core: 'twirl_01.png',
      trail: ['trace_02.png', 'smoke_03.png'],
      impact: 'star_05.png',
      burst: 'smoke_07.png',
      color: '#f0b429',
      glowColor: '#fff09a',
      scale: 0.58
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'Drago ergue um garfo com um bloco de macarrão enrolado.',
      projectile: 'Ninho de macarrão giratório com fios balançando no rastro.',
      impact: 'Fios amarelos, vapor branco e estrela laranja.',
      recovery: 'Drago guarda o garfo com uma pose indiferente.'
    }
  },

  drago_vento_orelhas: {
    id: 'drago_vento_orelhas',
    name: 'Ventania Auricular',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 3.8,
    startup: 0.25,
    active: 0.28,
    recovery: 0.33,
    damage: 13,
    chipDamage: 4,
    hitstun: 0.34,
    blockstun: 0.24,
    knockbackX: 430,
    knockbackY: -75,
    knockdown: false,
    bloodBurst: false,
    screenShake: 7,
    hitbox: {
      offsetX: 30,
      offsetY: -190,
      width: 260,
      height: 165
    },
    vfx: {
      core: 'twirl_03.png',
      trail: ['trace_04.png', 'trace_04_rotated.png'],
      impact: 'star_08.png',
      burst: 'smoke_04.png',
      color: '#a7e8ff',
      glowColor: '#ffffff',
      scale: 0.82
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'As orelhas de Drago se abrem de forma cartunesca e começam a vibrar.',
      active: 'Três arcos de vento translúcidos avançam em cone largo.',
      impact: 'Redemoinho branco-azulado empurra o adversário.',
      recovery: 'As orelhas param de vibrar e uma pequena corrente de ar some.'
    }
  },

  drago_fala_sem_parar: {
    id: 'drago_fala_sem_parar',
    name: 'Monólogo Eterno',
    type: 'sky_strike',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 35,
    cooldown: 5.2,
    startup: 0.40,
    active: 0.20,
    recovery: 0.36,
    damage: 11,
    chipDamage: 4,
    hitstun: 0.50,
    blockstun: 0.30,
    knockbackX: 90,
    knockbackY: -120,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 6,
    strikeWidth: 150,
    vfx: {
      core: 'magic_04.png',
      trail: ['spark_04.png', 'star_01.png'],
      impact: 'magic_05.png',
      burst: 'twirl_03.png',
      color: '#d66cff',
      glowColor: '#f1c7ff',
      scale: 0.78
    },
    sfx: 'heavy_hit',
    requiresNewMechanic: {
      mechanic: 'special_lock',
      duration: 1.5
    },
    assetBrief: {
      startup: 'Drago gesticula rapidamente enquanto balões abstratos se acumulam acima do inimigo.',
      active: 'A pilha de balões cai como uma coluna vertical.',
      impact: 'Círculos roxos comprimem a cabeça do alvo e explodem em pequenas estrelas.',
      debuff: 'Um pequeno ícone de boca abstrata riscada acompanha o silêncio.'
    }
  },

  drago_fatality: {
    id: 'drago_fatality',
    name: 'Assunto Sem Fim',
    type: 'fatality',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.48,
    active: 1.90,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.30,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: -250,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 17,
    vfx: {
      core: 'magic_04.png',
      trail: ['star_04.png', 'twirl_03.png'],
      impact: 'star_09.png',
      burst: 'smoke_10.png',
      color: '#b64cff',
      glowColor: '#f8d6ff',
      scale: 1.20
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'A tela escurece e Drago começa um monólogo com gestos cada vez mais rápidos.',
      middle: 'Balões abstratos ocupam o fundo e formam uma torre sobre o oponente.',
      climax: 'A torre desaba em um redemoinho roxo com fios de miojo.',
      finish: 'Drago continua falando sozinho enquanto o adversário cai.'
    }
  },

  // =========================================================
  // AIRTO - Grappler que cresce durante a pressão
  // =========================================================

  airto_banquete: {
    id: 'airto_banquete',
    name: 'Banquete de Batalha',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 8.0,
    startup: 0.28,
    active: 0.10,
    recovery: 0.34,
    damage: 0,
    chipDamage: 0,
    hitstun: 0,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: 0,
    knockdown: false,
    bloodBurst: false,
    screenShake: 0,
    hitbox: {
      offsetX: 0,
      offsetY: -130,
      width: 1,
      height: 1
    },
    vfx: {
      core: 'star_08.png',
      trail: ['star_03.png', 'smoke_03.png'],
      impact: 'magic_05.png',
      burst: 'star_06.png',
      color: '#ff8a25',
      glowColor: '#ffe169',
      scale: 0.72
    },
    sfx: 'heavy_hit',
    requiresNewMechanic: {
      mechanic: 'timed_stat_modifier',
      duration: 5.0,
      selfDamageMultiplier: 1.15,
      stackable: false
    },
    assetBrief: {
      startup: 'Airto devora rapidamente uma sequência de lanches genéricos.',
      active: 'Um círculo laranja sobe do chão e envolve seu corpo.',
      loop: 'Durante o bônus, as mãos deixam pequenas estrelas laranja.',
      end: 'As estrelas se apagam em fumaça curta.'
    }
  },

  airto_dupla_veado: {
    id: 'airto_dupla_veado',
    name: 'Investida dos Veados',
    type: 'ground_wave',
    zone: HIT_ZONE.LOW,
    meterCost: 35,
    cooldown: 5.8,
    startup: 0.34,
    active: 0.34,
    recovery: 0.38,
    damage: 18,
    chipDamage: 4,
    hitstun: 0.46,
    blockstun: 0.23,
    knockbackX: 270,
    knockbackY: -175,
    knockdown: true,
    bloodBurst: false,
    screenShake: 10,
    range: 460,
    vfx: {
      core: 'dirt_02.png',
      trail: ['dirt_01.png', 'smoke_04.png'],
      impact: 'star_08.png',
      burst: 'dirt_03.png',
      color: '#8b5a32',
      glowColor: '#d7b77a',
      scale: 0.84
    },
    sfx: 'quake',
    requiresNewMechanic: {
      mechanic: 'ground_wave_summon_visual',
      summons: 2,
      visualInterval: 0.18
    },
    assetBrief: {
      startup: 'Airto assobia e dois rastros de poeira surgem atrás dele.',
      active: 'Dois veados animais, caricatos e sem realismo, avançam lado a lado.',
      impact: 'Chifres estilizados levantam o adversário com poeira e estrela marrom.',
      recovery: 'Os animais saem da tela e deixam marcas de casco.'
    }
  },

  airto_orbita: {
    id: 'airto_orbita',
    name: 'Puxão Orbital',
    type: 'pull_projectile',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 4.0,
    startup: 0.22,
    active: 0.12,
    recovery: 0.32,
    damage: 10,
    chipDamage: 2,
    hitstun: 0.88,
    blockstun: 0.22,
    knockbackX: 0,
    knockbackY: -35,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 7,
    projectile: {
      speed: 980,
      width: 68,
      height: 68,
      offsetY: -125,
      maxRange: 1050,
      piercing: false
    },
    vfx: {
      core: 'circle_05.png',
      trail: ['twirl_02.png', 'trace_06.png'],
      impact: 'magic_04.png',
      burst: 'star_08.png',
      color: '#6f4cff',
      glowColor: '#aee8ff',
      scale: 0.66
    },
    sfx: 'spear',
    assetBrief: {
      startup: 'Airto forma uma esfera gravitacional entre as mãos.',
      projectile: 'Orbe roxo-azulado com dois anéis orbitando ao redor.',
      hit: 'Um feixe curvo liga o alvo ao orbe e o arrasta até Airto.',
      recovery: 'Os anéis se fecham e desaparecem na palma da mão.'
    }
  },

  airto_fatality: {
    id: 'airto_fatality',
    name: 'Buraco Negro do Banquete',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.48,
    active: 2.00,
    recovery: 0.55,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.30,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: -260,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 20,
    vfx: {
      core: 'magic_05.png',
      trail: ['twirl_03.png', 'magic_04.png'],
      impact: 'star_09.png',
      burst: 'smoke_10.png',
      color: '#4a20a8',
      glowColor: '#75eaff',
      scale: 1.24
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Airto ergue uma esfera gravitacional que apaga as luzes ao redor.',
      middle: 'Pratos, lanches e estrelas abstratas orbitam o adversário.',
      climax: 'A órbita colapsa e lança o alvo para cima em uma explosão violeta.',
      finish: 'Airto segura um pequeno orbe e o engole de modo cartunesco.'
    }
  },

  // =========================================================
  // LEOZIN - Rushdown veloz
  // =========================================================

  leozin_po_turbo: {
    id: 'leozin_po_turbo',
    name: 'Pó Turbo',
    type: 'teleport_strike',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 7.5,
    startup: 0.20,
    active: 0.12,
    recovery: 0.24,
    damage: 7,
    chipDamage: 1,
    hitstun: 0.28,
    blockstun: 0.14,
    knockbackX: 130,
    knockbackY: -45,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 3,
    vfx: {
      core: 'smoke_01.png',
      trail: ['trace_01.png', 'spark_02.png'],
      impact: 'star_02.png',
      burst: 'smoke_04.png',
      color: '#e9f7ff',
      glowColor: '#68d8ff',
      scale: 0.60
    },
    sfx: 'teleport',
    requiresNewMechanic: {
      mechanic: 'timed_stat_modifier',
      duration: 4.5,
      selfMoveSpeedMultiplier: 1.25,
      stackable: false
    },
    assetBrief: {
      startup: 'Leozin energiza uma curta linha de pó azul brilhante sobre a luva; representação fantástica.',
      active: 'Ele dispara para a frente como um borrão azul e acerta com o ombro.',
      loop: 'Durante o bônus, mantém rastros curtos nos pés.',
      end: 'Os rastros azuis se apagam em pequenas faíscas.'
    }
  },

  leozin_bola_resina: {
    id: 'leozin_bola_resina',
    name: 'Bola de Resina',
    type: 'projectile',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 2.5,
    startup: 0.19,
    active: 0.10,
    recovery: 0.27,
    damage: 14,
    chipDamage: 3,
    hitstun: 0.40,
    blockstun: 0.20,
    knockbackX: 205,
    knockbackY: -95,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 5,
    projectile: {
      speed: 670,
      width: 68,
      height: 68,
      offsetY: -120,
      maxRange: 920,
      piercing: false
    },
    vfx: {
      core: 'twirl_03.png',
      trail: ['smoke_02.png', 'trace_03.png'],
      impact: 'scorch_02.png',
      burst: 'smoke_07.png',
      color: '#4a2a18',
      glowColor: '#8bc34a',
      scale: 0.60
    },
    sfx: 'fireball',
    assetBrief: {
      startup: 'Leozin comprime uma esfera de resina escura e fantástica entre as mãos.',
      projectile: 'Bola marrom-esverdeada irregular, com fumaça e brilho verde.',
      impact: 'Mancha pegajosa abstrata, fumaça escura e estrela verde.',
      recovery: 'Leozin sacode os dedos para remover a resina.'
    }
  },

  leozin_brutamontes: {
    id: 'leozin_brutamontes',
    name: 'Brutamontes de Aluguel',
    type: 'sky_strike',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 35,
    cooldown: 5.8,
    startup: 0.42,
    active: 0.22,
    recovery: 0.38,
    damage: 20,
    chipDamage: 4,
    hitstun: 0.50,
    blockstun: 0.24,
    knockbackX: 150,
    knockbackY: -210,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 12,
    strikeWidth: 135,
    vfx: {
      core: 'smoke_08.png',
      trail: ['trace_07_rotated.png', 'star_04.png'],
      impact: 'dirt_03.png',
      burst: 'smoke_10.png',
      color: '#c04f8b',
      glowColor: '#ffd1e8',
      scale: 0.92
    },
    sfx: 'heavy_hit',
    requiresNewMechanic: {
      mechanic: 'sky_strike_summon_visual',
      summonLifetime: 0.85
    },
    assetBrief: {
      startup: 'Uma sombra grande cobre a posição do adversário.',
      active: 'Uma lutadora grandalhona, atlética e caricata cai com um golpe de cotovelo.',
      impact: 'Nuvem de poeira rosa, rachadura circular e grande estrela branca.',
      recovery: 'A ajudante salta para fora da tela imediatamente.'
    }
  },

  leozin_fatality: {
    id: 'leozin_fatality',
    name: 'Festa Fora de Controle',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.42,
    active: 1.85,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.20,
    blockstun: 0,
    knockbackX: 380,
    knockbackY: -220,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 20,
    vfx: {
      core: 'twirl_03.png',
      trail: ['trace_01.png', 'smoke_08.png'],
      impact: 'star_09.png',
      burst: 'scorch_03.png',
      color: '#61d9ff',
      glowColor: '#ff81c8',
      scale: 1.20
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Leozin acelera e cria várias pós-imagens azuis ao redor do alvo.',
      middle: 'A bola de resina rebate o adversário entre as pós-imagens.',
      climax: 'A brutamontes cai do alto e encerra a sequência com uma cratera.',
      finish: 'Leozin reaparece sentado na borda da cratera.'
    }
  },

  // =========================================================
  // VITÃO - Zoner aquático e mobilidade
  // =========================================================

  vitao_macaneta: {
    id: 'vitao_macaneta',
    name: 'Maçaneta Surpresa',
    type: 'projectile',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 2.4,
    startup: 0.22,
    active: 0.10,
    recovery: 0.30,
    damage: 16,
    chipDamage: 3,
    hitstun: 0.40,
    blockstun: 0.20,
    knockbackX: 245,
    knockbackY: -115,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 6,
    projectile: {
      speed: 710,
      width: 66,
      height: 48,
      offsetY: -115,
      maxRange: 980,
      piercing: false
    },
    vfx: {
      core: 'star_08.png',
      trail: ['spark_03.png', 'trace_02.png'],
      impact: 'star_07.png',
      burst: 'smoke_05.png',
      color: '#b87333',
      glowColor: '#ffe0a0',
      scale: 0.56
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'Vitão faz pose lateral exagerada e revela uma maçaneta metálica de origem absurda, sem nudez.',
      projectile: 'Maçaneta de bronze girando como um bumerangue curto.',
      impact: 'Faíscas douradas e estrela metálica.',
      recovery: 'Vitão confere a própria mão, surpreso com o objeto.'
    }
  },

  vitao_jato_agua: {
    id: 'vitao_jato_agua',
    name: 'Cuspe Pressurizado',
    type: 'projectile',
    zone: HIT_ZONE.HIGH,
    meterCost: 25,
    cooldown: 2.0,
    startup: 0.14,
    active: 0.10,
    recovery: 0.24,
    damage: 13,
    chipDamage: 4,
    hitstun: 0.33,
    blockstun: 0.22,
    knockbackX: 250,
    knockbackY: -65,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 4,
    projectile: {
      speed: 880,
      width: 92,
      height: 34,
      offsetY: -210,
      maxRange: 1050,
      piercing: false
    },
    vfx: {
      core: 'trace_01.png',
      trail: ['trace_02.png', 'spark_04.png'],
      impact: 'star_08.png',
      burst: 'star_08.png',
      color: '#36bfff',
      glowColor: '#c8f4ff',
      scale: 0.58
    },
    sfx: 'freeze',
    assetBrief: {
      startup: 'Vitão infla as bochechas e inclina a cabeça.',
      projectile: 'Jato de água estreito, contínuo e azul-claro.',
      impact: 'Grande respingo circular com gotas abstratas.',
      recovery: 'Uma última gota cai da boca enquanto ele retoma a guarda.'
    }
  },

  vitao_inundacao: {
    id: 'vitao_inundacao',
    name: 'Galpão Submerso',
    type: 'ground_wave',
    zone: HIT_ZONE.LOW,
    meterCost: 40,
    cooldown: 9.0,
    startup: 0.48,
    active: 0.45,
    recovery: 0.42,
    damage: 10,
    chipDamage: 3,
    hitstun: 0.44,
    blockstun: 0.25,
    knockbackX: 145,
    knockbackY: -155,
    knockdown: true,
    bloodBurst: false,
    screenShake: 9,
    range: 620,
    vfx: {
      core: 'star_08.png',
      trail: ['spark_04.png', 'trace_06.png'],
      impact: 'magic_05.png',
      burst: 'smoke_04.png',
      color: '#168dd8',
      glowColor: '#7ee9ff',
      scale: 1.02
    },
    sfx: 'quake',
    requiresNewMechanic: {
      mechanic: 'arena_field',
      duration: 5.0,
      fieldId: 'flooded_floor',
      ownerMoveSpeedMultiplier: 1.20,
      opponentMoveSpeedMultiplier: 0.92,
      stackable: false
    },
    assetBrief: {
      startup: 'Vitão bate as duas mãos no chão e rachaduras azuis se espalham.',
      active: 'Uma onda rasa atravessa toda a arena.',
      loop: 'A parte inferior da tela fica coberta por água translúcida com círculos de ondulação.',
      end: 'A água escoa pelos lados em pequenos redemoinhos.'
    }
  },

  vitao_fatality: {
    id: 'vitao_fatality',
    name: 'Ralo Sem Fundo',
    type: 'fatality',
    zone: HIT_ZONE.LOW,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.46,
    active: 2.00,
    recovery: 0.55,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.30,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: -240,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 20,
    vfx: {
      core: 'twirl_03.png',
      trail: ['magic_05.png', 'trace_06.png'],
      impact: 'star_09.png',
      burst: 'star_08.png',
      color: '#087fc1',
      glowColor: '#b9f7ff',
      scale: 1.25
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'A arena inunda e a luz ganha um filtro azul escuro.',
      middle: 'Uma maçaneta gigante gira no chão e abre um ralo em espiral.',
      climax: 'O redemoinho puxa o adversário e explode em uma coluna de água.',
      finish: 'Vitão fecha o ralo com a mesma maçaneta.'
    }
  },

  // =========================================================
  // SCOCA - Grappler, repelão e debuffs
  // =========================================================

  scoca_lanca_indecente: {
    id: 'scoca_lanca_indecente',
    name: 'Lança Indecente',
    type: 'pull_projectile',
    zone: HIT_ZONE.MID,
    meterCost: 25,
    cooldown: 3.8,
    startup: 0.20,
    active: 0.10,
    recovery: 0.31,
    damage: 10,
    chipDamage: 2,
    hitstun: 0.90,
    blockstun: 0.21,
    knockbackX: 0,
    knockbackY: -30,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 7,
    projectile: {
      speed: 1000,
      width: 72,
      height: 30,
      offsetY: -125,
      maxRange: 1050,
      piercing: false
    },
    vfx: {
      core: 'trace_04.png',
      trail: ['trace_04.png', 'smoke_02.png'],
      impact: 'star_05.png',
      burst: 'twirl_01.png',
      color: '#e07ac4',
      glowColor: '#ffd0f2',
      scale: 0.62
    },
    sfx: 'spear',
    assetBrief: {
      startup: 'Scoca faz uma pose obscena sugerida apenas pela silhueta e lança um cabo elástico rosa.',
      projectile: 'Ventosa comprida e cartunesca, sem anatomia explícita.',
      hit: 'A ventosa gruda no tronco do oponente e o cabo o puxa.',
      recovery: 'O cabo volta enrolado e desaparece atrás de Scoca.'
    }
  },

  scoca_peido: {
    id: 'scoca_peido',
    name: 'Rajada Gasosa',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 4.0,
    startup: 0.25,
    active: 0.30,
    recovery: 0.36,
    damage: 12,
    chipDamage: 4,
    hitstun: 0.32,
    blockstun: 0.24,
    knockbackX: 500,
    knockbackY: -115,
    knockdown: true,
    bloodBurst: false,
    screenShake: 10,
    hitbox: {
      offsetX: 20,
      offsetY: -160,
      width: 235,
      height: 150
    },
    vfx: {
      core: 'smoke_07.png',
      trail: ['smoke_03.png', 'twirl_02.png'],
      impact: 'star_08.png',
      burst: 'smoke_09.png',
      color: '#74a83b',
      glowColor: '#d9ff68',
      scale: 0.88
    },
    sfx: 'quake',
    assetBrief: {
      startup: 'Scoca vira de costas e uma pequena nuvem verde começa a se formar.',
      active: 'Uma rajada cônica de fumaça verde empurra tudo à frente.',
      impact: 'Redemoinho verde com estrelas amarelas e forte deslocamento horizontal.',
      recovery: 'A fumaça residual sobe enquanto Scoca abana o ar.'
    }
  },

  scoca_papo_lento: {
    id: 'scoca_papo_lento',
    name: 'Papo que Amolece',
    type: 'sky_strike',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 35,
    cooldown: 6.0,
    startup: 0.38,
    active: 0.18,
    recovery: 0.34,
    damage: 8,
    chipDamage: 2,
    hitstun: 0.42,
    blockstun: 0.22,
    knockbackX: 90,
    knockbackY: -80,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 4,
    strikeWidth: 140,
    vfx: {
      core: 'star_04.png',
      trail: ['star_04.png', 'smoke_02.png'],
      impact: 'twirl_03.png',
      burst: 'star_08.png',
      color: '#6fa8dc',
      glowColor: '#d9eaff',
      scale: 0.74
    },
    sfx: 'freeze',
    requiresNewMechanic: {
      mechanic: 'timed_stat_modifier',
      duration: 3.0,
      targetMoveSpeedMultiplier: 0.80,
      stackable: false
    },
    assetBrief: {
      startup: 'Scoca cochicha e ondas sonoras azuis sobem em espiral.',
      active: 'Um balão abstrato pesado cai sobre o adversário.',
      impact: 'Relógios abstratos e círculos azuis giram lentamente.',
      debuff: 'O alvo deixa rastros azuis atrasados enquanto estiver lento.'
    }
  },

  scoca_fatality: {
    id: 'scoca_fatality',
    name: 'Câmara de Gás',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.44,
    active: 1.90,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.30,
    blockstun: 0,
    knockbackX: 480,
    knockbackY: -230,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 21,
    vfx: {
      core: 'smoke_10.png',
      trail: ['smoke_07.png', 'twirl_03.png'],
      impact: 'star_09.png',
      burst: 'smoke_09.png',
      color: '#5c8f31',
      glowColor: '#dcff63',
      scale: 1.28
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Uma bolha translúcida se fecha em torno do adversário.',
      middle: 'A bolha se enche de fumaça verde e gira como uma máquina de lavar.',
      climax: 'A pressão rompe a bolha e lança o alvo para o outro lado da arena.',
      finish: 'Scoca acende um pequeno ventilador e limpa o ar.'
    }
  },

  // =========================================================
  // JU - Zoner de precisão e suporte
  // =========================================================

  ju_banana: {
    id: 'ju_banana',
    name: 'Banana Balística',
    type: 'projectile',
    zone: HIT_ZONE.LOW,
    meterCost: 20,
    cooldown: 1.9,
    startup: 0.15,
    active: 0.10,
    recovery: 0.22,
    damage: 12,
    chipDamage: 2,
    hitstun: 0.34,
    blockstun: 0.17,
    knockbackX: 190,
    knockbackY: -65,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 3,
    projectile: {
      speed: 780,
      width: 64,
      height: 34,
      offsetY: -55,
      maxRange: 980,
      piercing: false
    },
    vfx: {
      core: 'twirl_01.png',
      trail: ['trace_05.png', 'star_03.png'],
      impact: 'star_06.png',
      burst: 'smoke_03.png',
      color: '#f6d743',
      glowColor: '#fff5a3',
      scale: 0.52
    },
    sfx: 'whoosh',
    assetBrief: {
      startup: 'Ju gira uma banana pelo cabo e arremessa por baixo.',
      projectile: 'Banana amarela girando rente ao chão como um bumerangue.',
      impact: 'Casca aberta, estrela amarela e pequeno escorregão visual.',
      recovery: 'Ju aponta para o chão, antecipando a queda.'
    }
  },

  ju_laser_traseiro: {
    id: 'ju_laser_traseiro',
    name: 'Laser Traseiro',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 3.5,
    startup: 0.24,
    active: 0.24,
    recovery: 0.34,
    damage: 17,
    chipDamage: 5,
    hitstun: 0.39,
    blockstun: 0.27,
    knockbackX: 285,
    knockbackY: -80,
    knockdown: false,
    bloodBurst: false,
    screenShake: 8,
    hitbox: {
      offsetX: 20,
      offsetY: -150,
      width: 300,
      height: 95
    },
    vfx: {
      core: 'star_08.png',
      trail: ['trace_07.png', 'spark_05.png'],
      impact: 'flare_01.png',
      burst: 'star_08.png',
      color: '#ff3ad8',
      glowColor: '#8ff8ff',
      scale: 0.72
    },
    sfx: 'lightning',
    assetBrief: {
      startup: 'Ju vira de costas e um anel tecnológico se acende no cinto.',
      active: 'Feixe magenta horizontal dispara do acessório traseiro; sem nudez.',
      impact: 'Flare branco, faíscas magenta e contorno ciano.',
      recovery: 'O anel esfria soltando uma fumaça curta.'
    }
  },

  ju_equilibrio: {
    id: 'ju_equilibrio',
    name: 'Balança do Caos',
    type: 'sky_strike',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 40,
    cooldown: 9.0,
    startup: 0.42,
    active: 0.18,
    recovery: 0.40,
    damage: 5,
    chipDamage: 1,
    hitstun: 0.36,
    blockstun: 0.19,
    knockbackX: 80,
    knockbackY: -100,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 5,
    strikeWidth: 135,
    vfx: {
      core: 'magic_05.png',
      trail: ['star_08.png', 'star_01.png'],
      impact: 'star_08.png',
      burst: 'magic_05.png',
      color: '#ffd94a',
      glowColor: '#75e8ff',
      scale: 0.82
    },
    sfx: 'lightning',
    requiresNewMechanic: {
      mechanic: 'dual_timed_stat_modifier',
      duration: 5.0,
      selfDamageMultiplier: 1.10,
      targetDamageMultiplier: 0.90,
      stackable: false
    },
    assetBrief: {
      startup: 'Uma balança luminosa surge acima dos dois lutadores.',
      active: 'O prato de Ju sobe em amarelo e o do adversário desce em azul.',
      impact: 'Um selo circular toca o alvo e outro envolve Ju.',
      loop: 'Ju mantém brilho amarelo; o adversário, contorno azul reduzido.'
    }
  },

  ju_fatality: {
    id: 'ju_fatality',
    name: 'Banana Splitter',
    type: 'fatality',
    zone: HIT_ZONE.LOW,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.43,
    active: 1.85,
    recovery: 0.50,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.25,
    blockstun: 0,
    knockbackX: 360,
    knockbackY: -260,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 20,
    vfx: {
      core: 'star_08.png',
      trail: ['star_03.png', 'trace_07.png'],
      impact: 'star_09.png',
      burst: 'flare_01.png',
      color: '#ffe343',
      glowColor: '#ff63db',
      scale: 1.22
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Cascas de banana formam um círculo amarelo ao redor do alvo.',
      middle: 'O adversário escorrega em sequência entre várias cascas.',
      climax: 'Ju dispara um laser magenta que arremessa o alvo para cima.',
      finish: 'Uma banana intacta cai na mão de Ju.'
    }
  },

  // =========================================================
  // SAURO - Contra-ataque e enfraquecimento
  // =========================================================

  sauro_boi_dourado: {
    id: 'sauro_boi_dourado',
    name: 'Hadouken do Boi Dourado',
    type: 'projectile',
    zone: HIT_ZONE.MID,
    meterCost: 30,
    cooldown: 2.7,
    startup: 0.22,
    active: 0.10,
    recovery: 0.31,
    damage: 17,
    chipDamage: 4,
    hitstun: 0.41,
    blockstun: 0.22,
    knockbackX: 270,
    knockbackY: -120,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 8,
    projectile: {
      speed: 760,
      width: 92,
      height: 66,
      offsetY: -125,
      maxRange: 1020,
      piercing: false
    },
    vfx: {
      core: 'magic_05.png',
      trail: ['flame_03.png', 'trace_05.png'],
      impact: 'flare_01.png',
      burst: 'star_08.png',
      color: '#e9ad22',
      glowColor: '#fff0a0',
      scale: 0.68
    },
    sfx: 'fireball',
    assetBrief: {
      startup: 'Sauro junta as mãos e forma a cabeça luminosa de um boi.',
      projectile: 'Boi dourado feito de energia avança com chifres baixos.',
      impact: 'Clarão dourado, estrelas e duas marcas curvas de chifre.',
      recovery: 'Sauro fecha os punhos enquanto faíscas douradas somem.'
    }
  },

  sauro_reflexo: {
    id: 'sauro_reflexo',
    name: 'Espelho do Gênio',
    type: 'wave_slash',
    zone: HIT_ZONE.MID,
    meterCost: 35,
    cooldown: 7.0,
    startup: 0.10,
    active: 0.65,
    recovery: 0.30,
    damage: 0,
    chipDamage: 0,
    hitstun: 0,
    blockstun: 0,
    knockbackX: 0,
    knockbackY: 0,
    knockdown: false,
    bloodBurst: false,
    screenShake: 0,
    hitbox: {
      offsetX: 5,
      offsetY: -190,
      width: 115,
      height: 190
    },
    vfx: {
      core: 'magic_05.png',
      trail: ['star_08.png', 'spark_06.png'],
      impact: 'flare_01.png',
      burst: 'star_08.png',
      color: '#53cfff',
      glowColor: '#fff39b',
      scale: 0.82
    },
    sfx: 'block',
    requiresNewMechanic: {
      mechanic: 'ability_reflect',
      duration: 0.65,
      reflectedDamageMultiplier: 0.80,
      allowedTypes: [
        'projectile',
        'pull_projectile',
        'sky_strike'
      ],
      consumeOnReflect: true
    },
    assetBrief: {
      startup: 'Sauro abre uma palma e desenha um círculo no ar.',
      active: 'Escudo redondo azul-dourado com superfície espelhada.',
      reflect: 'O escudo inverte a cor do projétil e o lança de volta.',
      recovery: 'O espelho quebra em faíscas, sem deixar fragmentos físicos.'
    }
  },

  sauro_tres_burros: {
    id: 'sauro_tres_burros',
    name: 'Três Vezes Burro',
    type: 'sky_strike',
    zone: HIT_ZONE.OVERHEAD,
    meterCost: 35,
    cooldown: 6.2,
    startup: 0.36,
    active: 0.30,
    recovery: 0.38,
    damage: 9,
    chipDamage: 3,
    hitstun: 0.47,
    blockstun: 0.25,
    knockbackX: 90,
    knockbackY: -100,
    knockdown: false,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 6,
    strikeWidth: 145,
    vfx: {
      core: 'star_06.png',
      trail: ['star_04.png', 'star_02.png'],
      impact: 'magic_04.png',
      burst: 'star_08.png',
      color: '#d09a50',
      glowColor: '#ffe5a6',
      scale: 0.80
    },
    sfx: 'heavy_hit',
    requiresNewMechanic: {
      mechanic: 'timed_stat_modifier',
      duration: 4.0,
      targetDamageMultiplier: 0.85,
      visualPulses: 3,
      visualPulseInterval: 0.20,
      stackable: false
    },
    assetBrief: {
      startup: 'Sauro aponta para o adversário e três ondas sonoras se formam.',
      active: 'Três ícones abstratos de cabeça de burro descem em sequência.',
      impact: 'Cada pulso gera uma estrela marrom; o terceiro cria um círculo dourado.',
      debuff: 'O alvo mantém três pequenas estrelas marrons girando acima da cabeça.'
    }
  },

  sauro_fatality: {
    id: 'sauro_fatality',
    name: 'Julgamento do Boi',
    type: 'fatality',
    zone: HIT_ZONE.MID,
    meterCost: 100,
    cooldown: 12.0,
    startup: 0.48,
    active: 2.00,
    recovery: 0.55,
    damage: 45,
    chipDamage: 0,
    hitstun: 1.30,
    blockstun: 0,
    knockbackX: 420,
    knockbackY: -280,
    knockdown: true,
    bloodBurst: false,
    freezeDuration: 0,
    screenShake: 22,
    vfx: {
      core: 'magic_05.png',
      trail: ['flame_04.png', 'magic_05.png'],
      impact: 'star_09.png',
      burst: 'flare_01.png',
      color: '#d99b1e',
      glowColor: '#fff3ad',
      scale: 1.28
    },
    sfx: 'fatality',
    assetBrief: {
      intro: 'Um tribunal dourado abstrato se forma enquanto a tela escurece.',
      middle: 'Três cabeças de burro batem como carimbos luminosos sobre o alvo.',
      climax: 'Um boi dourado gigante atravessa a arena e rompe o cenário em luz.',
      finish: 'Sauro fecha um pequeno livro de julgamento e cruza os braços.'
    }
  }
};

export const ABILITY_LIST = Object.values(ABILITIES);

import type { PerkTreeId } from './types';

export interface PerkNodeDef {
  id: string;
  name: string;
  maxRank: number;
  icon: string; // fallback label
  iconUrl?: string;
  gate?: 5 | 10; // requires this many points spent in tree
  row: number; // 1-based
  col: number; // 1-based (1..4)
  description?: string;
  placeholder?: boolean;
}

export interface PerkEdgeDef {
  from: string; // node id
  to: string;   // node id
}

export interface PerkTreeDef {
  id: PerkTreeId;
  name: string;
  blurb: string;
  iconUrl: string;
  nodes: PerkNodeDef[];
  edges: PerkEdgeDef[];
}

// Layout/visual metadata based on Wowhead Forever Legacy Calculator reference.
// Spend is still tracked per-tree in the store (domain logic unchanged).
// Node array order defines how total tree points are distributed visually.
export const PERK_TREES: PerkTreeDef[] = [
  {
    id: 'Professions',
    name: 'Professions',
    blurb: 'Crafting, gathering and gold.',
    iconUrl: 'https://wow.zamimg.com/images/wow/icons/medium/trade_engineering.jpg',
    nodes: [
      { id: 'prof-working-overtime', name: 'Working Overtime', maxRank: 5, icon: 'WO', row: 2, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/trade_engineering.jpg', description: 'Profession tasks complete faster.' },
      { id: 'prof-bountiful-harvest', name: 'Bountiful Harvest', maxRank: 5, icon: 'BH', row: 3, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_herb_01.jpg', description: 'Chance to gather extra materials.' },
      { id: 'prof-master-chef', name: 'Master Chef', maxRank: 5, icon: 'MC', gate: 5, row: 1, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/achievement_profession_chefhat.jpg', description: 'Improves your cooking efficiency.' },
      { id: 'prof-bartering', name: 'Bartering', maxRank: 2, icon: 'B', gate: 5, row: 2, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_coin_02.jpg', description: 'Better vendor prices.' },
      { id: 'prof-performance-bonus', name: 'Performance Bonus', maxRank: 3, icon: 'PB', gate: 5, row: 3, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_note_01.jpg', description: 'Bonus rewards from profession work.' },
      { id: 'prof-luremaster', name: 'Luremaster', maxRank: 2, icon: 'L', gate: 5, row: 4, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_fishingpole_02.jpg', description: 'Improves fishing results.' },
      { id: 'prof-dedicated-study', name: 'Dedicated Study', maxRank: 1, icon: 'DS', gate: 10, row: 2, col: 3, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_book_08.jpg', description: 'Unlocks advanced profession knowledge.' },
      { id: 'prof-unknown-1', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 3, col: 3, description: 'Not yet implemented.', placeholder: true },
      { id: 'prof-unknown-2', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 3, col: 4, description: 'Not yet implemented.', placeholder: true },
    ],
    edges: [
      { from: 'prof-bartering', to: 'prof-dedicated-study' },
      { from: 'prof-bountiful-harvest', to: 'prof-performance-bonus' },
      { from: 'prof-unknown-1', to: 'prof-unknown-2' },
    ],
  },
  {
    id: 'Adventure',
    name: 'Adventure',
    blurb: 'Leveling, exploration and QoL.',
    iconUrl: 'https://wow.zamimg.com/images/wow/icons/medium/inv_misc_map_01.jpg',
    nodes: [
      { id: 'adv-well-rested', name: 'Well Rested', maxRank: 5, icon: 'WR', row: 2, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/spell_nature_sleep.jpg', description: 'Increases rested experience benefits.' },
      { id: 'adv-thrill', name: 'Thrill of Adventure', maxRank: 5, icon: 'TA', row: 3, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/ability_hunter_huntervswild.jpg', description: 'Bonus experience from adventure activities.' },
      { id: 'adv-high-alert', name: 'High Alert', maxRank: 2, icon: 'HA', gate: 5, row: 1, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/spell_shadow_detectlesserinvisibility.jpg', description: 'Improved awareness while exploring.' },
      { id: 'adv-talented', name: 'Talented', maxRank: 5, icon: 'T', gate: 5, row: 2, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/ability_marksmanship.jpg', description: 'Improves talent progression.' },
      { id: 'adv-field-guide', name: 'Field Guide', maxRank: 3, icon: 'FG', gate: 5, row: 3, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_book_11.jpg', description: 'Helpful guidance while leveling.' },
      { id: 'adv-field-medicine', name: 'Field Medicine', maxRank: 2, icon: 'FM', gate: 5, row: 4, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/spell_holy_sealofsacrifice.jpg', description: 'Better sustain while adventuring.' },
      { id: 'adv-unknown-1', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 2, col: 3, description: 'Not yet implemented.', placeholder: true },
      { id: 'adv-frequent-flier', name: 'Frequent Flier', maxRank: 1, icon: 'FF', gate: 10, row: 3, col: 3, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/ability_mount_wyvern_01.jpg', description: 'Travel convenience perk.' },
      { id: 'adv-unknown-2', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 2, col: 4, description: 'Not yet implemented.', placeholder: true },
    ],
    edges: [
      { from: 'adv-well-rested', to: 'adv-talented' },
      { from: 'adv-unknown-1', to: 'adv-unknown-2' },
      { from: 'adv-field-guide', to: 'adv-frequent-flier' },
    ],
  },
  {
    id: 'Resourcefulness',
    name: 'Resourcefulness',
    blurb: 'Utility, saving time and reagents.',
    iconUrl: 'https://wow.zamimg.com/images/wow/icons/medium/inv_misc_bag_10.jpg',
    nodes: [
      { id: 'res-gourmand', name: 'Gourmand', maxRank: 3, icon: 'G', row: 2, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_food_99_turfdagger.jpg', description: 'Food buffs last longer / are stronger.' },
      { id: 'res-quick-dead', name: 'The Quick and the Dead', maxRank: 2, icon: 'QD', row: 3, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/ability_rogue_feigndeath.jpg', description: 'Faster recovery / movement utility.' },
      { id: 'res-great-honor', name: 'For Great Honor', maxRank: 5, icon: 'GH', gate: 5, row: 1, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_bannerpvp_02.jpg', description: 'Honor and reputation benefits.' },
      { id: 'res-permanence', name: 'Permanence', maxRank: 2, icon: 'P', gate: 5, row: 2, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_rune_01.jpg', description: 'Makes certain benefits persist.' },
      { id: 'res-reinforce', name: 'Reinforce', maxRank: 5, icon: 'R', row: 4, col: 1, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_shield_05.jpg', description: 'Improves durability/defensive utility.' },
      { id: 'res-diplomat', name: 'Diplomat', maxRank: 5, icon: 'D', gate: 5, row: 4, col: 2, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_ribbon_01.jpg', description: 'Improves reputation gains.' },
      { id: 'res-reagent-economy', name: 'Reagent Economy', maxRank: 1, icon: 'RE', gate: 10, row: 3, col: 3, iconUrl: 'https://wow.zamimg.com/images/wow/icons/large/inv_misc_bag_10.jpg', description: 'Chance to save reagents.' },
      { id: 'res-unknown-1', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 2, col: 3, description: 'Not yet implemented.', placeholder: true },
      { id: 'res-unknown-2', name: 'Unknown', maxRank: 1, icon: '?', gate: 10, row: 2, col: 4, description: 'Not yet implemented.', placeholder: true },
    ],
    edges: [
      { from: 'res-gourmand', to: 'res-permanence' },
      { from: 'res-unknown-1', to: 'res-unknown-2' },
      { from: 'res-quick-dead', to: 'res-reagent-economy' },
    ],
  },
];

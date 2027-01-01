// Static data extracted from the Let's Go Fishing spreadsheet (v3.3.3).
export interface UpgradeRow { cost: number; fish: number }
export interface UpgradeTable { name: string; max: number; costs: UpgradeRow[] }

export const DOCKS: string[] = ["Lake", "Desert", "Tundra", "Ocean", "Nuclear", "Abyss", "Cave", "Volcano", "Sky", "Solaris", "Galaxy"];

export const FISH_NAMES: string[] = ["Guppy", "Bass", "Catfish", "Golden Trout", "Sandscale Carp", "Armored Roller", "Spiny Puffer", "Scarabshoe Crab", "Snow-bellied Swarmer", "Frostshell Crab", "Frostdrip Spearfish", "Auroreel", "Coral Star", "Anchorfin Stingray", "Pearlescent Tetra", "Gem Whale", "Ionizing Eel", "Gammangler Fish", "Elephant's Blob", "Wastefish", "Hadal Crusher", "Live Sea Mine", "Ventilator Remora", "Wreckshell Pilferer", "Stonescale Carp", "Sturgem", "Conductive Eel", "Arapaim-al", "Molten Archerfish", "Lava Snail", "Obsidian-Tooth Barracuda", "Basalturtle", "Sunglazed Flying Fish", "Cloudcutter Manta", "Shocksailfish", "Lunar Sunfish", "Lanternfish Comet", "UFO", "Sub-Solar Squid", "Planetary Jellyfish", "Heliocentric Clam", "Gamma Rayburst Shrimp", "Galaxia Whale", "Dark Matter Blackdragon"];

/** Power rating per fish, in the same order as FISH_NAMES (4 fish per dock). */
export const CARD_POWER: number[] = [100.0, 170.0, 290.0, 490.0, 240.0, 410.0, 690.0, 1170.0, 570.0, 970.0, 1650.0, 2800.0, 1360.0, 2310.0, 3930.0, 6680.0, 3240.0, 5510.0, 9370.0, 15930.0, 7740.0, 13150.0, 22360.0, 38020.0, 27700.0, 47090.0, 80060.0, 136080.0, 66090.0, 112360.0, 191030.0, 324740.0, 157720.0, 268140.0, 455830.0, 774930.0, 376390.0, 639870.0, 1090000.0, 1850000.0, 898180.0, 1530000.0, 2600000.0, 4410000.0];

export const UPGRADES: UpgradeTable[] = [
  { name: "Fishing Rod", max: 60, costs: [{cost:10,fish:0}, {cost:12,fish:0}, {cost:15,fish:1}, {cost:18,fish:1}, {cost:22,fish:2}, {cost:28,fish:2}, {cost:34,fish:3}, {cost:42,fish:3}, {cost:52,fish:4}, {cost:64,fish:4}, {cost:79,fish:5}, {cost:97,fish:5}, {cost:119,fish:6}, {cost:147,fish:6}, {cost:181,fish:7}, {cost:223,fish:7}, {cost:274,fish:8}, {cost:337,fish:8}, {cost:415,fish:9}, {cost:510,fish:9}, {cost:628,fish:10}, {cost:772,fish:10}, {cost:950,fish:11}, {cost:1169,fish:11}, {cost:1437,fish:12}, {cost:1768,fish:12}, {cost:2175,fish:13}, {cost:2675,fish:13}, {cost:3291,fish:14}, {cost:4048,fish:14}, {cost:4979,fish:15}, {cost:6124,fish:15}, {cost:7532,fish:16}, {cost:9265,fish:16}, {cost:11396,fish:17}, {cost:14017,fish:17}, {cost:17241,fish:18}, {cost:21207,fish:18}, {cost:26085,fish:19}, {cost:32084,fish:19}, {cost:39464,fish:20}, {cost:48541,fish:15}, {cost:59705,fish:16}, {cost:73437,fish:17}, {cost:90328,fish:14}, {cost:111104,fish:10}, {cost:136658,fish:4}, {cost:168089,fish:15}, {cost:206749,fish:18}, {cost:254302,fish:19}, {cost:1560000,fish:25}, {cost:1920000,fish:26}, {cost:2370000,fish:29}, {cost:2910000,fish:30}, {cost:3580000,fish:33}, {cost:4400000,fish:34}, {cost:5420000,fish:37}, {cost:6660000,fish:38}, {cost:8190000,fish:41}, {cost:10080000,fish:42}] },
  { name: "Fishing Drone (x1)", max: 50, costs: [{cost:12,fish:1}, {cost:14,fish:0}, {cost:17,fish:1}, {cost:21,fish:0}, {cost:26,fish:2}, {cost:32,fish:0}, {cost:39,fish:2}, {cost:48,fish:3}, {cost:58,fish:4}, {cost:71,fish:5}, {cost:87,fish:1}, {cost:106,fish:4}, {cost:130,fish:3}, {cost:159,fish:6}, {cost:194,fish:3}, {cost:236,fish:5}, {cost:289,fish:7}, {cost:352,fish:4}, {cost:430,fish:5}, {cost:524,fish:6}, {cost:640,fish:7}, {cost:781,fish:8}, {cost:953,fish:8}, {cost:1162,fish:8}, {cost:1418,fish:0}, {cost:1730,fish:9}, {cost:2111,fish:9}, {cost:2575,fish:9}, {cost:3142,fish:10}, {cost:3833,fish:10}, {cost:4677,fish:12}, {cost:5706,fish:12}, {cost:6961,fish:12}, {cost:8492,fish:13}, {cost:10361,fish:13}, {cost:12640,fish:13}, {cost:15421,fish:3}, {cost:18814,fish:3}, {cost:22953,fish:3}, {cost:28003,fish:6}, {cost:34164,fish:6}, {cost:41680,fish:6}, {cost:50850,fish:16}, {cost:62037,fish:3}, {cost:75685,fish:16}, {cost:92336,fish:7}, {cost:112650,fish:16}, {cost:137433,fish:17}, {cost:167669,fish:17}, {cost:204556,fish:17}] },
  { name: "Upgrade Boat", max: 5, costs: [{cost:15,fish:3}, {cost:45,fish:7}, {cost:135,fish:11}, {cost:405,fish:15}, {cost:1215,fish:19}] },
  { name: "Tick Speed", max: 40, costs: [{cost:40,fish:1}, {cost:49,fish:2}, {cost:61,fish:3}, {cost:76,fish:4}, {cost:94,fish:5}, {cost:117,fish:4}, {cost:145,fish:3}, {cost:180,fish:2}, {cost:223,fish:1}, {cost:277,fish:5}, {cost:343,fish:6}, {cost:426,fish:7}, {cost:528,fish:8}, {cost:655,fish:9}, {cost:812,fish:10}, {cost:1007,fish:9}, {cost:1249,fish:8}, {cost:1549,fish:7}, {cost:1921,fish:9}, {cost:2382,fish:11}, {cost:2954,fish:12}, {cost:3663,fish:13}, {cost:4542,fish:14}, {cost:5633,fish:15}, {cost:6985,fish:14}, {cost:8661,fish:13}, {cost:10740,fish:12}, {cost:13318,fish:11}, {cost:16514,fish:10}, {cost:20478,fish:9}, {cost:25392,fish:8}, {cost:31487,fish:7}, {cost:39043,fish:6}, {cost:48414,fish:5}, {cost:60034,fish:4}, {cost:74442,fish:3}, {cost:92308,fish:2}, {cost:114462,fish:1}, {cost:141933,fish:0}, {cost:175997,fish:1}] },
  { name: "Fish Multiplier", max: 30, costs: [{cost:55,fish:0}, {cost:68,fish:1}, {cost:85,fish:2}, {cost:107,fish:3}, {cost:134,fish:4}, {cost:167,fish:5}, {cost:209,fish:6}, {cost:262,fish:7}, {cost:327,fish:0}, {cost:409,fish:1}, {cost:512,fish:2}, {cost:640,fish:3}, {cost:800,fish:4}, {cost:1000,fish:5}, {cost:1250,fish:6}, {cost:1563,fish:7}, {cost:1953,fish:0}, {cost:2442,fish:1}, {cost:3053,fish:2}, {cost:3816,fish:3}, {cost:4770,fish:4}, {cost:5963,fish:5}, {cost:7453,fish:6}, {cost:9317,fish:7}, {cost:11646,fish:0}, {cost:14558,fish:1}, {cost:18197,fish:2}, {cost:22747,fish:3}, {cost:28434,fish:4}, {cost:35542,fish:5}] },
  { name: "Rod Multiplier", max: 20, costs: [{cost:75,fish:4}, {cost:97,fish:4}, {cost:126,fish:5}, {cost:164,fish:5}, {cost:214,fish:3}, {cost:278,fish:3}, {cost:362,fish:4}, {cost:470,fish:4}, {cost:611,fish:5}, {cost:795,fish:5}, {cost:1033,fish:6}, {cost:1344,fish:6}, {cost:1747,fish:8}, {cost:2271,fish:8}, {cost:2953,fish:8}, {cost:3838,fish:8}, {cost:4990,fish:9}, {cost:6487,fish:9}, {cost:8434,fish:9}, {cost:10964,fish:9}] },
  { name: "Drone Multiplier", max: 20, costs: [{cost:95,fish:5}, {cost:123,fish:5}, {cost:160,fish:6}, {cost:208,fish:6}, {cost:271,fish:8}, {cost:352,fish:8}, {cost:458,fish:9}, {cost:596,fish:9}, {cost:774,fish:3}, {cost:1007,fish:3}, {cost:1309,fish:7}, {cost:1702,fish:7}, {cost:2213,fish:10}, {cost:2877,fish:10}, {cost:3740,fish:8}, {cost:4862,fish:8}, {cost:6321,fish:6}, {cost:8217,fish:0}, {cost:10683,fish:3}, {cost:13888,fish:3}] },
  { name: "Double Tick Chance", max: 30, costs: [{cost:125,fish:8}, {cost:152,fish:8}, {cost:186,fish:8}, {cost:226,fish:9}, {cost:276,fish:9}, {cost:337,fish:9}, {cost:412,fish:8}, {cost:502,fish:8}, {cost:613,fish:8}, {cost:748,fish:9}, {cost:913,fish:9}, {cost:1113,fish:9}, {cost:1359,fish:10}, {cost:1658,fish:10}, {cost:2022,fish:10}, {cost:2467,fish:6}, {cost:3010,fish:6}, {cost:3673,fish:6}, {cost:4481,fish:12}, {cost:5466,fish:12}, {cost:6669,fish:12}, {cost:8137,fish:13}, {cost:9927,fish:13}, {cost:12111,fish:13}, {cost:14775,fish:12}, {cost:18026,fish:12}, {cost:21992,fish:12}, {cost:26830,fish:13}, {cost:32732,fish:0}, {cost:39934,fish:0}] },
  { name: "Fishing Drone (x2)", max: 30, costs: [{cost:145,fish:0}, {cost:176,fish:1}, {cost:215,fish:2}, {cost:263,fish:3}, {cost:321,fish:4}, {cost:391,fish:5}, {cost:478,fish:6}, {cost:583,fish:7}, {cost:711,fish:8}, {cost:868,fish:9}, {cost:1059,fish:10}, {cost:1292,fish:11}, {cost:1576,fish:0}, {cost:1923,fish:1}, {cost:2346,fish:2}, {cost:2862,fish:3}, {cost:3492,fish:4}, {cost:4260,fish:5}, {cost:5198,fish:6}, {cost:6341,fish:7}, {cost:7736,fish:8}, {cost:9438,fish:9}, {cost:11515,fish:10}, {cost:14048,fish:11}, {cost:17139,fish:0}, {cost:20910,fish:1}, {cost:25510,fish:2}, {cost:31123,fish:3}, {cost:37970,fish:4}, {cost:46323,fish:5}] },
  { name: "Shiny Fish Chance", max: 25, costs: [{cost:175,fish:2}, {cost:215,fish:6}, {cost:264,fish:10}, {cost:325,fish:2}, {cost:400,fish:6}, {cost:492,fish:10}, {cost:605,fish:12}, {cost:745,fish:13}, {cost:916,fish:10}, {cost:1127,fish:2}, {cost:1387,fish:6}, {cost:1706,fish:10}, {cost:2098,fish:6}, {cost:2581,fish:10}, {cost:3174,fish:14}, {cost:3904,fish:12}, {cost:4803,fish:0}, {cost:5907,fish:0}, {cost:7266,fish:12}, {cost:8937,fish:10}, {cost:10993,fish:14}, {cost:13522,fish:12}, {cost:16632,fish:10}, {cost:20457,fish:14}, {cost:25162,fish:12}] },
  { name: "Drone Base Power", max: 30, costs: [{cost:205,fish:0}, {cost:246,fish:4}, {cost:295,fish:8}, {cost:354,fish:12}, {cost:425,fish:0}, {cost:510,fish:4}, {cost:612,fish:8}, {cost:734,fish:12}, {cost:881,fish:0}, {cost:1057,fish:4}, {cost:1269,fish:8}, {cost:1523,fish:12}, {cost:1827,fish:0}, {cost:2193,fish:4}, {cost:2632,fish:8}, {cost:3158,fish:12}, {cost:3790,fish:8}, {cost:4548,fish:8}, {cost:5457,fish:9}, {cost:6549,fish:9}, {cost:7859,fish:10}, {cost:9431,fish:10}, {cost:11317,fish:11}, {cost:13580,fish:11}, {cost:16296,fish:12}, {cost:19556,fish:0}, {cost:23467,fish:1}, {cost:28160,fish:2}, {cost:33793,fish:3}, {cost:40551,fish:14}] },
  { name: "Triple Tick Chance", max: 25, costs: [{cost:245,fish:3}, {cost:301,fish:3}, {cost:370,fish:3}, {cost:455,fish:7}, {cost:560,fish:7}, {cost:689,fish:7}, {cost:848,fish:11}, {cost:1043,fish:11}, {cost:1283,fish:11}, {cost:1578,fish:12}, {cost:1941,fish:12}, {cost:2388,fish:12}, {cost:2937,fish:13}, {cost:3613,fish:13}, {cost:4444,fish:13}, {cost:5466,fish:14}, {cost:6724,fish:14}, {cost:8270,fish:14}, {cost:10173,fish:16}, {cost:12513,fish:16}, {cost:15391,fish:17}, {cost:18930,fish:17}, {cost:23285,fish:18}, {cost:28640,fish:18}, {cost:35228,fish:18}] },
  { name: "Upgrade Tier 2 Boat", max: 5, costs: [{cost:2000000,fish:23}, {cost:3000000,fish:27}, {cost:4500000,fish:31}, {cost:6750000,fish:35}, {cost:10120000,fish:39}] },
  { name: "Shiny Multiplier", max: 20, costs: [{cost:215000,fish:24}, {cost:258000,fish:25}, {cost:309600,fish:26}, {cost:371520,fish:27}, {cost:445820,fish:24}, {cost:534990,fish:25}, {cost:641990,fish:26}, {cost:770380,fish:27}, {cost:924460,fish:28}, {cost:1110000,fish:29}, {cost:1330000,fish:30}, {cost:1600000,fish:31}, {cost:1920000,fish:28}, {cost:2300000,fish:29}, {cost:2760000,fish:30}, {cost:3310000,fish:31}, {cost:3980000,fish:33}, {cost:4770000,fish:34}, {cost:5720000,fish:35}, {cost:6870000,fish:31}] },
  { name: "Tier 2 Dock Power", max: 20, costs: [{cost:325000,fish:28}, {cost:390000,fish:29}, {cost:468000,fish:30}, {cost:561600,fish:31}, {cost:673920,fish:24}, {cost:808704,fish:25}, {cost:970445,fish:26}, {cost:1164534,fish:27}, {cost:1397441,fish:28}, {cost:1676929,fish:29}, {cost:2012314,fish:30}, {cost:2414777,fish:31}, {cost:2897733,fish:32}, {cost:3477279,fish:33}, {cost:4172735,fish:34}, {cost:5007282,fish:35}, {cost:6008738,fish:36}, {cost:7210486,fish:37}, {cost:8652583,fish:38}, {cost:10383100,fish:39}] },
  { name: "Super Shiny Chance", max: 20, costs: [{cost:475000,fish:32}, {cost:570000,fish:33}, {cost:684000,fish:34}, {cost:820800,fish:35}, {cost:984960,fish:32}, {cost:1181952,fish:33}, {cost:1418342,fish:34}, {cost:1702011,fish:35}, {cost:2042413,fish:36}, {cost:2450896,fish:37}, {cost:2941075,fish:38}, {cost:3529290,fish:39}, {cost:4235148,fish:40}, {cost:5082177,fish:41}, {cost:6098613,fish:42}, {cost:7318335,fish:43}, {cost:8782002,fish:35}, {cost:10538403,fish:36}, {cost:12646083,fish:37}, {cost:15175300,fish:38}] },
  { name: "Poly Card Multi", max: 25, costs: [{cost:625000,fish:36}, {cost:750000,fish:36}, {cost:900000,fish:37}, {cost:1080000,fish:37}, {cost:1296000,fish:38}, {cost:1555200,fish:38}, {cost:1866240,fish:39}, {cost:2239488,fish:39}, {cost:2687386,fish:28}, {cost:3224863,fish:28}, {cost:3869835,fish:29}, {cost:4643802,fish:29}, {cost:5572563,fish:30}, {cost:6687075,fish:30}, {cost:8024490,fish:31}, {cost:9629388,fish:31}, {cost:11555266,fish:39}, {cost:13866319,fish:39}, {cost:16639583,fish:40}, {cost:19967500,fish:40}, {cost:23961000,fish:41}, {cost:28753200,fish:41}, {cost:34503840,fish:42}, {cost:41404608,fish:42}, {cost:49685530,fish:43}] },
  { name: "Drone Cloner", max: 30, costs: [{cost:850000,fish:36}, {cost:1020000,fish:37}, {cost:1224000,fish:38}, {cost:1468800,fish:39}, {cost:1762560,fish:32}, {cost:2115072,fish:33}, {cost:2538086,fish:34}, {cost:3045704,fish:35}, {cost:3654844,fish:40}, {cost:4385813,fish:41}, {cost:5262976,fish:42}, {cost:6315571,fish:43}, {cost:7578685,fish:40}, {cost:9094422,fish:41}, {cost:10913307,fish:42}, {cost:13095968,fish:43}, {cost:15715162,fish:40}, {cost:18858194,fish:41}, {cost:22629833,fish:42}, {cost:27155800,fish:35}, {cost:32586960,fish:28}, {cost:39104352,fish:34}, {cost:46925222,fish:25}, {cost:56310267,fish:29}, {cost:67572320,fish:35}, {cost:81086784,fish:43}, {cost:97304141,fish:40}, {cost:116764969,fish:37}, {cost:140117963,fish:34}, {cost:168141556,fish:36}] },
];

/** Gem thresholds for gilding/tributes per dock: 4 fish cards, legendary card, tribute 1, tribute 2. */
export const GILD_COSTS: number[][] = [
  [1000, 1250, 1500, 1750, 30000, 25000, 125000],
  [2000, 2250, 2500, 2750, 60000, 50000, 150000],
  [3000, 3250, 3500, 3750, 90000, 80000, 300000],
  [4000, 4250, 4500, 4750, 120000, 100000, 400000],
  [5000, 5250, 5500, 5750, 150000, 150000, 500000],
  [6000, 6250, 6500, 6750, 180000, 175000, 750000],
  [7000, 7250, 7500, 7750, 210000, 225000, 1100000],
  [8000, 8250, 8500, 8750, 240000, 266000, 1260000],
  [9000, 9250, 9500, 9750, 270000, 275000, 1380000],
  [10000, 10250, 10500, 10750, 300000, 650000, 1650000],
  [11000, 11250, 11500, 11750, 330000, 850000, 2450000],
];

export interface LegendaryDef { name: string; tribute1: string; tribute2: string; t1costs: string[]; t2costs: string[]; cards: string[]; cardCost: string }
export const LEGENDARY_FISH: LegendaryDef[] = [
  { name: "Rainbow Trout", tribute1: "Leprechaun Pet\nCap +3\n\nRainbow Floor\nMulti 1.15x", tribute2: "Mr Nibbles Pet\nCap +3\n\nAll Floor\nMultis 1.10x", t1costs: ["50m", "5qi", "20b", "15m", "25k"], t2costs: ["250m", "50qi", "100b", "75m", "125k"], cards: ["Rainbow Floor Multi 1.25x", "Rainbow Floor Multi 1.50x", "Rainbow Floor Multi 2.00x"], cardCost: "30k" },
  { name: "Dune's Eelworm", tribute1: "Golden Void Portal\nChance 5%\n\nHercules/Draco\nCap +3", tribute2: "Elixir Buff Crit\nChance +10%\n\nGolden Void Portal\nMulti 1.50x", t1costs: ["250m", "30qi", "40b", "80m", "50k"], t2costs: ["1.25b", "300qi", "200b", "400m", "150k"], cards: ["Golden Portal Multi 1.40x", "Golden Portal Multi 1.80x", "Golden Portal Multi 2.40x"], cardCost: "60k" },
  { name: "Glacial Shellstealer", tribute1: "Gleaming Vein\nChance +5%\n\nTotem Pet\nCap +5", tribute2: "Gleaming Vein\nMulti +10x\n\nVoid Drone Grade\nCap +15", t1costs: ["750m", "120qi", "80b", "100m", "80k"], t2costs: ["3.75b", "1.2sx", "400b", "500m", "300k"], cards: ["Rainbow Vein Multi  1.30x", "Rainbow Vein Multi 1.60x", "Rainbow Vein Multi 2.00x"], cardCost: "90k" },
  { name: "Megalodon", tribute1: "Cancer Star\nCap +10\n\nTriple Star\nChance +5%\n\nGalactic Floor\nMulti 1.15x", tribute2: "All Supernova\nMultis 1.25x\n\nSuper Star 10x\nChance +5%", t1costs: ["2b", "1sx", "125b", "120m", "100k"], t2costs: ["10b", "10sx", "600b", "600m", "400k"], cards: ["Star Supernova Multi 1.35x", "Star Supernova Multi 1.70x", "Star Supernova Multi 2.25x"], cardCost: "120k" },
  { name: "Radioactive Slug", tribute1: "All Bomb Crit\nMultis 2.00x\n\nWorkshop\nCap +3", tribute2: "Unlock\nGolden Plenty Bomb!", t1costs: ["3b", "25sx", "250b", "150m", "150k"], t2costs: ["15b", "125sx", "1.25t", "600m", "500k"], cards: ["Bomb Damage/Exp Gain 3x", "Bomb Damage/Exp Gain 5x", "Bomb Damage/Exp Gain 11x"], cardCost: "150k" },
  { name: "Cthulhu", tribute1: "All Dock Ticks\nReqs -10%\n\nSuper Shiny\nMulti +3x", tribute2: "Unlock\n+1 Drone!", t1costs: ["4b", "125sx", "400b", "200m", "175k"], t2costs: ["20b", "625sx", "2t", "1b", "750k"], cards: ["Divine Relics Cap +1", "Divine Relics Cap +2", "Divine Relics Cap +4"], cardCost: "180k" },
  { name: "Glimmering Geoduck", tribute1: "Fragment Gain per Mythic Chest Owned +0.25%\n\nPolychrome Star Card Multi 1.25x", tribute2: "Unlock Golden Gem Bomb!\n\nPolychrome Ore Card Multi 1.30x", t1costs: ["8b", "12.5oc", "10t", "300m", "225k"], t2costs: ["35b", "125oc", "50t", "1.5b", "1.1m"], cards: ["Banked Freebie 1.14x", "Banked Freebie 1.28x", "Banked Freebie 1.56x"], cardCost: "210k" },
  { name: "Laviathan", tribute1: "Unlock Infernal Ore and Bar Cards!", tribute2: "Unlock Infernal Fish and Legendary Fish Cards!", t1costs: ["16b", "66oc", "60t", "666m", "266k"], t2costs: ["66b", "666oc", "160t", "6.66b", "1.26m"], cards: ["Bar Output Multiplier 1.40x", "Bar Output Multiplier 1.80x", "Bar Output Multiplier 2.40x"], cardCost: "240k" },
  { name: "Storm Serpent", tribute1: "Unlock Golden Exp Bomb\nCrab Pet Cap +5\nLootbug Banked Cap +10", tribute2: "Unlock Golden Eye of Newt\nCetus Star Cap +10\nLootbug Loot Multi 1.20x", t1costs: ["40b", "75no", "250t", "999m", "275k"], t2costs: ["150b", "755no", "700t", "9.99b", "1.38m"], cards: ["Super Stonks Multiplier 1.14x", "Super Stonks Multiplier 1.28x", "Super Stonks Multiplier 1.56x"], cardCost: "270k" },
  { name: "Melting Gobbous", tribute1: "All Star Multi 1.20x\nRainbow Portal Chance +2% \nNotice Upgrade Cap +5", tribute2: "Pet Quest Cap +1\nUnlock Golden Lootbug Lantern\nGolden Frog Chance +1%", t1costs: ["5t", "2no", "425t", "40b", "650k"], t2costs: ["50t", "25no", "1.25q", "140b", "1.65m"], cards: ["Gems From Freebie +10%", "Gems From Freebie +20%", "Gems From Freebie +30%"], cardCost: "300k" },
  { name: "Blackened Basker", tribute1: "All Drone Grade Caps +5\nRadiant Super Star Chance +2%\nUnlock Golden Hamburger", tribute2: "Unlock +1 Mining Drone!\nRadiant Star Chance +2%", t1costs: ["8t", "8no", "950t", "100b", "850k"], t2costs: ["95t", "250no", "4q", "250b", "2.45m"], cards: ["Super Stonks Chance +0.15%", "Super Stonks Chance +0.30%", "Super Stonks Chance +0.60%"], cardCost: "330k" },
];

export const ENHANCEMENTS: { name: string; max: number }[] = [
  { name: "Fish Multiplier", max: 255 },
  { name: "Fishing Drone (x1)", max: 25 },
  { name: "Rod Multiplier", max: 20 },
  { name: "Tick Speed", max: 20 },
  { name: "Drone Multiplier", max: 25 },
  { name: "Token Multiplier", max: 20 },
  { name: "Double Tick Chance", max: 20 },
  { name: "Tiny Notice Chance", max: 20 },
  { name: "Shiny Multiplier", max: 20 },
  { name: "Fishing Drone (x3)", max: 20 },
  { name: "Tier 2 Dock Ticks", max: 10 },
  { name: "Triple Tick Chance", max: 20 },
  { name: "Super Shiny Multi", max: 20 },
  { name: "Tier 2 Dock Power", max: 20 },
  { name: "Poly Card Multi", max: 20 },
];

export const FISHING_SKILLS = [
  "Fishing With Friends",
  "Let's Pick Up The Pace",
  "Friendship Ended With Tier 1 Items",
  "With This Fish I Summon Two More Fish",
  "Motley School",
  "Completionist Gatekeeper",
] as const;

/** Gem cost for the next level (index 0..2) of each fishing skill. */
export const SKILL_COSTS: Record<string, number[]> = {
  fwf: [5000, 6250, 7750],
  lpu: [5000, 6250, 7750],
  friendship: [6250, 7750, 9750],
  wtf: [6250, 7750, 9750],
  motley: [12500, 15625, 19500],
  completionist: [12500, 15625, 19500],
};

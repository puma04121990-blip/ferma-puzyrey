// Stable logical IDs; physical files may change without changing collider or gameplay.
export type Asset=Readonly<{file:string;type:'svg'|'png'|'webp';width:number;height:number;quality:'prototype'|'approved'}>;
const prototype:Readonly<Record<string,Asset>>={

  "menu_logo": {
    "file": "menu_logo.webp",
    "type": "webp",
    "width": 652,
    "height": 561,
    "quality": "approved"
  },
  "menu_characters": {
    "file": "menu_characters.webp",
    "type": "webp",
    "width": 652,
    "height": 642,
    "quality": "approved"
  },

  "field_zone_1": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "field_zone_2": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "field_zone_3": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "field_zone_4": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "field_zone_5": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "ice_overlay": {
    "file": "ice_overlay.svg",
    "type": "svg",
    "width": 256,
    "height": 256,
    "quality": "prototype"
  },
  "bubble_red": {
    "file": "bubble_red.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "bubble_orange": {
    "file": "bubble_orange.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "bubble_green": {
    "file": "bubble_green.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "bubble_yellow": {
    "file": "bubble_yellow.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "bubble_purple": {
    "file": "bubble_purple.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "cannon_base": {
    "file": "cannon_base.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "cannon_barrel": {
    "file": "cannon_barrel.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "farm_field": {
    "file": "farm_field.svg",
    "type": "svg",
    "width": 320,
    "height": 460,
    "quality": "prototype"
  },
  "booster_shovel": {
    "file": "booster_shovel.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "booster_bomb": {
    "file": "booster_bomb.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "booster_rainbow": {
    "file": "booster_rainbow.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "skin_corn": {
    "file": "skin_corn.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "garden_1": {
    "file": "garden_1.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "garden_2": {
    "file": "garden_2.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "garden_3": {
    "file": "garden_3.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "barn_1": {
    "file": "barn_1.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "barn_2": {
    "file": "barn_2.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "barn_3": {
    "file": "barn_3.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "mill_1": {
    "file": "mill_1.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "mill_2": {
    "file": "mill_2.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "mill_3": {
    "file": "mill_3.svg",
    "type": "svg",
    "width": 160,
    "height": 128,
    "quality": "prototype"
  },
  "obstacle_crate": {
    "file": "obstacle_crate.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "obstacle_animal": {
    "file": "obstacle_animal.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "skin_strawberry": {
    "file": "skin_strawberry.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "skin_pumpkin": {
    "file": "skin_pumpkin.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "skin_cucumber": {
    "file": "skin_cucumber.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "skin_plum": {
    "file": "skin_plum.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "booster_tractor": {
    "file": "booster_tractor.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "booster_beam": {
    "file": "booster_beam.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "booster_harvest": {
    "file": "booster_harvest.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "obstacle_weed": {
    "file": "obstacle_weed.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  },
  "obstacle_weed_damaged": {
    "file": "obstacle_weed_damaged.svg",
    "type": "svg",
    "width": 128,
    "height": 128,
    "quality": "prototype"
  }
};
// Populate only after the actual binary exists and is visually approved.
export const ART_OVERRIDES:Readonly<Partial<Record<string,Asset>>>=Object.freeze({

  "garden_1": {
    "file": "garden_1.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "garden_2": {
    "file": "garden_2.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "garden_3": {
    "file": "garden_3.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "barn_1": {
    "file": "barn_1.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "barn_2": {
    "file": "barn_2.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "barn_3": {
    "file": "barn_3.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "mill_1": {
    "file": "mill_1.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "mill_2": {
    "file": "mill_2.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },
  "mill_3": {
    "file": "mill_3.webp",
    "type": "webp",
    "width": 320,
    "height": 320,
    "quality": "approved"
  },


  "field_zone_1": {
    "file": "field_zone_1.webp",
    "type": "webp",
    "width": 480,
    "height": 690,
    "quality": "approved"
  },
  "field_zone_2": {
    "file": "field_zone_2.webp",
    "type": "webp",
    "width": 480,
    "height": 690,
    "quality": "approved"
  },
  "field_zone_3": {
    "file": "field_zone_3.webp",
    "type": "webp",
    "width": 480,
    "height": 690,
    "quality": "approved"
  },
  "field_zone_4": {
    "file": "field_zone_4.webp",
    "type": "webp",
    "width": 480,
    "height": 690,
    "quality": "approved"
  },
  "field_zone_5": {
    "file": "field_zone_5.webp",
    "type": "webp",
    "width": 480,
    "height": 690,
    "quality": "approved"
  },
  "bubble_red": {
    "file": "bubble_red.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "bubble_green": {
    "file": "bubble_green.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "bubble_yellow": {
    "file": "bubble_yellow.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "bubble_orange": {
    "file": "bubble_orange.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "bubble_purple": {
    "file": "bubble_purple.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "skin_corn": {
    "file": "skin_corn.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "skin_cucumber": {
    "file": "skin_cucumber.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "skin_plum": {
    "file": "skin_plum.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "skin_pumpkin": {
    "file": "skin_pumpkin.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "skin_strawberry": {
    "file": "skin_strawberry.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "cannon_base": {
    "file": "cannon_base.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "cannon_barrel": {
    "file": "cannon_barrel.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "obstacle_crate": {
    "file": "obstacle_crate.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "obstacle_animal": {
    "file": "obstacle_animal.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "obstacle_weed": {
    "file": "obstacle_weed.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "obstacle_weed_damaged": {
    "file": "obstacle_weed_damaged.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_shovel": {
    "file": "booster_shovel.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_bomb": {
    "file": "booster_bomb.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_rainbow": {
    "file": "booster_rainbow.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_tractor": {
    "file": "booster_tractor.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_beam": {
    "file": "booster_beam.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  },
  "booster_harvest": {
    "file": "booster_harvest.webp",
    "type": "webp",
    "width": 256,
    "height": 256,
    "quality": "approved"
  }
});
export function asset(id:string):Asset{
 const a=ART_OVERRIDES[id]??prototype[id];if(!a)throw Error('Unknown asset '+id);return a;
}
export function assetUrl(id:string):string{return './assets/'+asset(id).file;}
export const ASSET_IDS=Object.freeze(Object.keys(prototype));

export const FIELD_IDS=Object.freeze(['field_zone_1','field_zone_2','field_zone_3','field_zone_4','field_zone_5'] as const);
export function fieldAssetId(zone:number|undefined):typeof FIELD_IDS[number]{
 return Number.isInteger(zone)&&zone!>=1&&zone!<=FIELD_IDS.length?FIELD_IDS[zone!-1]:FIELD_IDS[0];
}

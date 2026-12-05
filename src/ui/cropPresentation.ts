export type CropStage='planted'|'growing'|'ripe';
export function cropStage(wins:number,required:number):CropStage{
 return wins>=required?'ripe':wins>0?'growing':'planted';
}
export const CROP_STAGE_LABELS:Readonly<Record<CropStage,string>>={planted:'Семена посажены',growing:'Росток растёт',ripe:'Урожай созрел'};

// Original short pastoral loop; no licensed recording or external request.
export const BEAT=0.46;
export const MELODY=[72,76,79,76,74,77,81,77,76,79,84,79,77,74,72,67,69,72,76,72,67,71,74,71,69,72,77,72,74,71,67,72] as const;
export const BASS=[48,50,52,53,45,43,41,43] as const;
export const SOUNDS={
 shot:[[67,0,.09],[55,.035,.075]],
 pop:[[79,0,.07],[84,.045,.09]],
 fall:[[60,0,.12],[52,.08,.14]],
 ice:[[91,0,.09],[86,.045,.12],[79,.09,.13]],
 damage:[[53,0,.08],[48,.045,.1]],
 hit:[[60,0,.065]],
 swap:[[64,0,.07],[67,.06,.07]],
 win:[[72,0,.18],[76,.12,.18],[79,.24,.18],[84,.36,.36]],
 lost:[[64,0,.14],[60,.13,.19],[55,.26,.23]],
 reward:[[72,0,.12],[79,.08,.16],[84,.16,.22]]
} as const;
export type Sound=keyof typeof SOUNDS;
export const midiHz=(note:number)=>440*Math.pow(2,(note-69)/12);

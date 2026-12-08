const cues = Object.freeze({
  'berry-11': Object.freeze({ kind:'crate', text:'Ящик: собери три одинаковых плода рядом — он сломается.' }),
  'berry-16': Object.freeze({ kind:'chick', text:'Собери три яблока рядом: цыплёнок спустится.',
    support:Object.freeze(['0:2','0:3','1:2']), links:Object.freeze(['1:2','2:3']) }),
  'greenhouse-19': Object.freeze({ kind:'glass', text:'Теплица: собери три одинаковых рядом со стеклом. Первое попадание даёт трещину.' }),
  'pond-29': Object.freeze({ kind:'chick', text:'Собери три груши рядом с ящиком. Опора исчезнет, цыплёнок спустится.',
    support:Object.freeze(['0:2','0:3','1:2','2:2']), links:Object.freeze(['1:2','2:2','3:2']) }),
});

export function mechanicCue(levelId, game) {
  if (game.shots !== game.initialShots || !['ready','aiming'].includes(game.phase)) return null;
  return Object.hasOwn(cues,levelId) ? cues[levelId] : null;
}

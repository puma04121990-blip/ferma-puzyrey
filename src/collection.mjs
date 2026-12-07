const card = (id, title, art, levelId, levelNumber) => Object.freeze({id,title,art,levelId,levelNumber});
export const CARD_CATALOG = Object.freeze([
  card('first-apple','Первое яблоко','fruits/apple.png','orchard-1',1),
  card('grape-branch','Виноградная ветка','fruits/grape.png','orchard-3',3),
  card('orchard-harvest','Урожай сада','fruits/pear.png','orchard-8',8),
  card('rainbow-spark','Радужная искра','boosters/rainbow.png','berry-14',14),
  card('berry-basket','Ягодная корзина','fruits/watermelon.png','berry-18',18),
  card('greenhouse-flame','Свет теплицы','boosters/fireball.png','greenhouse-28',28),
  card('pond-rescue','Друзья у пруда','ui/logo-farm.webp','pond-38',38),
  card('festival-harvest','Праздник урожая','ui/logo-farm.webp','festival-60',60),
]);

export function collectionCards(stars = {}) {
  return CARD_CATALOG.map(card => {
    const rating = stars?.[card.levelId];
    return { ...card, unlocked: Number.isInteger(rating) && rating >= 1 && rating <= 3 };
  });
}

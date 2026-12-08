const ns = 'http://www.w3.org/2000/svg';
const defs = document.createElementNS(ns,'svg');
defs.setAttribute('class','garden-symbols');
defs.setAttribute('aria-hidden','true');
defs.innerHTML = `<defs>
 <linearGradient id="g-wood" x2="0" y2="1"><stop stop-color="#f6bf66"/><stop offset="1" stop-color="#9d4c22"/></linearGradient>
 <linearGradient id="g-green" x2="0" y2="1"><stop stop-color="#b3dc66"/><stop offset="1" stop-color="#418342"/></linearGradient>
 <linearGradient id="g-earth" x2="0" y2="1"><stop stop-color="#b4723b"/><stop offset="1" stop-color="#573323"/></linearGradient>
 <linearGradient id="g-glass" x2="0" y2="1"><stop stop-color="#fff8b6"/><stop offset="1" stop-color="#ffac35"/></linearGradient>
 <radialGradient id="g-berry"><stop stop-color="#fa9fda"/><stop offset="1" stop-color="#8b347e"/></radialGradient>
 <radialGradient id="g-glow"><stop stop-color="#ffee99" stop-opacity=".85"/><stop offset="1" stop-color="#ffc84f" stop-opacity="0"/></radialGradient>
 <g id="g-crate">
  <path d="M17 33 60 17 102 30 59 48Z" fill="#6c4228" stroke="#573018" stroke-width="3"/>
  <path d="m17 33 42 15v31L17 63z" fill="#80502d" stroke="#573018" stroke-width="3"/>
  <path d="M59 48 102 30v31L59 79Z" fill="#64351d" stroke="#573018" stroke-width="3"/>
  <path d="M18 37 59 51 101 34v10L59 61 18 47zm0 15 41 14 42-16v10L59 76 18 62z" fill="var(--garden-wood,url(#g-wood))" stroke="#6b4028" stroke-width="1.5"/>
  <path d="M18 34 58 48 102 31M21 39l34 12m8 1 36-14M22 54l33 12m8 1 36-14" fill="none" stroke="#ffe2a1" opacity=".62" stroke-width="1.8" stroke-linecap="round"/>
  <path d="m20 37 8 3v26l-8-3zm29 10 8 3v26l-8-3zm12 2 7-3v26l-7 3zm32-13 7-3v26l-7 3z" fill="var(--garden-wood,url(#g-wood))" stroke="#784b2e" stroke-width="1.5"/>
  <g fill="#ffe2a1"><circle cx="23" cy="43" r="1.7"/><circle cx="53" cy="55" r="1.7"/><circle cx="65" cy="56" r="1.7"/><circle cx="96" cy="40" r="1.7"/></g>
 </g>
 <g id="g-bed">
  <ellipse cx="60" cy="67" rx="50" ry="15" fill="#352e1b" opacity=".2"/>
  <path d="M12 52 47 37 107 49 75 69Z" fill="url(#g-earth)" stroke="#62391f" stroke-width="3"/>
  <path d="m12 52 63 17 32-20v12L76 80 13 63z" fill="url(#g-wood)" stroke="#673b22" stroke-width="3" stroke-linejoin="round"/>
  <path d="m19 56 55 15 28-17M78 70v7" stroke="#ffe2a1" stroke-width="1.6" fill="none"/>
 </g>
 <g id="g-leaf">
  <path d="M0 13Q-2-2-12 0Q-16 12 0 13Q11 12 12 1Q2-2 0 13Z" fill="url(#g-green)" stroke="#3b712c" stroke-width="1.4"/>
  <path d="M0 19V-1" stroke="#719e3b" stroke-width="2.5" stroke-linecap="round"/>
 </g>
 <g id="g-blossom">
  <use href="#g-leaf"/>
  <path d="M0-12C5-16 8-11 7-7 14-7 14 0 8 2 8 9 2 10 0 5-6 10-11 5-8 1-15-2-12-9-6-7-8-13-3-15 0-12Z" fill="var(--petal,#ffc945)" stroke="#aa612e" stroke-width="1.2"/>
  <circle cy="-3" r="3" fill="#fff2a1" stroke="#c77c23" stroke-width="1"/>
 </g>
 <g id="g-fruit">
  <use href="#g-leaf"/><circle cx="-4" cy="-2" r="5" fill="url(#g-berry)"/><circle cx="4" cy="-4" r="5.6" fill="url(#g-berry)"/><circle cy="3" r="5.2" fill="url(#g-berry)"/><circle cx="2" cy="-5" r="1.2" fill="#ffb5df"/>
 </g>
 <g id="g-pole"><path d="M0 2v63" stroke="#5b341f" stroke-width="8" stroke-linecap="round"/><path d="M-1 2v61" stroke="#c08442" stroke-width="3" stroke-linecap="round"/></g>
 <g id="g-bulb">
  <circle cy="3" r="13" fill="url(#g-glow)"/><path d="M-2-1h4v4h-4z" fill="#634523"/><circle cy="6" r="4.3" fill="url(#g-glass)" stroke="#c17d32" stroke-width="1"/><circle cx="-1" cy="5" r="1.2" fill="#fff6c1"/>
 </g>
 <symbol id="prop-honey" viewBox="0 0 120 90"><ellipse cx="62" cy="76" rx="48" ry="11" fill="#403220" opacity=".24"/><use href="#g-crate"/></symbol>
 <symbol id="prop-green" viewBox="0 0 120 90"><ellipse cx="62" cy="76" rx="48" ry="11" fill="#403220" opacity=".24"/><use href="#g-crate" style="--garden-wood:url(#g-green)"/></symbol>
 <symbol id="prop-berries" viewBox="0 0 120 90"><use href="#g-bed"/><use href="#g-fruit" transform="translate(45 32)"/><use href="#g-fruit" transform="translate(78 37)"/><use href="#g-fruit" transform="translate(62 48) scale(1.13)"/></symbol>
 <symbol id="prop-bedFlowers" viewBox="0 0 120 90"><use href="#g-bed"/><use href="#g-blossom" transform="translate(44 31)"/><use href="#g-blossom" transform="translate(79 37)" style="--petal:#f5a2c2"/><use href="#g-blossom" transform="translate(62 47) scale(1.14)"/></symbol>
 <symbol id="prop-lantern" viewBox="0 0 120 90">
  <ellipse cx="54" cy="78" rx="26" ry="7" fill="#372e1e" opacity=".2"/>
  <use href="#g-pole" transform="translate(44 12)"/>
  <path d="M44 21q6-17 23-12 8 2 9 11v4" fill="none" stroke="#703f23" stroke-width="5" stroke-linecap="round"/>
  <circle cx="76" cy="45" r="28" fill="url(#g-glow)"/>
  <path d="m65 30-4 23h30l-5-23z" fill="url(#g-glass)" stroke="#844926" stroke-width="3"/>
  <path d="M62 30h27l-6-7H68zm0 24h28l-4 5H66z" fill="url(#g-wood)" stroke="#713918" stroke-width="2"/>
  <path d="M74 32v19m6-19 2 19" fill="none" stroke="#be7a31" stroke-width="1.6"/>
 </symbol>
 <symbol id="prop-flags" viewBox="0 0 120 90">
  <ellipse cx="61" cy="79" rx="44" ry="8" fill="#3c3020" opacity=".2"/><use href="#g-pole" transform="translate(23 13)"/><use href="#g-pole" transform="translate(98 10)"/>
  <path d="M23 18q34 27 75-2" stroke="#fff0b5" stroke-width="2.5" fill="none"/>
  <path d="m30 23 14 6-10 15zm18 8 16 1-8 17zm22 1 15-6-3 19zm20-8 7-4-1 16z" fill="#efb548" stroke="#964a30" stroke-width="1.4"/>
  <path d="m48 31 16 1-8 17z" fill="#ec7b89"/><path d="m70 32 15-6-3 19z" fill="#85b9e8"/>
 </symbol>
 <symbol id="prop-sign" viewBox="0 0 120 90">
  <ellipse cx="59" cy="78" rx="30" ry="8" fill="#383322" opacity=".22"/><use href="#g-pole" transform="translate(53 11)"/>
  <path d="m17 21 70-6 15 13-13 16-70 5z" fill="url(#g-wood)" stroke="#694122" stroke-width="3.3" stroke-linejoin="round"/>
  <path d="m23 24 61-5 12 9M24 37l64-6" fill="none" stroke="#ffe0a2" stroke-width="1.6" opacity=".7"/>
  <path d="m58 32 18-2m-6-4 6 4-5 5" fill="none" stroke="#663219" stroke-width="3" stroke-linecap="round"/>
  <circle cx="25" cy="32" r="2" fill="#ffe7ab"/>
 </symbol>
 <symbol id="prop-flowers" viewBox="0 0 120 90">
  <ellipse cx="58" cy="71" rx="42" ry="11" fill="#4a3e26" opacity=".2"/>
  <use href="#g-blossom" transform="translate(27 55) scale(.8)" style="--petal:#fff0cd"/><use href="#g-blossom" transform="translate(48 43) scale(1.12)" style="--petal:#f38db4"/><use href="#g-blossom" transform="translate(74 48)"/><use href="#g-blossom" transform="translate(92 58) scale(.68)" style="--petal:#ffb1d0"/>
 </symbol>
 <symbol id="prop-lights" viewBox="0 0 120 90">
  <ellipse cx="61" cy="77" rx="43" ry="8" fill="#3b3020" opacity=".2"/><use href="#g-pole" transform="translate(20 13)"/><use href="#g-pole" transform="translate(102 8)"/>
  <path d="M20 17q40 37 82-6" stroke="#6b432a" stroke-width="3" fill="none"/>
  <use href="#g-bulb" transform="translate(32 26)"/><use href="#g-bulb" transform="translate(48 32)"/><use href="#g-bulb" transform="translate(65 33)"/><use href="#g-bulb" transform="translate(81 27)"/><use href="#g-bulb" transform="translate(94 19)"/>
 </symbol>
</defs>`;
document.body.append(defs);

export function makeGardenProp(look) {
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('class','garden-prop');
  svg.setAttribute('viewBox','0 0 120 90');
  svg.setAttribute('aria-hidden','true');
  const use = document.createElementNS(ns,'use');
  use.setAttribute('href','#prop-' + look);
  svg.append(use);
  return svg;
}

const plantLook = (slot,look) => slot === 'garden' && look === 'flowers' ? 'bedFlowers' : look;
export const optionArt = (slot,look) => makeGardenProp(plantLook(slot,look));
export function mountGardenScene(scene) {
  const props = document.createElement('div');
  props.className = 'garden-props';
  props.setAttribute('aria-hidden','true');
  scene.prepend(props);
  const badge = document.createElement('span');
  badge.className = 'garden-preview-label';
  badge.textContent = 'Примерка';
  badge.hidden = true;
  scene.append(badge);
  return (profile,preview) => {
    props.replaceChildren();
    for (const slot of ['sign','flowers','lights','crates','garden','ornament']) {
      const ownedLook = profile.upgrades[slot] || (profile.cosmetics[slot] === true ? slot : '');
      const look = preview?.slot === slot ? preview.look : ownedLook;
      if (!look) continue;
      const prop = optionArt(slot,look);
      prop.dataset.slot = slot;
      if (preview?.slot === slot) prop.dataset.preview = '';
      props.append(prop);
    }
    badge.hidden = !preview;
    scene.dataset.preview = preview?.slot ?? '';
  };
}

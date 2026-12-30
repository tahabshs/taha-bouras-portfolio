import type { Text } from '../lib/i18n';

/** What a free evening looks like, hour by hour. */
export const chess = { user: 'tahaotaku3', link: 'https://www.chess.com/member/tahaotaku3', rating: '1030' };

export const singers = {
  first: { en: 'Umm Kulthum', fr: 'Oum Kalthoum' } satisfies Text,
  then: { en: 'Fairuz, Abdel Halim Hafez and George Wassouf', fr: 'Fairouz, Abdel Halim Hafez et George Wassouf' } satisfies Text,
};

/** Three rows of titles that slide past while the page scrolls. */
export const anime: string[][] = [
  ['Attack on Titan', 'Death Note', 'Naruto', 'Vinland Saga', 'Monster'],
  ['One Piece', 'Hunter × Hunter', 'Code Geass', 'Bleach', 'Berserk'],
  ['Fullmetal Alchemist', 'Jujutsu Kaisen', 'Steins;Gate', 'Demon Slayer', 'Dragon Ball Z'],
];

export const games = {
  favourite: 'Ghost of Tsushima',
  others: ['God of War', 'The Last of Us', 'Red Dead Redemption', 'GTA V', 'Resident Evil', 'Minecraft', 'Call of Duty', 'PUBG', 'PES Mobile'],
};

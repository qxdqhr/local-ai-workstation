import { haircolour, home, mood, occupations, revision, seasons, timeofday } from './snapshot.ts';

export function pickCommunityPrompt(random = Math.random, overrides: { character?: boolean; scene?: boolean } = {}) {
  const draw = (rows: string[]) => rows[Math.floor(random() * rows.length)]!;
  // Named character triggers already specify identity and often hair colour.
  const subject = overrides.character ? draw(mood) :
    ['adult ' + draw(occupations), draw(haircolour) + ' hair', draw(mood)].join(', ');
  const scene = [...(overrides.scene ? [] : [draw(home)]), draw(seasons), draw(timeofday)].join(', ');
  const source = (text: string) => ({
    id: 'jumbo:' + revision + ':' + text, revision: 1, name: 'Jumbo · ' + text,
  });
  return {
    positive: subject + ', ' + scene,
    picks: { character: source(subject), plot: source(scene) },
  };
}

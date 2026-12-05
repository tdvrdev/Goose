// Cutscene scripts. Each line: { who, text, do? } where `do` changes the scene.
// Actor ids used by the cutscene scene: goose, toerna, nathan, or an opponent id.

export const INTRO = {
  stage: 'groningen',
  music: 'title',
  actors: { goose: { x: 330, facing: 1 }, toerna: { x: 560, facing: -1, freed: true } },
  lines: [
    { who: 'narrator', text: 'Groningen. A perfectly normal evening.' },
    { who: 'narrator', text: 'Two silly geese are walking along the canal, on their way to the Bucket Palace. Again.' },
    { who: 'toerna', text: 'Happy almost-8-months, silly goose.' },
    { who: 'goose', text: 'Happy almost-8-months, silly goose. Hold on, one more TikTok...' },
    { who: 'narrator', text: 'Suddenly, the street lights flicker. The colours start to fade...', do: 'grey' },
    { who: 'nathan', text: 'What are you two doing?', do: 'nathan' },
    { who: 'toerna', text: 'Nathan.' },
    { who: 'nathan', text: 'Exactly.' },
    { who: 'nathan', text: 'I am Evil Nathan, Lord of Nothing. And I am taking EVERYTHING you love.' },
    { who: 'narrator', text: 'The sweatpants. The bow collection. Even the iPhone, now filled with cursed AI slop. And...', do: 'shake' },
    { who: 'goose', text: 'TOERNA!', do: 'kidnap' },
    { who: 'nathan', text: 'Bring them to the Void! Muahaha!', do: 'nathanLeave' },
    { who: 'narrator', text: 'Silence. Then one single, furious honk.', do: 'color' },
    { who: 'goose', text: 'Oh, it is ON. Nobody steals my silly goose.' },
  ],
};

export const BEFORE_FINAL = [
  { who: 'narrator', text: 'Behind the door, the Void of Nothing is waiting.' },
];

export const CLIMAX = {
  nathanEnough: 'ENOUGH! Time for my ultimate move...',
  title: 'THE NATHAN',
  despair: 'I can\'t do Nathan...',
  cheer: 'SILLY GOOSE! You CAN do Nathan!',
  mash: 'MASH ANY BUTTON TO GET UP!',
  mode: 'SILLY GOOSE MODE!',
  finishPrompt: 'HONK HIM!',
  finisher: 'SILLYALITY',
};

export const ENDING = {
  stage: 'void',
  music: 'ending',
  actors: { goose: { x: 360, facing: 1 }, nathan: { x: 620, facing: -1, small: true } },
  lines: [
    { who: 'nathan', text: 'I... I can\'t do... me.' },
    { who: 'narrator', text: 'And just like that, Evil Nathan became... nothing.', do: 'nathanVanish' },
    { who: 'narrator', text: 'The colours come back. The bucket, the sweatpants and the bows fall gently from the sky.', do: 'returned' },
    { who: 'toerna', text: 'You did it! You actually did Nathan!', do: 'toernaArrive' },
    { who: 'goose', text: 'Told you. Never underestimate a silly goose.' },
    { who: 'toerna', text: 'Can you believe it has been 8 months already?' },
    { who: 'goose', text: 'Wait... 8 months? Is today...?' },
    { who: 'toerna', text: 'Happy 8 months. Come, I want to show you something.' },
  ],
};

export const STAGE_MUSIC = { groningen: 'groningen', bucket: 'bucket', uni: 'uni', hospital: 'hospital', edge: 'edge', void: 'void' };

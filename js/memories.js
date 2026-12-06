// The wholesome ending: a little photo album of moments, then Toerna's message.
// Each moment: { label, caption, photo } or { label, caption, video, poster }. `special: true` gets the gold frame.
export const MEMORIES = {
  title: 'Silly goose moments',
  intro: 'Before you go... let\'s look back at some of our favourite moments.',
  moments: [
    { label: 'Groningen, golden hour', caption: 'You stopped to look at the sky. I stopped to look at you.', photo: 'assets/memories/canal.jpg' },
    { label: 'Fit check', caption: 'Peace sign, fluffy hood, zero hesitation. Main character energy.', photo: 'assets/memories/street.jpg' },
    { label: 'Shopping mission', caption: 'Two silly geese, one very serious shopping trip. We bought nothing we needed.', photo: 'assets/memories/shop-selfie.jpg' },
    { label: 'Our IKEA date', caption: 'Walking through fake living rooms with you. Honestly one of my favourite dates ever.', photo: 'assets/memories/ikea.jpg' },
    { label: 'Sunset by the tracks', caption: 'Pretty sky. Prettier company.', photo: 'assets/memories/sunset-train.jpg' },
    { label: 'My favourite moment', caption: 'Recreating the meme: the hungriest one goes straight for the snacks. The grapes never stood a chance.', video: 'assets/memories/snack-meme.mp4', poster: 'assets/memories/snack-meme-poster.jpg' },
    { label: '', caption: '', photo: 'assets/memories/martini.jpg', special: true, stamp: 'SILLY GOOSE OF THE YEAR' },
  ],
  message: 'Hi my cutie baby,\n\n'
    + 'Eight months is a really long time,\n'
    + 'but every day I stay with you,\n'
    + 'I\'m so happy that you\'re mine.\n\n'
    + 'You can be such a silly goose,\n'
    + 'or an angry little kitten too,\n'
    + 'but as long as we talk it out and hug a lot,\n'
    + 'there is nothing we can\'t get through.\n\n'
    + 'Your hugs can fix my hardest day,\n'
    + 'your laugh makes all the grey go away.\n\n'
    + 'I love you, and you love me,\n'
    + 'and if we keep going day by day,\n'
    + 'we\'ll become such a loving family.\n\n'
    + 'Here\'s to eight months, and so many more,\n'
    + 'my silly goose, the one I adore.',
  from: 'Toerna',
  signoff: 'Happy 8 months, silly goose',
};

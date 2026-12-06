// The wholesome ending: a little photo album of moments, then Toerna's message.
// Each moment: { label, caption, photo } or { label, caption, video, poster }. `special: true` gets the gold frame.
export const MEMORIES = {
  title: 'Silly goose moments',
  intro: 'Before you go... let\'s look back at some of our favourite moments.',
  moments: [
    { label: 'Groningen, golden hour', caption: 'You stopped to look at the boats. I stopped to look at you.', photo: 'assets/memories/canal.jpg' },
    { label: 'Fit check', caption: 'Peace sign, fluffy hood, zero hesitation. Main character energy.', photo: 'assets/memories/street.jpg' },
    { label: 'Shopping mission', caption: 'Two silly geese, one very serious shopping trip. We bought nothing we needed.', photo: 'assets/memories/shop-selfie.jpg' },
    { label: 'Our IKEA date', caption: 'Walking through fake living rooms with you. Honestly one of my favourite dates ever.', photo: 'assets/memories/ikea.jpg' },
    { label: 'Sunset by the tracks', caption: 'Pretty sky. Prettier company.', photo: 'assets/memories/sunset-train.jpg' },
    { label: 'My favourite moment', caption: 'Recreating the meme: the hungriest one goes straight for the snacks. The grapes never stood a chance.', video: 'assets/memories/snack-meme.mp4', poster: 'assets/memories/snack-meme-poster.jpg' },
    { label: 'And finally... Exhibit A', caption: 'The funniest photo ever taken in Groningen. No context. None needed.', photo: 'assets/memories/martini.jpg', special: true, stamp: 'SILLY GOOSE OF THE YEAR' },
  ],
  message: '[Placeholder] Toerna\'s personal message goes here.',
  from: 'Toerna',
  signoff: 'Happy 8 months, silly goose',
};

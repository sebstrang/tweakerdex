// One bird a week, drawn in its own country. Monday changes it; the list comes round again at the end.
// art: the habitat drawing. side: where the words sit on the photo (l, r, or b for along the bottom).
// beat: seconds per wingbeat or pair of steps. cross: seconds to cross the page.
const LAND = {
  wetland:    { ink: '#16323f', sky: '#cfdfe1', low: '#eef2ee', tint: '#cfdcde' },
  coast:      { ink: '#123b50', sky: '#bcd9e6', low: '#eef4f4', tint: '#c6dde6' },
  forest:     { ink: '#24402a', sky: '#d5dfbd', low: '#f1f3e6', tint: '#d6dfc6' },
  outback:    { ink: '#4a2415', sky: '#f0cfa6', low: '#faf0e2', tint: '#f0dcc0' },
  ocean:      { ink: '#142f4d', sky: '#b9cfe2', low: '#eaf1f4', tint: '#c9d8e6' },
  rainforest: { ink: '#123c32', sky: '#bfdccb', low: '#e9f3ea', tint: '#c9dfd0' },
  garden:     { ink: '#43243a', sky: '#f0cfd6', low: '#f8eef0', tint: '#ecd6dc' },
  hedgerow:   { ink: '#37331c', sky: '#e3dcb4', low: '#f5f2e2', tint: '#e3dec2' },
  lake:       { ink: '#1b3c3e', sky: '#c6dcd8', low: '#eef4f2', tint: '#cbded9' },
  snow:       { ink: '#252e48', sky: '#ccd5e8', low: '#f3f5f9', tint: '#d5dcea' },
}
const WEEKS = [
  { in: 'AU', slug: 'brolga', art: 'wetland', side: 'r', pos: '62% 42%', mpos: '57%', beat: 1.36, cross: 34, by: 'Graham Winterflood, CC BY-SA' },
  { in: 'AU', slug: 'laughing-kookaburra', art: 'garden', side: 'l', pos: '50% 40%', mpos: '48%', beat: .95, cross: 28, by: 'Jack Morgan, CC BY-NC', id: 73510016 },
  { in: 'AU', slug: 'black-browed-albatross', art: 'ocean', side: 'b', pos: '50% 40%', mpos: '40%', beat: 6, cross: 40, by: 'Ryan F. Mandelbaum, CC BY', id: 467937270 },
  { in: 'AU', slug: 'galah', art: 'outback', side: 'l', pos: '50% 40%', mpos: '50%', beat: .9, cross: 26, by: 'Graham Winterflood, CC BY-SA', id: 72563384 },
  { in: 'AU', slug: 'southern-cassowary', art: 'rainforest', side: 'r', pos: '50% 40%', mpos: '40%', beat: 1.8, cross: 48, walk: 1, by: 'Oscar Dove, CC BY', id: 346814420 },
  { in: 'AU', slug: 'white-bellied-sea-eagle', art: 'coast', side: 'b', pos: '50% -13svh', mpos: '72%', beat: 3.6, cross: 46, by: 'rodedmonds, CC BY-NC' },
  { in: 'AU', slug: 'superb-fairywren', art: 'garden', side: 'l', pos: '50% 40%', mpos: '62%', beat: .5, cross: 24, small: 1, by: 'Bird Explorers, CC BY-NC', id: 27442060 },
  { in: 'AU', slug: 'australian-pelican', art: 'wetland', side: 'b', pos: '50% 30%', mpos: '50%', beat: 2.2, cross: 40, by: 'David McCorquodale, CC BY-NC', id: 29239212 },
  { in: 'AU', slug: 'rainbow-lorikeet', art: 'forest', side: 'r', pos: '40% 40%', mpos: '9%', beat: .8, cross: 24, by: 'lrathbone, CC BY-NC' },
  { in: 'AU', slug: 'wedge-tailed-eagle', art: 'outback', side: 'r', pos: '50% 40%', mpos: '40%', beat: 5, cross: 46, by: 'David Wesolowski, CC BY-NC-SA', id: 260645301 },
  { in: 'AU', slug: 'black-swan', art: 'lake', side: 'b', pos: '50% 40%', mpos: '84%', beat: 1.1, cross: 32, by: 'inat8945, CC BY-NC', id: 352807370 },
  { in: 'AU', slug: 'emu', art: 'outback', side: 'l', pos: '50% 50%', mpos: '48%', beat: 1.7, cross: 44, walk: 1, by: 'Darryl Kirby, CC BY-NC-SA' },
  { in: 'GB-ENG', slug: 'european-robin', art: 'hedgerow', side: 'l', pos: '50% 30%', mpos: '50%', beat: .6, cross: 26, small: 1, by: 'Alexis Tinker-Tsavalas, CC BY', id: 30476100 },
  { in: 'GB-ENG', slug: 'mute-swan', art: 'lake', side: 'r', pos: '50% 40%', mpos: '50%', beat: 1.2, cross: 34, by: 'spinomaly, CC BY-NC', id: 253529360 },
  { in: 'GB-ENG', slug: 'red-kite', art: 'hedgerow', side: 'b', pos: '50% 30%', mpos: '50%', beat: 4.2, cross: 42, by: 'Dr. Sven Gippner, CC BY', id: 385450468 },
  { in: 'JP', slug: 'hooded-crane', art: 'snow', side: 'b', pos: '50% 40%', mpos: '50%', beat: 1.3, cross: 36, by: 'Royle Safaris, CC BY-NC', id: 416195889 },
  { in: 'JP', slug: 'whooper-swan', art: 'lake', side: 'b', pos: '50% 50%', mpos: '40%', beat: 1.2, cross: 34, by: 'Austin 0201, CC BY', id: 13096818 },
  { in: 'JP', slug: 'black-kite', art: 'snow', side: 'b', pos: '50% 40%', mpos: '50%', beat: 4.4, cross: 42, by: 'Dhruva Punde, CC BY-NC', id: 538862178 },
]

// [file name, caption]. To add a picture, put it in images/ and thumbs/ and add a line here.
const PICTURES = [
  ['01-four-friends', 'Four friends in Ribbon Plaza'],
  ['21-island-from-above', 'The whole island in bloom'],
  ['05-sky-rings', 'Flying through the sky rings'],
  ['06-starlace-palace', 'Starlace Palace in the sunshine'],
  ['27-night-starlace-castle', 'Starlace Palace at night'],
  ['23-whole-world-high', 'The whole world from high above'],
  ['24-mirror-lake', 'Mirror Lake and its lily pads'],
  ['25-sugarfrost-peak', 'Sugarfrost Peak in the snow'],
  ['28-sunset-pony-meadow', 'Pony Meadow at sunset'],
  ['29-night-mirror-lake', 'Mirror Lake under the stars'],
  ['31-hud-in-plaza', 'Four friends, with the game screen on'],
  ['32-celebration-cake', 'Celebration Cake, a cake you can climb'],
  ['33-chocolate-river', 'Chocolate River and its wooden bridges'],
  ['34-chiming-tower', 'Chiming Tower in Lindenlight'],
  ['35-linden-square', 'Linden Square and its little houses'],
  ['36-moon-observatory', 'Moon Observatory'],
  ['37-crystal-cave', 'Crystal Cave on Moonpetal Isle'],
  ['38-coral-crown-palace', 'Coral Crown Palace'],
  ['39-splash-slides', 'Splash Slides by the lagoon'],
  ['40-star-comet-station', 'Star Comet Station at Starspin Fair'],
  ['41-twinkle-big-top', 'The Twinkle Big Top'],
  ['42-coral-crown-lagoon', 'Coral Crown Lagoon from the water'],
  ['43-fernwild-isle', 'Fernwild Isle'],
  ['44-lindenlight', 'Lindenlight from the hill'],
  ['45-moonpetal-isle', 'Moonpetal Isle'],
  ['46-starspin-fair', 'Starspin Fair'],
  ['47-sweetwhirl-isle', 'Sweetwhirl Isle'],
  ['48-farm-pond', 'The pond at Clover Farm'],
  ['49-night-coral-crown-lagoon', 'Coral Crown Lagoon at night'],
  ['50-night-moonpetal-isle', 'Moonpetal Isle under the moon'],
  ['51-night-pearly-cove', 'Pearly Cove at night'],
  ['52-night-star-comet-station', 'Starspin Fair after dark'],
  ['53-night-sugarfrost-peak', 'Sugarfrost Peak at night'],
  ['54-sunset-fernwild-isle', 'Fernwild Isle at sunset'],
  ['55-sunset-linden-square', 'Lindenlight at sunset'],
  ['56-sunset-sweetwhirl-isle', 'Sweetwhirl Isle at sunset'],
  ['15-clover-farm', 'Hay cart ride at Clover Farm'],
  ['02-wishing-fountain', 'The Wishing Fountain at night'],
  ['11-pony-ride', 'Winged ponies in Pony Meadow'],
  ['20-dress-up-friends', 'Dressed up and ready'],
  ['12-rainbow-falls', 'Rainbow Falls'],
  ['09-whisperwood', 'Whisperwood after dark'],
  ['16-swan-carousel', 'The swan carousel'],
  ['03-petal-spire', 'Petal Spire'],
  ['18-car-ride', 'Room for four in the car'],
  ['08-pearly-cove', 'The big wheel at Pearly Cove'],
  ['04-cloud-garden', 'Cloud Garden'],
  ['19-lantern-festival', 'Fireworks at the festival'],
  ['17-little-homes', 'Flowerpot and cupcake homes'],
  ['14-treehouses', 'Nestling Treehouses'],
  ['13-dozy-turtle', 'Dozy Turtle Isle'],
  ['22-tea-picnic', 'A tea picnic in the flowers'],
];

const $ = (id) => document.getElementById(id);
const viewer = $('viewer');
let at = 0;

function show(k) {
  at = (k + PICTURES.length) % PICTURES.length;
  const [file, text] = PICTURES[at];
  $('big').src = `images/${file}.webp`;
  $('big').alt = text;
  $('caption').textContent = `${text} (${at + 1} of ${PICTURES.length})`;
}

PICTURES.forEach(([file, text], k) => {
  const card = document.createElement('button'), img = document.createElement('img'), label = document.createElement('span');
  card.type = 'button';
  card.className = 'card';
  img.src = `thumbs/${file}.webp`;
  img.alt = '';
  img.width = 640;
  img.height = 360;
  label.textContent = text;
  card.append(img, label);
  card.addEventListener('click', () => { show(k); viewer.showModal(); });
  $('grid').append(card);
});

$('prev').addEventListener('click', () => show(at - 1));
$('next').addEventListener('click', () => show(at + 1));
$('close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => $('grid').children[at].focus());
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(at - 1);
  if (e.key === 'ArrowRight') show(at + 1);
});

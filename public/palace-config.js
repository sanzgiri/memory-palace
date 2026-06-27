// palace-config.js
// THE UNCHANGING PALACE
// ----------------------
// This file is the single source of truth for palace geometry.
// IT IS IMMUTABLE BY DESIGN. Never let user actions mutate this object.
// If you want a new palace, ADD one — don't edit existing ones.
//
// Rules enforced by this app:
//   1. Rooms are traversed in `order` ascending. The route never changes.
//   2. Stations within a room are traversed in `order` ascending.
//   3. Renaming or moving a station is FORBIDDEN — it causes "ghosting"
//      (old imagery bleeds into new associations). If a palace is exhausted,
//      the user must FALLOW it or build a new one.
//
// Coordinates (x, y) are percentages [0-100] over the room's background image.

export const PALACE_VERSION = 1;

export const PALACES = [
  {
    id: 'core-v1',
    name: 'The Core Palace',
    description: 'Your first and most important palace. Learn it by heart.',
    rooms: [
      {
        id: 'entrance-hall',
        name: 'Entrance Hall',
        order: 0,
        // Background image — generate once with Midjourney / DALL-E, then never change.
        // Suggested prompt: "grand victorian entrance hall, wide angle, cinematic
        // lighting, distinct furniture spaced far apart, 16:9, photoreal, 8k"
        background: '/assets/rooms/entrance-hall.jpg',
        stations: [
          { order: 1, name: 'Front Door',        x: 50, y: 55 },
          { order: 2, name: 'Coat Rack',         x: 12, y: 50 },
          { order: 3, name: 'Umbrella Stand',    x: 22, y: 75 },
          { order: 4, name: 'Console Table',     x: 78, y: 62 },
          { order: 5, name: 'Mirror',            x: 88, y: 38 },
          { order: 6, name: 'Chandelier',        x: 50, y: 12 },
          { order: 7, name: 'Welcome Mat',       x: 50, y: 88 },
          { order: 8, name: 'Grandfather Clock', x: 35, y: 45 },
          { order: 9, name: 'Staircase',         x: 65, y: 45 },
          { order: 10, name: 'Suit of Armor',    x: 8,  y: 80 },
        ],
      },
      {
        id: 'library',
        name: 'Library',
        order: 1,
        background: '/assets/rooms/library.jpg',
        stations: [
          { order: 1, name: 'Reading Chair',    x: 25, y: 70 },
          { order: 2, name: 'Globe',            x: 15, y: 80 },
          { order: 3, name: 'Fireplace',        x: 50, y: 60 },
          { order: 4, name: 'Mantel Clock',     x: 50, y: 42 },
          { order: 5, name: 'Bookshelf Left',   x: 8,  y: 40 },
          { order: 6, name: 'Bookshelf Right',  x: 92, y: 40 },
          { order: 7, name: 'Writing Desk',     x: 75, y: 72 },
          { order: 8, name: 'Quill & Inkwell',  x: 80, y: 60 },
          { order: 9, name: 'Telescope',        x: 35, y: 78 },
          { order: 10, name: 'Persian Rug',     x: 50, y: 88 },
        ],
      },
      {
        id: 'kitchen',
        name: 'Kitchen',
        order: 2,
        background: '/assets/rooms/kitchen.jpg',
        stations: [
          { order: 1, name: 'Refrigerator',     x: 10, y: 50 },
          { order: 2, name: 'Stove',            x: 30, y: 55 },
          { order: 3, name: 'Oven',             x: 30, y: 75 },
          { order: 4, name: 'Sink',             x: 50, y: 60 },
          { order: 5, name: 'Dishwasher',       x: 50, y: 78 },
          { order: 6, name: 'Cutting Board',    x: 65, y: 60 },
          { order: 7, name: 'Spice Rack',       x: 75, y: 40 },
          { order: 8, name: 'Toaster',          x: 80, y: 58 },
          { order: 9, name: 'Coffee Machine',   x: 88, y: 60 },
          { order: 10, name: 'Kitchen Island',  x: 50, y: 88 },
        ],
      },
      {
        id: 'garden',
        name: 'Garden',
        order: 3,
        background: '/assets/rooms/garden.jpg',
        stations: [
          { order: 1, name: 'Garden Gate',      x: 50, y: 25 },
          { order: 2, name: 'Stone Path',       x: 50, y: 50 },
          { order: 3, name: 'Rose Bush',        x: 20, y: 55 },
          { order: 4, name: 'Birdbath',         x: 80, y: 55 },
          { order: 5, name: 'Oak Tree',         x: 12, y: 30 },
          { order: 6, name: 'Wooden Bench',     x: 50, y: 72 },
          { order: 7, name: 'Sundial',          x: 32, y: 78 },
          { order: 8, name: 'Vegetable Patch',  x: 68, y: 78 },
          { order: 9, name: 'Garden Shed',      x: 88, y: 32 },
          { order: 10, name: 'Pond',            x: 50, y: 90 },
        ],
      },
      {
        id: 'bedroom',
        name: 'Bedroom',
        order: 4,
        background: '/assets/rooms/bedroom.jpg',
        stations: [
          { order: 1, name: 'Bed',              x: 50, y: 65 },
          { order: 2, name: 'Headboard',        x: 50, y: 45 },
          { order: 3, name: 'Nightstand Left',  x: 25, y: 65 },
          { order: 4, name: 'Nightstand Right', x: 75, y: 65 },
          { order: 5, name: 'Bedside Lamp',     x: 25, y: 50 },
          { order: 6, name: 'Wardrobe',         x: 10, y: 45 },
          { order: 7, name: 'Dressing Table',   x: 88, y: 55 },
          { order: 8, name: 'Window',           x: 88, y: 25 },
          { order: 9, name: 'Rocking Chair',    x: 15, y: 78 },
          { order: 10, name: 'Rug',             x: 50, y: 90 },
        ],
      },
    ],
  },
];

// Stable, hashable IDs so that user data binds to immutable coordinates.
// stationId = `${palaceId}::${roomId}::${stationOrder}`
export function stationId(palaceId, roomId, order) {
  return `${palaceId}::${roomId}::${order}`;
}

export function findStation(stationIdStr) {
  const [palaceId, roomId, orderStr] = stationIdStr.split('::');
  const palace = PALACES.find((p) => p.id === palaceId);
  if (!palace) return null;
  const room = palace.rooms.find((r) => r.id === roomId);
  if (!room) return null;
  const station = room.stations.find((s) => s.order === Number(orderStr));
  if (!station) return null;
  return { palace, room, station };
}

export function totalStationCount() {
  return PALACES.reduce(
    (sum, p) => sum + p.rooms.reduce((s, r) => s + r.stations.length, 0),
    0,
  );
}

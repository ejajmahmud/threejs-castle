/**
 * Interactive hotspots. Each one anchors a clickable marker in 3D space to a
 * short factual blurb about that part of Neuschwanstein, shown in the info card.
 */
import type { Vec3 } from './castleConfig';

export interface Hotspot {
  id: string;
  title: string;
  /** World-space anchor for the marker. */
  position: Vec3;
  /** One-line summary shown on the marker label. */
  summary: string;
  /** Longer blurb shown in the info panel. */
  detail: string;
}

export const HOTSPOTS: Hotspot[] = [
  {
    id: 'gatehouse',
    title: 'Gatehouse (Torhaus)',
    position: [60, 30, 0],
    summary: 'The red-brick entrance',
    detail:
      'The only red-brick building of the castle and the first part completed (1873). King Ludwig II lived in its upper floor for years while the rest of Neuschwanstein was still a building site, watching his fairytale palace take shape.',
  },
  {
    id: 'square-tower',
    title: 'Square Tower',
    position: [13, 66, -15],
    summary: '45 m courtyard tower',
    detail:
      'Rising about 45 metres over the upper courtyard, the Square Tower offers sweeping views north over the Alpine foothills. Its crenellated viewing platform is purely decorative — Neuschwanstein was never meant to withstand a siege.',
  },
  {
    id: 'palas-stair-tower',
    title: 'Palas Stair Tower',
    position: [-39, 84, -11.5],
    summary: 'The tallest tower (~65 m)',
    detail:
      'The slender square stair tower beside the Palas is the highest point of the castle at roughly 65 metres. Its many-pinnacled cap, inspired by the French château of Pierrefonds, crowns the whole silhouette.',
  },
  {
    id: 'palas',
    title: 'Palas (Royal Palace)',
    position: [-40, 56, 2],
    summary: 'The five-storey great hall',
    detail:
      'The Palas is the monumental heart of the castle: five storeys holding the Throne Room and the Singers’ Hall, lavishly decorated with scenes from Wagnerian opera. Two halls bent at a shallow angle follow the rock ridge beneath them.',
  },
  {
    id: 'bower',
    title: 'Bower (Kemenate)',
    position: [-4, 26, 13.5],
    summary: 'The sunny south wing',
    detail:
      'The lower Bower closes the south side of the upper courtyard. Planned to mirror the Knights’ House with a row of saints’ statues, it was finished in simplified form in 1892, the year construction effectively stopped.',
  },
  {
    id: 'knights-house',
    title: "Knights' House",
    position: [-1, 30, -13.5],
    summary: 'Gallery with tree-trunk columns',
    detail:
      'The three-storey Knights’ House runs along the north of the upper courtyard. Its arcaded gallery is famous for stone columns carved like rough tree trunks crowned with foliage — a Romantic flourish typical of the castle.',
  },
  {
    id: 'gorge',
    title: 'Pöllat Gorge & Marienbrücke',
    position: [4, 18, -54],
    summary: 'The bridge over the ravine',
    detail:
      'Behind the castle the Pöllat stream plunges through a deep gorge spanned by the slender Marienbrücke. From that bridge comes the classic postcard view of Neuschwanstein floating above the forest.',
  },
];

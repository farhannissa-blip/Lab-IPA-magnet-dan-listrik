import { LabTopic } from '../types/lab';

export interface NarrationCue {
  id: string;
  startFrac: number; // 0..1 fallback fraction if using single custom uploaded track
  timeLabel: string; // Human-readable timestamp guide
  heading: string;
  caption: string;
  scriptText: string;
  audioUrl: string; // Built-in uploaded WAV segment path
}

export interface TopicNarrationScript {
  topic: LabTopic;
  title: string;
  defaultDurationSec: number;
  cues: NarrationCue[];
}

export const NARRATION_SCRIPTS: Record<LabTopic, TopicNarrationScript> = {
  magnet: {
    topic: 'magnet',
    title: 'Naskah Voice Over — Topik A: Sifat & Medan Magnet (Kelas 5 SD)',
    defaultDurationSec: 58,
    cues: [
      {
        id: 'mag-1',
        startFrac: 0.0,
        timeLabel: 'Babak 1 · 00:00 – 00:08',
        heading: '1. Mengenal Dua Kutub Magnet',
        caption:
          'Setiap magnet selalu punya dua kutub: Kutub Utara (U, merah) dan Kutub Selatan (S, biru).',
        scriptText:
          'Halo teman-teman kelas 5! Di meja laboratorium ini ada dua magnet batang. Setiap magnet selalu punya dua kutub, yaitu Kutub Utara berwarna merah bertanda U, dan Kutub Selatan berwarna biru bertanda S.',
        audioUrl: '/assets/aistudio/topik_A__00_00-00_08__cb897490.wav',
      },
      {
        id: 'mag-2',
        startFrac: 0.25,
        timeLabel: 'Babak 2 · 00:08 – 00:18',
        heading: '2. Kenapa Kutub Berbeda Tarik-Menarik?',
        caption:
          'Kutub U dan S langsung tarik-menarik dan menempel kuat karena garis gaya magnet dari Utara tertarik masuk ke Selatan.',
        scriptText:
          'Sekarang perhatikan. Saat Kutub Utara didekatkan dengan Kutub Selatan, keduanya langsung tarik-menarik dan menempel kuat! Kenapa? Karena garis gaya magnet yang keluar dari Kutub Utara tertarik langsung masuk ke Kutub Selatan.',
        audioUrl: '/assets/aistudio/topik_A__00_08_-00_18__916c651c.wav',
      },
      {
        id: 'mag-3',
        startFrac: 0.5,
        timeLabel: 'Babak 3 · 00:18 – 00:28',
        heading: '3. Kenapa Kutub Senama Saling Terpental?',
        caption:
          'Saat Magnet B dibalik (U ↔ U), magnet otomatis terpental menjauh karena garis gaya magnet senama saling mendorong!',
        scriptText:
          'Lalu, bagaimana jika Magnet B kita balik sehingga Kutub Utara bertemu Kutub Utara? Wah, magnetnya otomatis terpental menjauh! Itu karena kutub yang senama memiliki garis gaya magnet yang saling mendorong dan tidak bisa menyatu.',
        audioUrl: '/assets/aistudio/topik_A__00_18-00_28__5c088871.wav',
      },
      {
        id: 'mag-4',
        startFrac: 0.75,
        timeLabel: 'Babak 4 · 00:28 – 00:36',
        heading: '4. Pola Serbuk Besi & Kompas',
        caption:
          'Lihat dari atas! Serbuk besi 3D melengkung membentuk garis medan magnet, dan jarum kompas berputar mengikuti arah gayanya.',
        scriptText:
          'Lihat dari atas! Serbuk besi di sekitar magnet ikut melengkung membentuk pola garis medan magnet, dan jarum kompas pun berputar mengikuti arah gaya magnetnya. Hebat, kan?',
        audioUrl: '/assets/aistudio/topik_A__00_28-00_36__f6746791.wav',
      },
    ],
  },
  circuit: {
    topic: 'circuit',
    title: 'Naskah Voice Over — Topik B: Rangkaian Listrik Seri & Paralel (Kelas 5 SD)',
    defaultDurationSec: 74,
    cues: [
      {
        id: 'cir-1',
        startFrac: 0.0,
        timeLabel: 'Babak 1 · 00:00 – 00:10',
        heading: '1. Rangkaian Seri: Satu Jalur Tunggal',
        caption:
          'Dua bohlam disusun berurutan dalam satu jalur kabel. Saat sakelar ditutup, elektron mengalir dan kedua bohlam menyala redup.',
        scriptText:
          'Sekarang kita masuk ke papan proyek listrik! Pertama adalah rangkaian seri, di mana dua bohlam disusun berurutan dalam satu jalur kabel. Saat sakelar ditutup, elektron mengalir dan kedua bohlam menyala, namun cahayanya agak redup karena tenaga baterai dibagi dua.',
        audioUrl: '/assets/aistudio/topik_B__00_00-00_10__90750f83.wav',
      },
      {
        id: 'cir-2',
        startFrac: 0.25,
        timeLabel: 'Babak 2 · 00:10 – 00:20',
        heading: '2. Kenapa Semua Lampu Seri Padam Saat Satu Dilepas?',
        caption:
          'Saat Bohlam 1 dilepas, satu-satunya jalur listrik terputus sehingga aliran elektron berhenti dan Bohlam 2 ikut padam!',
        scriptText:
          'Coba lihat apa yang terjadi jika Bohlam 1 kita lepas. Seketika aliran elektron berhenti dan Bohlam 2 ikut padam! Kenapa begitu? Karena pada rangkaian seri hanya ada satu jalan listrik, jadi kalau satu titik putus, seluruh aliran terhenti.',
        audioUrl: '/assets/aistudio/topik_B__00_10-00_20__bc129106.wav',
      },
      {
        id: 'cir-3',
        startFrac: 0.5,
        timeLabel: 'Babak 3 · 00:20 – 00:30',
        heading: '3. Rangkaian Paralel: Jalur Bercabang & Lebih Terang',
        caption:
          'Kabel bercabang menjadi dua jalur terpisah. Kedua bohlam menyala jauh lebih terang karena tiap cabang mendapat tenaga penuh baterai!',
        scriptText:
          'Sekarang kita ubah ke rangkaian paralel! Di sini kabelnya bercabang menjadi dua jalur terpisah untuk masing-masing bohlam. Lihat cahayanya, kedua bohlam menyala jauh lebih terang karena setiap cabang mendapat tenaga penuh dari baterai.',
        audioUrl: '/assets/aistudio/topik_b__00_20-00_30__51630068.wav',
      },
      {
        id: 'cir-4',
        startFrac: 0.75,
        timeLabel: 'Babak 4 · 00:30 – 00:40',
        heading: '4. Kenapa Lampu Paralel Lain Tetap Menyala?',
        caption:
          'Walau Bohlam 1 dilepas, Bohlam 2 tetap menyala terang karena punya jalur cabang sendiri. Inilah cara pemasangan lampu di rumah kita!',
        scriptText:
          'Sekarang coba kita lepas Bohlam 1 di rangkaian paralel. Ternyata Bohlam 2 tetap menyala terang! Karena memiliki jalur cabang sendiri, listrik tetap bisa mengalir lancar ke Bohlam 2. Itulah sebabnya lampu di rumah kita dipasang secara paralel.',
        audioUrl: '/assets/aistudio/topik_b__00_30-00_40__d291069b.wav',
      },
    ],
  },
};

export function formatFullScriptForCopy(topic: LabTopic): string {
  const script = NARRATION_SCRIPTS[topic];
  const header = `${script.title}\n\n`;
  const body = script.cues
    .map((c) => `[${c.timeLabel}] ${c.heading}\n"${c.scriptText}"`)
    .join('\n\n');
  return header + body;
}

import { LabTopic } from '../types/lab';

export interface QuizQuestion {
  id: number;
  topic: LabTopic;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // ===================== TOPIK A: MAGNET (10 SOAL) =====================
  {
    id: 1,
    topic: 'magnet',
    question: 'Setiap magnet batang selalu memiliki dua kutub, yaitu...',
    options: [
      'Kutub Timur dan Kutub Barat',
      'Kutub Utara (U) dan Kutub Selatan (S)',
      'Kutub Atas dan Kutub Bawah',
      'Kutub Positif dan Kutub Netral',
    ],
    correctIndex: 1,
    explanation:
      'Setiap magnet selalu memiliki dua kutub: Kutub Utara (U) dan Kutub Selatan (S). Meskipun magnet dipotong, setiap potongannya tetap punya dua kutub.',
  },
  {
    id: 2,
    topic: 'magnet',
    question: 'Apa yang terjadi jika Kutub Utara (U) didekatkan dengan Kutub Selatan (S)?',
    options: [
      'Kedua magnet langsung terpental menjauh',
      'Kedua magnet saling tarik-menarik dan menempel',
      'Magnet kehilangan gaya tariknya',
      'Kedua magnet diam saja tanpa reaksi',
    ],
    correctIndex: 1,
    explanation:
      'Kutub yang tidak senama (Utara dan Selatan) saling tarik-menarik karena garis gaya magnet yang keluar dari Utara masuk ke Selatan.',
  },
  {
    id: 3,
    topic: 'magnet',
    question: 'Jika Kutub Utara (U) bertemu Kutub Utara (U), mengapa kedua magnet langsung terpental?',
    options: [
      'Karena kutub senama saling tolak-menolak',
      'Karena meja laboratorium terlalu licin',
      'Karena magnet berwarna merah lebih berat',
      'Karena tidak ada serbuk besi di sekitarnya',
    ],
    correctIndex: 0,
    explanation:
      'Kutub yang senama (U bertemu U, atau S bertemu S) memiliki garis gaya magnet yang saling mendorong sehingga keduanya tolak-menolak.',
  },
  {
    id: 4,
    topic: 'magnet',
    question: 'Daerah di sekitar magnet yang masih dipengaruhi oleh gaya tarik atau gaya tolak magnet disebut...',
    options: [
      'Arus listrik',
      'Medan magnet',
      'Bayangan magnet',
      'Kutub utama',
    ],
    correctIndex: 1,
    explanation:
      'Medan magnet adalah wilayah di sekitar magnet tempat gaya magnet masih bekerja, yang dapat kita lihat polanya menggunakan serbuk besi.',
  },
  {
    id: 5,
    topic: 'magnet',
    question: 'Bagaimana arah garis gaya magnet di luar batang magnet?',
    options: [
      'Keluar dari Kutub Selatan menuju Kutub Utara',
      'Lurus ke atas menjauhi meja',
      'Keluar dari Kutub Utara melengkung masuk ke Kutub Selatan',
      'Berputar di bagian tengah magnet saja',
    ],
    correctIndex: 2,
    explanation:
      'Garis gaya magnet selalu keluar dari Kutub Utara (U) lalu melengkung di udara dan masuk kembali ke Kutub Selatan (S).',
  },
  {
    id: 6,
    topic: 'magnet',
    question: 'Bagian magnet batang yang memiliki gaya tarik paling kuat terletak di...',
    options: [
      'Bagian tengah batang magnet',
      'Kedua ujung atau kutub-kutub magnet',
      'Seluruh sisi sama lemahnya',
      'Hanya di Kutub Utara saja',
    ],
    correctIndex: 1,
    explanation:
      'Gaya tarik magnet paling kuat berada di kedua kutubnya (ujung Utara dan ujung Selatan), terlihat dari serbuk besi yang paling banyak menumpuk di ujung magnet.',
  },
  {
    id: 7,
    topic: 'magnet',
    question: 'Manakah kelompok benda berikut yang semuanya termasuk benda MAGNETIS (bisa ditarik magnet)?',
    options: [
      'Pensil kayu, penghapus karet, dan kelereng kaca',
      'Paku besi, klip kertas, dan baut baja',
      'Paku besi, penghapus karet, dan kertas HVS',
      'Kelereng kaca, sendok plastik, dan penggaris kayu',
    ],
    correctIndex: 1,
    explanation:
      'Paku besi, klip kertas (kawat baja), dan baut baja mengandung besi atau baja sehingga mudah ditarik kuat oleh magnet.',
  },
  {
    id: 8,
    topic: 'magnet',
    question: 'Mengapa kelereng kaca tidak dapat ditarik magnet walaupun permukaannya mengkilap?',
    options: [
      'Karena bentuk kelereng bulat',
      'Karena kelereng terlalu berat untuk magnet batang',
      'Karena kaca adalah benda non-magnetis yang tidak mengandung besi atau baja',
      'Karena kelereng harus dibasahi air terlebih dahulu',
    ],
    correctIndex: 2,
    explanation:
      'Daya tarik magnet bergantung pada bahan penyusunnya, bukan kilapnya. Kaca, kayu, karet, dan plastik adalah benda non-magnetis.',
  },
  {
    id: 9,
    topic: 'magnet',
    question: 'Saat magnet didekatkan ke kompas, jarum kompas ikut berputar. Mengapa hal itu terjadi?',
    options: [
      'Karena jarum kompas tertiup angin',
      'Karena di dalam kompas terdapat magnet kecil yang mengikuti arah medan magnet',
      'Karena kompas dialiri listrik dari baterai',
      'Karena kaca kompas terbuat dari baja',
    ],
    correctIndex: 1,
    explanation:
      'Jarum kompas sebenarnya adalah magnet ringan yang bebas berputar, sehingga langsung bereaksi mengikuti arah medan magnet di dekatnya.',
  },
  {
    id: 10,
    topic: 'magnet',
    question: 'Jika serbuk besi ditaburkan di dekat magnet batang, apa yang terjadi pada serbuk besi tersebut?',
    options: [
      'Serbuk besi melayang hilang ke udara',
      'Serbuk besi tetap acak dan tidak bergerak',
      'Serbuk besi melengkung tersusun mengikuti pola garis medan magnet',
      'Serbuk besi berubah warna menjadi merah',
    ],
    correctIndex: 2,
    explanation:
      'Setiap butir serbuk besi tertarik oleh gaya magnet dan sejajar mengikuti lengkungan garis medan magnet di sekitar kutub Utara dan Selatan.',
  },

  // ===================== TOPIK B: LISTRIK (10 SOAL) =====================
  {
    id: 11,
    topic: 'circuit',
    question: 'Pada rangkaian listrik sederhana, komponen yang berfungsi sebagai sumber energi listrik adalah...',
    options: [
      'Sakelar',
      'Bohlam lampu',
      'Baterai',
      'Papan proyek',
    ],
    correctIndex: 2,
    explanation:
      'Baterai menyimpan energi kimia yang diubah menjadi energi listrik untuk mendorong aliran elektron melalui kabel.',
  },
  {
    id: 12,
    topic: 'circuit',
    question: 'Apa fungsi utama sakelar dalam sebuah rangkaian listrik?',
    options: [
      'Menghasilkan cahaya terang seperti bohlam',
      'Menyambung dan memutus aliran arus listrik',
      'Menambah tegangan baterai menjadi dua kali lipat',
      'Menarik benda logam di sekitar rangkaian',
    ],
    correctIndex: 1,
    explanation:
      'Sakelar bekerja seperti jembatan: saat ditutup (ON) arus listrik mengalir, dan saat dibuka (OFF) aliran listrik terputus sehingga lampu padam.',
  },
  {
    id: 13,
    topic: 'circuit',
    question: 'Agar bohlam dapat menyala, rangkaian listrik harus berada dalam keadaan...',
    options: [
      'Rangkaian terbuka (sakelar OFF)',
      'Rangkaian tertutup (sakelar ON dan semua kabel tersambung)',
      'Tanpa baterai asalkan ada kabel',
      'Salah satu kabel dilepas dari baterai',
    ],
    correctIndex: 1,
    explanation:
      'Listrik hanya dapat mengalir jika membentuk lintasan tertutup penuh dari baterai, melewati kabel, sakelar, dan bohlam, lalu kembali ke baterai.',
  },
  {
    id: 14,
    topic: 'circuit',
    question: 'Ciri utama dari rangkaian listrik SERI adalah...',
    options: [
      'Lampu disusun berurutan dalam satu jalur kabel tanpa cabang',
      'Setiap lampu memiliki jalur kabel bercabang sendiri',
      'Tidak memerlukan sakelar untuk menyala',
      'Selalu memakai kabel yang sangat panjang',
    ],
    correctIndex: 0,
    explanation:
      'Pada rangkaian seri, semua komponen dipasang berderet dalam satu jalur tunggal sehingga arus listrik melewati lampu satu per satu.',
  },
  {
    id: 15,
    topic: 'circuit',
    question: 'Pada rangkaian SERI dengan 2 bohlam menyala, apa yang terjadi jika Bohlam 1 dilepas?',
    options: [
      'Bohlam 2 menyala semakin terang',
      'Bohlam 2 tetap menyala seperti biasa',
      'Bohlam 2 ikut padam seketika',
      'Baterai berubah menjadi magnet',
    ],
    correctIndex: 2,
    explanation:
      'Karena rangkaian seri hanya memiliki satu jalur kabel, melepas satu bohlam langsung memutus seluruh jalur sehingga aliran elektron berhenti dan Bohlam 2 ikut padam.',
  },
  {
    id: 16,
    topic: 'circuit',
    question: 'Ciri utama dari rangkaian listrik PARALEL adalah...',
    options: [
      'Semua bohlam berada dalam satu garis lurus tanpa percabangan',
      'Kabel bercabang sehingga setiap bohlam memiliki jalur listrik sendiri',
      'Lampu hanya bisa menyala bergantian',
      'Sakelar tidak dapat mematikan lampu',
    ],
    correctIndex: 1,
    explanation:
      'Rangkaian paralel memiliki jalur kabel bercabang ke masing-masing bohlam, sehingga setiap cabang terhubung langsung ke sumber listrik.',
  },
  {
    id: 17,
    topic: 'circuit',
    question: 'Pada rangkaian PARALEL dengan 2 bohlam menyala, apa yang terjadi jika Bohlam 1 dilepas?',
    options: [
      'Bohlam 2 ikut padam bersama Bohlam 1',
      'Bohlam 2 tetap menyala terang',
      'Sakelar otomatis terbuka sendiri',
      'Aliran elektron di cabang Bohlam 2 ikut berhenti',
    ],
    correctIndex: 1,
    explanation:
      'Walau Bohlam 1 dilepas, cabang kabel menuju Bohlam 2 masih tersambung penuh ke baterai sehingga elektron tetap mengalir dan Bohlam 2 tetap menyala.',
  },
  {
    id: 18,
    topic: 'circuit',
    question: 'Mengapa dua bohlam pada rangkaian PARALEL menyala lebih terang dibanding rangkaian SERI dengan baterai yang sama?',
    options: [
      'Karena pada rangkaian paralel setiap cabang mendapat tenaga penuh dari baterai',
      'Karena kaca bohlam paralel lebih tipis',
      'Karena rangkaian paralel tidak membutuhkan kabel',
      'Karena sakelar paralel lebih besar',
    ],
    correctIndex: 0,
    explanation:
      'Di rangkaian seri, tegangan baterai dibagi ke dua bohlam sehingga nyalanya lebih redup. Di rangkaian paralel, setiap cabang menerima tegangan penuh dari baterai.',
  },
  {
    id: 19,
    topic: 'circuit',
    question: 'Di dalam rumah kita, lampu ruang tamu, kamar tidur, dan dapur umumnya dipasang secara...',
    options: [
      'Seri, agar jika satu lampu dimatikan semua ruangan ikut gelap',
      'Paralel, agar jika satu lampu padam atau dimatikan, lampu ruangan lain tetap menyala',
      'Terbuka, agar tidak ada listrik yang mengalir',
      'Acak tanpa menggunakan sakelar',
    ],
    correctIndex: 1,
    explanation:
      'Instalasi listrik rumah menggunakan rangkaian paralel supaya setiap ruangan bisa dinyalakan atau dimatikan sendiri-sendiri tanpa mengganggu lampu lainnya.',
  },
  {
    id: 20,
    topic: 'circuit',
    question: 'Kawat logam di dalam kabel berfungsi sebagai konduktor listrik. Apa tugas kabel dalam rangkaian?',
    options: [
      'Menghambat aliran listrik agar lampu tidak menyala',
      'Menjadi jalan mengalirnya partikel elektron dari baterai menuju bohlam',
      'Mengubah cahaya lampu menjadi energi magnet',
      'Menyimpan cadangan listrik seperti baterai',
    ],
    correctIndex: 1,
    explanation:
      'Kawat tembaga di dalam kabel adalah penghantar listrik (konduktor) yang menjadi jalur bagi partikel elektron mengalir ke seluruh rangkaian.',
  },
];

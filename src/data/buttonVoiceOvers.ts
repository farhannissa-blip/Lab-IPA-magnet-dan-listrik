export type ButtonVoiceKey =
  | 'A_tarik_us'
  | 'A_tolak_uu'
  | 'A_tolak_ss'
  | 'A_balik_magnet'
  | 'A_serbuk_besi'
  | 'A_garis_medan'
  | 'A_kompas'
  | 'A_mode_uji_benda'
  | 'A_uji_paku'
  | 'A_uji_klip'
  | 'A_uji_baut'
  | 'A_uji_pensil'
  | 'A_uji_penghapus'
  | 'A_uji_kelereng'
  | 'B_seri'
  | 'B_paralel'
  | 'B_lepas_seri'
  | 'B_lepas_paralel'
  | 'B_sakelar_on'
  | 'B_sakelar_off'
  | 'B_bohlam_pasang'
  | 'B_rakit_ulang'
  | 'B_pasang_baterai'
  | 'B_pasang_kabel'
  | 'B_elektron';

/**
 * Exact paths to uploaded voice-over WAV files for interactive panel controls.
 * Note: B_pasang_sakelar_7c4bbba5.wav contains the recorded "Kabel terpasang!" audio,
 * so it is mapped to B_pasang_kabel for accurate narration playback.
 */
export const BUTTON_VOICE_OVER_URLS: Record<ButtonVoiceKey, string> = {
  // Topik A — Kutub & Medan
  A_tarik_us: '/assets/aistudio/topik_A__00_08_-00_18__916c651c.wav',
  A_tolak_uu: '/assets/aistudio/topik_A__00_18-00_28__5c088871.wav',
  A_tolak_ss: '/assets/aistudio/A_Tolak_S-S_9e04dbf2.wav',
  A_balik_magnet: '/assets/aistudio/A_balik_magnet_ca548c79.wav',
  A_serbuk_besi: '/assets/aistudio/A_serbuk_besi_aa4a1713.wav',
  A_garis_medan: '/assets/aistudio/A_garis_medan_7470777c.wav',
  A_kompas: '/assets/aistudio/A_kompas_28b2b93b.wav',

  // Topik A — Uji Benda Magnetis & Non-Magnetis
  A_mode_uji_benda: '/assets/aistudio/A_mode_uji_benda_5301d82b.wav',
  A_uji_paku: '/assets/aistudio/A_uji_paku_03dd1b3d.wav',
  A_uji_klip: '/assets/aistudio/A_uji_klip_9932b792.wav',
  A_uji_baut: '/assets/aistudio/A_uji_baut_c80ead63.wav',
  A_uji_pensil: '/assets/aistudio/A_uji_pensil_90df005f.wav',
  A_uji_penghapus: '/assets/aistudio/A_uji_penghapus_36e243ea.wav',
  A_uji_kelereng: '/assets/aistudio/A_uji_kelereng_ab6cbda1.wav',

  // Topik B — Rangkaian Listrik Seri & Paralel
  B_seri: '/assets/aistudio/topik_B__00_00-00_10__90750f83.wav',
  B_paralel: '/assets/aistudio/topik_b__00_20-00_30__51630068.wav',
  B_lepas_seri: '/assets/aistudio/topik_B__00_10-00_20__bc129106.wav',
  B_lepas_paralel: '/assets/aistudio/topik_b__00_30-00_40__d291069b.wav',
  B_sakelar_on: '/assets/aistudio/B_sakelar_on_fdf846bb.wav',
  B_sakelar_off: '/assets/aistudio/B_sakelar_off_2a6824d8.wav',
  B_bohlam_pasang: '/assets/aistudio/B_bohlam_pasang_b0ef4774.wav',
  B_rakit_ulang: '/assets/aistudio/B_rakit_ulang_55c98ab0.wav',
  B_pasang_baterai: '/assets/aistudio/B_pasang_baterai_683f42ed.wav',
  B_pasang_kabel: '/assets/aistudio/B_pasang_sakelar_7c4bbba5.wav',
  B_elektron: '/assets/aistudio/B_elektron_1dd111f4.wav',
};

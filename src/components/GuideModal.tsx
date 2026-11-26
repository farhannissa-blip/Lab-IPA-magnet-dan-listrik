import { Magnet, X, Zap } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="guide-modal-title" className="text-lg font-bold text-slate-900">
            Ringkasan Materi IPAS Kelas 5 SD
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-sm text-slate-700 leading-relaxed">
          {/* Topic A Summary */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
              <Magnet className="w-4 h-4 text-red-600" aria-hidden="true" />
              <h3>01. Topik A: Sifat & Medan Magnet</h3>
            </div>
            <ul className="space-y-1.5 pl-5 list-disc">
              <li>
                <strong>Dua Kutub Magnet:</strong> Setiap magnet memiliki Kutub Utara (<strong>U</strong>, merah) dan Kutub Selatan (<strong>S</strong>, biru).
              </li>
              <li>
                <strong>Kutub Senama Tolak-Menolak:</strong> Jika kutub <strong>U ↔ U</strong> atau <strong>S ↔ S</strong> didekatkan, kedua magnet akan saling mendorong hingga terpental.
              </li>
              <li>
                <strong>Kutub Tidak Senama Tarik-Menarik:</strong> Jika kutub <strong>U ↔ S</strong> didekatkan, kedua magnet saling menarik dan menempel kuat.
              </li>
              <li>
                <strong>Medan Magnet & Serbuk Besi:</strong> Daerah di sekitar magnet yang masih dipengaruhi gaya magnet disebut medan magnet. Serbuk besi 3D akan melengkung mengikuti arah garis gaya magnet dari Kutub Utara menuju Kutub Selatan.
              </li>
              <li>
                <strong>Benda Magnetis vs Non-Magnetis:</strong> Benda berbahan <strong>besi dan baja</strong> (seperti paku besi, klip kertas, dan baut baja) bersifat <em>magnetis</em> dan menempel pada magnet. Benda berbahan <strong>kayu, karet, kaca, atau plastik</strong> (seperti pensil kayu, penghapus, dan kelereng kaca) bersifat <em>non-magnetis</em> dan tidak dapat ditarik magnet.
              </li>
            </ul>
          </section>

          <hr className="border-slate-200" />

          {/* Topic B Summary */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
              <Zap className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <h3>02. Topik B: Rangkaian Listrik Seri & Paralel</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-slate-900">Rangkaian Seri</h4>
                <p className="text-xs text-slate-600">
                  Komponen disusun berurutan dalam <strong>1 jalur kabel tunggal</strong>.
                </p>
                <ul className="text-xs space-y-1 pl-4 list-disc text-slate-700">
                  <li>Nyala lampu lebih <strong>redup</strong> karena tegangan baterai dibagi bersama.</li>
                  <li>Jika <strong>satu bohlam dilepas</strong>, jalur arus terputus sehingga <strong>bohlam lainnya ikut padam</strong>.</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-slate-900">Rangkaian Paralel</h4>
                <p className="text-xs text-slate-600">
                  Komponen disusun sejajar dengan <strong>jalur kabel bercabang</strong>.
                </p>
                <ul className="text-xs space-y-1 pl-4 list-disc text-slate-700">
                  <li>Nyala lampu <strong>lebih terang</strong> karena setiap cabang mendapat tegangan penuh.</li>
                  <li>Jika <strong>satu bohlam dilepas</strong>, bohlam di cabang lain <strong>tetap menyala terang</strong>.</li>
                </ul>
              </div>
            </div>
          </section>

          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
            <strong>Cara Berinteraksi di 3D:</strong> Putar sudut pandang dengan menyeret area kosong, perbesar dengan scroll mouse. Di Topik A, seret langsung magnet batang di atas meja. Di Topik B, klik langsung sakelar pisau atau bohlam 3D di atas papan proyek!
          </div>
        </div>
      </div>
    </div>
  );
}

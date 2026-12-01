import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { jenisLapanganService } from "../../services/api";

const Footer = () => {
  const [cabangList, setCabangList] = useState([]);

  useEffect(() => {
    const fetchJenis = async () => {
      try {
        const res = await jenisLapanganService.getAll();
        if (res.data?.success && Array.isArray(res.data.data)) {
          setCabangList(res.data.data);
        }
      } catch (e) {
        // fallback handled below
      }
    };
    fetchJenis();
  }, []);

  return (
    <footer className="bg-[#111110] text-stone-400 pt-16 pb-10 border-t border-white/10">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="space-y-4">
            <Link
              to="/"
              className="font-serif text-xl tracking-[0.22em] uppercase text-white inline-block"
            >
              Bemberno
            </Link>
            <p className="text-xs text-stone-400 leading-relaxed">
              Platform reservasi arena olahraga terpadu dengan penjadwalan
              real-time dan transparansi tarif per jam.
            </p>
          </div>

          {/* Navigasi */}
          <div className="space-y-3">
            <h4 className="text-[11px] uppercase tracking-[0.2em] text-white">
              Navigasi
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  to="/lapangan"
                  className="hover:text-white transition-colors"
                >
                  Katalog Lapangan
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-white transition-colors"
                >
                  Masuk Akun
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-white transition-colors"
                >
                  Daftar Penyewa
                </Link>
              </li>
            </ul>
          </div>

          {/* Cabang Olahraga (Tersambung Database) */}
          <div className="space-y-3">
            <h4 className="text-[11px] uppercase tracking-[0.2em] text-white">
              Cabang Olahraga
            </h4>
            {cabangList.length > 0 ? (
              <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                {cabangList.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/lapangan?jenis_id=${item.id}`}
                      className="hover:text-white transition-colors"
                    >
                      {item.nama}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-500">Memuat cabang olahraga...</p>
            )}
          </div>

          {/* Kontak */}
          <div className="space-y-3 text-xs">
            <h4 className="text-[11px] uppercase tracking-[0.2em] text-white">
              Kontak &amp; Lokasi
            </h4>
            <p>Malang, Jawa Timur</p>
            <p>+62 851 3710 0758</p>
            <p>custumerservice@bemberno.id</p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-500 tracking-wide">
          <p>© 2026 Bemberno. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

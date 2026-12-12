import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, resolveApiAssetUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  // Loan creation state
  const [tanggalPinjam, setTanggalPinjam] = useState(getTodayDate);
  const [tanggalKembali, setTanggalKembali] = useState("");
  const [borrowing, setBorrowing] = useState(false);
  const [loanError, setLoanError] = useState("");
  const [loanSuccess, setLoanSuccess] = useState("");

  useEffect(() => {
    async function loadBook() {
      try {
        const data = await apiRequest(`/books/${id}`);
        setBook(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [id]);

  async function handleDelete() {
    const confirmed = window.confirm(
      "Hapus buku ini beserta file sampulnya? Tindakan ini tidak dapat dibatalkan.",
    );
    if (!confirmed) return;

    setError("");
    setDeleting(true);

    try {
      await apiRequest(`/books/${id}`, { method: "DELETE" });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleBorrow(event) {
    event.preventDefault();
    setLoanError("");
    setLoanSuccess("");
    setBorrowing(true);

    try {
      const payload = {
        book_id: Number(id),
        tanggal_pinjam: tanggalPinjam,
        status: "Dipinjam",
      };
      if (tanggalKembali) {
        payload.tanggal_kembali = tanggalKembali;
      }

      await apiRequest("/loans", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setLoanSuccess("Buku berhasil dipinjam! Lihat di daftar peminjaman Anda.");
      setTanggalKembali("");
    } catch (err) {
      setLoanError(err.message);
    } finally {
      setBorrowing(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Memuat detail buku...
        </p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-center">
        <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400">
          {error || "Buku tidak ditemukan"}
        </div>
        <Link
          to="/"
          className="inline-flex items-center text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          ← Kembali ke katalog buku
        </Link>
      </div>
    );
  }

  const coverSrc = resolveApiAssetUrl(book.cover_url);

  return (
    <section className="pt-6 pb-12 lg:py-10 bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800">
      <div className="px-4 sm:px-8 mx-auto max-w-4xl">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
          >
            ← Kembali ke Katalog Buku
          </Link>
        </div>

        {error && (
          <div className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200">
            <span className="font-medium">Error:</span> {error}
          </div>
        )}

        <div className="grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <div className="bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden aspect-[3/4] flex items-center justify-center">
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt={book.judul}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-gray-400 dark:text-gray-500 p-6">
                  <svg
                    className="w-16 h-16 mx-auto mb-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                  <p className="text-sm">Sampul belum tersedia</p>
                </div>
              )}
            </div>
            {coverSrc && (
              <a
                href={coverSrc}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
              >
                Buka sampul di tab baru ↗
              </a>
            )}
          </div>

          <div className="md:col-span-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="bg-primary-100 text-primary-800 text-xs font-medium px-2.5 py-0.5 rounded-sm dark:bg-primary-900/60 dark:text-primary-300">
                  Tahun {book.tahun_terbit}
                </span>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-sm ${
                    book.stok > 0
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                      : "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300"
                  }`}
                >
                  Stok Tersedia: {book.stok}
                </span>
              </div>

              <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white leading-tight">
                {book.judul}
              </h1>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm">
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Penulis</dt>
                <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
                  {book.penulis}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Penerbit</dt>
                <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
                  {book.penerbit}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">
                  Tahun Terbit
                </dt>
                <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
                  {book.tahun_terbit}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Stok</dt>
                <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
                  {book.stok} eksemplar
                </dd>
              </div>
            </dl>

            {token && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/books/${id}/edit`}
                  className="inline-flex items-center text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
                >
                  Edit Buku
                </Link>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {deleting ? "Menghapus..." : "Hapus Buku"}
                </button>
              </div>
            )}

            <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                Pinjam Buku Ini
              </h2>

              {token ? (
                <form onSubmit={handleBorrow} className="space-y-4">
                  {loanError && (
                    <div className="p-3 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200">
                      <span className="font-medium">Error:</span> {loanError}
                    </div>
                  )}
                  {loanSuccess && (
                    <div className="p-3 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-gray-900 dark:text-emerald-400 border border-emerald-200 flex items-center justify-between gap-2">
                      <span>{loanSuccess}</span>
                      <Link
                        to="/loans"
                        className="font-semibold underline whitespace-nowrap"
                      >
                        Buka Peminjaman →
                      </Link>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="tanggal_pinjam"
                        className="block mb-1 text-xs font-medium text-gray-700 dark:text-gray-300"
                      >
                        Tanggal Pinjam
                      </label>
                      <input
                        id="tanggal_pinjam"
                        type="date"
                        value={tanggalPinjam}
                        onChange={(e) => setTanggalPinjam(e.target.value)}
                        className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="tanggal_kembali"
                        className="block mb-1 text-xs font-medium text-gray-700 dark:text-gray-300"
                      >
                        Rencana Kembali (Opsional)
                      </label>
                      <input
                        id="tanggal_kembali"
                        type="date"
                        value={tanggalKembali}
                        onChange={(e) => setTanggalKembali(e.target.value)}
                        className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={borrowing}
                    className="w-full sm:w-auto text-white bg-primary-700 hover:bg-primary-800 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {borrowing ? "Memproses..." : "Ajukan Peminjaman"}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Ingin meminjam buku ini?{" "}
                  <Link
                    to="/login"
                    state={{ from: `/books/${id}` }}
                    className="font-medium text-primary-600 hover:underline dark:text-primary-400"
                  >
                    Login terlebih dahulu
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


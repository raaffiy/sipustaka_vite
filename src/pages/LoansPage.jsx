import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, resolveApiAssetUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LoansPage() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [books, setBooks] = useState([]);
  const [activeTab, setActiveTab] = useState("mine");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  // Borrow form state
  const [bookId, setBookId] = useState("");
  const [tanggalPinjam, setTanggalPinjam] = useState(getTodayDate);
  const [tanggalKembali, setTanggalKembali] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function refreshData() {
    try {
      const [loansData, booksData] = await Promise.all([
        apiRequest("/loans"),
        apiRequest("/books"),
      ]);
      const loanList = Array.isArray(loansData) ? loansData : [];
      const bookList = Array.isArray(booksData) ? booksData : [];
      setLoans(loanList);
      setBooks(bookList);
      setBookId((prev) => prev || (bookList[0] ? String(bookList[0].id) : ""));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/loans"), apiRequest("/books")])
      .then(([loansData, booksData]) => {
        if (!active) return;
        const loanList = Array.isArray(loansData) ? loansData : [];
        const bookList = Array.isArray(booksData) ? booksData : [];
        setLoans(loanList);
        setBooks(bookList);
        setBookId((prev) => prev || (bookList[0] ? String(bookList[0].id) : ""));
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleBorrow(event) {
    event.preventDefault();
    setError("");
    setActionSuccess("");
    setSubmitting(true);

    try {
      const payload = {
        book_id: Number(bookId),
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

      setActionSuccess("Peminjaman buku berhasil dicatat.");
      setTanggalKembali("");
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReturnLoan(loan) {
    setError("");
    setActionSuccess("");

    try {
      await apiRequest(`/loans/${loan.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "Dikembalikan",
          tanggal_kembali: loan.tanggal_kembali || getTodayDate(),
        }),
      });
      setActionSuccess(`Peminjaman #${loan.id} ditandai telah dikembalikan.`);
      await refreshData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteLoan(loanId) {
    const confirmed = window.confirm("Hapus catatan peminjaman ini?");
    if (!confirmed) return;

    setError("");
    setActionSuccess("");

    try {
      await apiRequest(`/loans/${loanId}`, { method: "DELETE" });
      setActionSuccess(`Catatan peminjaman #${loanId} berhasil dihapus.`);
      await refreshData();
    } catch (err) {
      setError(err.message);
    }
  }

  const myLoans = loans.filter(
    (loan) => user && Number(loan.user_id) === Number(user.id),
  );
  const displayedLoans = activeTab === "mine" ? myLoans : loans;

  return (
    <div className="space-y-8">
      <section className="p-6 sm:p-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Manajemen Peminjaman Buku
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pinjam buku dari katalog, pantau status pengembalian, atau kelola
            riwayat peminjaman Anda.
          </p>
        </div>

        {error && (
          <div
            className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
            role="alert"
          >
            <span className="font-medium">Error:</span> {error}
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 mb-6 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-gray-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
            {actionSuccess}
          </div>
        )}

        <form
          onSubmit={handleBorrow}
          className="p-5 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 mb-8"
        >
          <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4">
            Pinjam Buku Baru
          </h2>

          {books.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Belum ada buku tersedia untuk dipinjam.{" "}
              <Link
                to="/books/new"
                className="text-primary-600 dark:text-primary-400 underline"
              >
                Tambah buku terlebih dahulu
              </Link>
              .
            </p>
          ) : (
            <div className="grid sm:grid-cols-4 gap-4 items-end">
              <div className="sm:col-span-2">
                <label
                  htmlFor="loan-book"
                  className="block mb-1.5 text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Pilih Buku
                </label>
                <select
                  id="loan-book"
                  value={bookId}
                  onChange={(e) => setBookId(e.target.value)}
                  className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                >
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.judul} — {book.penulis} (Stok: {book.stok})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="loan-date"
                  className="block mb-1.5 text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Tanggal Pinjam
                </label>
                <input
                  id="loan-date"
                  type="date"
                  value={tanggalPinjam}
                  onChange={(e) => setTanggalPinjam(e.target.value)}
                  className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="return-date"
                  className="block mb-1.5 text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Tanggal Kembali (Opsional)
                </label>
                <input
                  id="return-date"
                  type="date"
                  value={tanggalKembali}
                  onChange={(e) => setTanggalKembali(e.target.value)}
                  className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>

              <div className="sm:col-span-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="text-white bg-primary-700 hover:bg-primary-800 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Pinjam Buku"}
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-700 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("mine")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "mine"
                ? "border-primary-600 text-primary-600 dark:text-primary-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Peminjaman Saya ({myLoans.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === "all"
                ? "border-primary-600 text-primary-600 dark:text-primary-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Semua Peminjaman ({loans.length})
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Memuat data peminjaman...
            </p>
          </div>
        ) : displayedLoans.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400 font-medium">
              {activeTab === "mine"
                ? "Anda belum memiliki catatan peminjaman."
                : "Belum ada catatan peminjaman di sistem."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedLoans.map((loan) => {
              const isOwner = Boolean(
                user && Number(loan.user_id) === Number(user.id),
              );
              const coverSrc = resolveApiAssetUrl(loan.book?.cover_url);
              const isReturned = loan.status === "Dikembalikan";

              return (
                <div
                  key={loan.id}
                  className="p-4 sm:p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-20 rounded-lg bg-gray-100 dark:bg-gray-700 overflow-hidden flex-shrink-0 border border-gray-200 dark:border-gray-600">
                      {coverSrc ? (
                        <img
                          src={coverSrc}
                          alt={loan.book?.judul || "Sampul"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                          Buku
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-sm ${
                            isReturned
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                          }`}
                        >
                          {loan.status}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          ID #{loan.id} · Peminjam:{" "}
                          {loan.user?.name || `Pengguna #${loan.user_id}`}
                        </span>
                      </div>

                      <Link
                        to={`/books/${loan.book_id}`}
                        className="text-base font-bold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        {loan.book?.judul || `Buku #${loan.book_id}`}
                      </Link>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Pinjam: {formatDate(loan.tanggal_pinjam)} · Kembali:{" "}
                        {formatDate(loan.tanggal_kembali)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/loans/${loan.id}`}
                      className="text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 font-medium rounded-lg text-xs px-3 py-2 transition-colors"
                    >
                      Detail
                    </Link>

                    {isOwner && !isReturned && (
                      <button
                        type="button"
                        onClick={() => handleReturnLoan(loan)}
                        className="text-white bg-emerald-600 hover:bg-emerald-700 font-medium rounded-lg text-xs px-3 py-2 transition-colors cursor-pointer"
                      >
                        Tandai Dikembalikan
                      </button>
                    )}

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLoan(loan.id)}
                        className="text-white bg-red-600 hover:bg-red-700 font-medium rounded-lg text-xs px-3 py-2 transition-colors cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

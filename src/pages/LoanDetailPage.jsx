import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(dateString) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function LoanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadLoan() {
      try {
        const data = await apiRequest(`/loans/${id}`);
        setLoan(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadLoan();
  }, [id]);

  async function handleMarkReturned() {
    setError("");
    setSuccess("");
    setProcessing(true);

    try {
      const updated = await apiRequest(`/loans/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "Dikembalikan",
          tanggal_kembali: loan?.tanggal_kembali || getTodayDate(),
        }),
      });
      setLoan(updated);
      setSuccess("Status peminjaman berhasil diubah menjadi Dikembalikan.");
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm("Hapus catatan peminjaman ini?");
    if (!confirmed) return;

    setError("");
    setProcessing(true);

    try {
      await apiRequest(`/loans/${id}`, { method: "DELETE" });
      navigate("/loans");
    } catch (err) {
      setError(err.message);
      setProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Memuat detail peminjaman...
        </p>
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
        <div className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400">
          {error || "Data peminjaman tidak ditemukan"}
        </div>
        <Link
          to="/loans"
          className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          ← Kembali ke Daftar Peminjaman
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(user && Number(loan.user_id) === Number(user.id));
  const isReturned = loan.status === "Dikembalikan";

  return (
    <section className="max-w-2xl mx-auto my-6 p-6 sm:p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs">
      <div className="mb-6">
        <Link
          to="/loans"
          className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          ← Kembali ke Daftar Peminjaman
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
          Detail Peminjaman #{loan.id}
        </h1>
      </div>

      {error && (
        <div
          className="p-4 mb-5 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200 dark:border-red-900"
          role="alert"
        >
          <span className="font-medium">Error:</span> {error}
        </div>
      )}

      {success && (
        <div className="p-4 mb-5 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-gray-900 dark:text-emerald-400 border border-emerald-200">
          {success}
        </div>
      )}

      {!isOwner && (
        <div className="p-4 mb-5 text-sm text-amber-800 rounded-lg bg-amber-50 dark:bg-gray-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          Peminjaman ini dimiliki oleh{" "}
          <strong>{loan.user?.name || `Pengguna #${loan.user_id}`}</strong>.
          Sesuai otorisasi backend Laravel, pengguna lain akan ditolak dengan
          status <strong>403 Forbidden</strong> jika mencoba mengubah atau
          menghapus data ini.
        </div>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-sm mb-6">
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Buku</dt>
          <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
            {loan.book?.judul || `Buku #${loan.book_id}`}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Peminjam</dt>
          <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
            {loan.user?.name || `Pengguna #${loan.user_id}`}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Tanggal Pinjam</dt>
          <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
            {formatDate(loan.tanggal_pinjam)}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Tanggal Kembali</dt>
          <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
            {formatDate(loan.tanggal_kembali)}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Status</dt>
          <dd className="font-semibold text-gray-900 dark:text-white mt-0.5">
            {loan.status}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-3">
        {isOwner ? (
          <>
            {!isReturned && (
              <button
                type="button"
                disabled={processing}
                onClick={handleMarkReturned}
                className="text-white bg-emerald-600 hover:bg-emerald-700 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {processing ? "Memproses..." : "Tandai Dikembalikan"}
              </button>
            )}
            <button
              type="button"
              disabled={processing}
              onClick={handleDelete}
              className="text-white bg-red-600 hover:bg-red-700 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {processing ? "Menghapus..." : "Hapus Peminjaman"}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={processing}
              onClick={handleMarkReturned}
              className="text-amber-900 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-200 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              Uji Ubah Status (Expect 403)
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={handleDelete}
              className="text-red-800 bg-red-100 hover:bg-red-200 dark:bg-red-900/40 dark:text-red-300 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              Uji Hapus (Expect 403)
            </button>
          </>
        )}
      </div>
    </section>
  );
}


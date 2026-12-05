import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FaArrowLeft, FaCheckCircle, FaHistory, FaReceipt, FaSearch, FaShieldAlt, FaTimesCircle } from 'react-icons/fa';
import api from '../api/api';

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time unavailable'
    : date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
};

const VerifyReceipt = () => {
  const { hash } = useParams();
  const navigate = useNavigate();
  const [verificationCode, setVerificationCode] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(Boolean(hash));

  useEffect(() => {
    if (!hash) {
      setLoading(false);
      setResult(null);
      return undefined;
    }

    let active = true;
    setLoading(true);
    api.get(`/receipts/verify/${hash}`)
      .then(({ data }) => {
        if (active) setResult(data);
      })
      .catch((error) => {
        if (active) {
          setResult({
            isValid: false,
            message: error.response?.data?.message || 'This receipt could not be verified.'
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hash]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const code = verificationCode.trim();
    if (code) navigate(`/verify/${encodeURIComponent(code)}`);
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(hash ? '/' : '/dashboard');
  };

  const receipt = result?.receipt;

  return (
    <main className="app-page-background min-h-screen p-3 sm:p-5 md:p-8">
      <div className="mx-auto w-full max-w-3xl">
        {!hash ? (
          <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6 md:p-8">
            <button type="button" onClick={handleBack} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
              <FaArrowLeft aria-hidden="true" /> Back
            </button>
            <div className="mb-5 flex items-start gap-3 sm:mb-6">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                <FaShieldAlt aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-white sm:text-xl">Verify a receipt</h1>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Enter the verification code, or scan the QR code printed on a receipt.
                </p>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <label htmlFor="verification-code" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Verification code
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="verification-code"
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value)}
                  maxLength={128}
                  required
                  autoComplete="off"
                  placeholder="Enter the code from the receipt"
                  className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <FaSearch aria-hidden="true" />
                  Verify
                </button>
              </div>
            </form>
          </section>
        ) : loading ? (
          <section className="rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-700 dark:bg-gray-800 sm:p-8" aria-live="polite">
            <button type="button" onClick={handleBack} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
              <FaArrowLeft aria-hidden="true" /> Back
            </button>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 dark:border-gray-600 dark:border-t-blue-400" />
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Checking receipt…</p>
          </section>
        ) : result?.isValid && receipt ? (
          <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm dark:border-emerald-900 dark:bg-gray-800">
            <div className="px-4 pt-4 sm:px-5">
              <button type="button" onClick={handleBack} className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
                <FaArrowLeft aria-hidden="true" /> Back
              </button>
            </div>
            <header className="flex flex-col gap-3 border-b border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-900/20 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex items-center gap-3">
                <FaCheckCircle className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <div>
                  <h1 className="text-lg font-bold text-emerald-900 dark:text-emerald-200 sm:text-xl">Receipt verified</h1>
                  <p className="text-sm text-emerald-800 dark:text-emerald-300">This receipt matches the issued record.</p>
                </div>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 dark:bg-gray-800 dark:text-gray-100">
                <FaHistory className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                {receipt.verificationCount} {receipt.verificationCount === 1 ? 'check' : 'checks'}
              </span>
            </header>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Receipt number</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{receipt.receiptNumber}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Tenant</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{receipt.tenantName}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Room · period</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{receipt.roomNumber} · {receipt.forMonth}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Amount paid</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">₹{Number(receipt.amountPaid || 0).toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Issued by account</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{receipt.ownerAccount}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-700/60">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Issued on</p>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">{formatDate(receipt.createdAt)}</p>
              </div>
            </div>

            <section className="border-t border-gray-200 p-4 dark:border-gray-700 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                  <FaHistory className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  Verification history
                </h2>
                <span className="text-xs text-gray-500 dark:text-gray-400">Latest {receipt.verificationHistory?.length || 0}</span>
              </div>
              <ol className="divide-y divide-gray-100 dark:divide-gray-700">
                {(receipt.verificationHistory || []).map((entry, index) => (
                  <li key={`${entry.verifiedAt}-${index}`} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <time className="text-sm font-medium text-gray-800 dark:text-gray-200" dateTime={entry.verifiedAt}>
                      {formatDate(entry.verifiedAt)}
                    </time>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Owner account: {entry.ownerAccount}</span>
                  </li>
                ))}
              </ol>
            </section>
          </section>
        ) : (
          <section className="rounded-2xl border border-rose-200 bg-white p-5 text-center dark:border-rose-900 dark:bg-gray-800 sm:p-8">
            <button type="button" onClick={handleBack} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400">
              <FaArrowLeft aria-hidden="true" /> Back
            </button>
            <FaTimesCircle className="mx-auto h-8 w-8 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">Receipt not verified</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{result?.message || 'This verification code is not valid.'}</p>
            <Link to="/verify" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">
              <FaReceipt aria-hidden="true" /> Enter another code
            </Link>
          </section>
        )}
      </div>
    </main>
  );
};

export default VerifyReceipt;
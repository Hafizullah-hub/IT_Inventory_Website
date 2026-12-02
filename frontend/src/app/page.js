// frontend/src/app/page.js
'use client';

import { Suspense, memo, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { AssetService } from '../services/api';
import PhotoGrid from './assets/PhotoGrid';

function VisualAnalyticsSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" role="status" aria-busy="true">
      {Array.from({ length: 3 }, (_, cardIndex) => (
        <div
          key={cardIndex}
          aria-hidden="true"
          className="min-h-96 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <div className="loading-shimmer h-4 w-2/5 rounded" />
          {Array.from({ length: 8 }, (_, rowIndex) => (
            <div key={rowIndex}>
              <div
                className={`loading-shimmer h-3 rounded ${
                  rowIndex % 2 ? 'w-2/3' : 'w-1/2'
                }`}
              />
              <div className="loading-shimmer mt-2 h-2 rounded opacity-70" />
            </div>
          ))}
        </div>
      ))}
      <span className="sr-only">Loading visual analytics...</span>
    </div>
  );
}

const VisualAnalytics = dynamic(() => import('./assets/VisualAnalytics'), {
  loading: () => <VisualAnalyticsSkeleton />,
});

const ROWS_PER_PAGE = [10, 20, 50];
const TABLE_ROW_HEIGHT = 112;

function InventoryRefreshWatcher({ onRefresh }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refreshToken = searchParams.get('refreshInventory');
  const hasStartedFetchRef = useRef(false);
  const handledRefreshTokenRef = useRef(null);

  useEffect(() => {
    if (!hasStartedFetchRef.current) {
      hasStartedFetchRef.current = true;
      if (refreshToken) {
        handledRefreshTokenRef.current = refreshToken;
        onRefresh();
        router.replace('/', { scroll: false });
      } else {
        onRefresh();
      }
      return;
    }

    if (!refreshToken || handledRefreshTokenRef.current === refreshToken) return;

    handledRefreshTokenRef.current = refreshToken;
    onRefresh();
    router.replace('/', { scroll: false });
  }, [onRefresh, refreshToken, router]);

  return null;
}

function calculateFallbackStats(items, totalCount) {
  const totalValue = items.reduce((sum, asset) => sum + (Number(asset.procurement?.amount) || 0), 0);
  const workstations = items.filter((asset) =>
    ['Laptop', 'Desktop'].includes(asset.core_details?.type)
  ).length;
  const assigned = items.filter(
    (asset) => asset.assignment?.user && asset.assignment.user !== 'Unassigned'
  ).length;

  const deptMap = {};
  const brandMap = {};
  const typeMap = {};

  items.forEach((asset) => {
    const amount = Number(asset.procurement?.amount) || 0;
    const department = asset.assignment?.dept || 'Unassigned';
    const brand = asset.core_details?.manufacturer || 'Other';
    const type = asset.core_details?.type || 'Other';

    deptMap[department] = {
      name: department,
      count: (deptMap[department]?.count || 0) + 1,
      value: (deptMap[department]?.value || 0) + amount,
    };
    brandMap[brand] = {
      name: brand,
      count: (brandMap[brand]?.count || 0) + 1,
      value: (brandMap[brand]?.value || 0) + amount,
    };
    typeMap[type] = {
      name: type,
      count: (typeMap[type]?.count || 0) + 1,
      value: (typeMap[type]?.value || 0) + amount,
    };
  });

  return {
    totalAssets: totalCount ?? items.length,
    totalValue,
    workstations,
    assigned,
    analytics: {
      byDept: Object.values(deptMap).sort((left, right) => right.value - left.value),
      byBrand: Object.values(brandMap).sort((left, right) => right.count - left.count),
      byType: Object.values(typeMap).sort((left, right) => right.count - left.count),
    },
  };
}

const AssetTableRow = memo(function AssetTableRow({ asset, isCopied, onCopy }) {
  const serial = asset.core_details?.serial;

  return (
    <tr className="h-28 transition-colors hover:bg-blue-50/50 dark:hover:bg-slate-700/40">
      <td className="py-3.5 px-4">
        <Link
          href={`/assets/${encodeURIComponent(asset.documentId)}`}
          aria-label={`View photos for ${asset.core_details?.asset_no || 'asset'}`}
        >
          <PhotoGrid
            photos={asset.photos || []}
            variant="list"
            legacyImageId={asset.imageId}
            documentId={asset.documentId}
            altPrefix={`${asset.core_details?.manufacturer || 'Asset'} ${asset.core_details?.model || ''}`}
          />
        </Link>
      </td>
      <td className="py-3.5 px-4 font-bold text-blue-700 dark:text-blue-400">
        <Link
          href={`/assets/${encodeURIComponent(asset.documentId)}`}
          className="block truncate hover:underline"
          title={asset.core_details?.asset_no || 'No asset number'}
        >
          {asset.core_details?.asset_no || 'No asset number'}
        </Link>
      </td>
      <td className="py-3.5 px-4">
        <div
          className="truncate font-bold text-slate-900 dark:text-white"
          title={`${asset.core_details?.manufacturer || ''} ${asset.core_details?.model || ''}`.trim()}
        >
          {asset.core_details?.manufacturer} {asset.core_details?.model}
        </div>
        <div
          className="truncate text-xs font-semibold text-slate-700 dark:text-slate-300"
          title={asset.core_details?.type || ''}
        >
          {asset.core_details?.type}
        </div>
      </td>
      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-900 dark:text-slate-200">
        {serial ? (
          <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <span className="truncate" title={serial}>{serial}</span>
            <button
              type="button"
              onClick={() => onCopy(asset.documentId, serial)}
              title={isCopied ? 'Copied!' : 'Copy Serial Number'}
              aria-label="Copy Serial Number"
              className={`shrink-0 rounded-md border p-1.5 transition-colors cursor-pointer ${
                isCopied
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600 dark:hover:bg-slate-600'
              }`}
            >
              {isCopied ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              )}
            </button>
          </div>
        ) : (
          '-'
        )}
      </td>
      <td className="py-3.5 px-4">
        <div
          className="truncate font-bold text-slate-900 dark:text-white"
          title={asset.assignment?.user || 'Unassigned'}
        >
          {asset.assignment?.user || 'Unassigned'}
        </div>
        <div
          className="truncate text-xs font-semibold text-slate-700 dark:text-slate-300"
          title={asset.assignment?.location || ''}
        >
          {asset.assignment?.location}
        </div>
      </td>
      <td className="py-3.5 px-4">
        <span
          className="inline-flex max-w-full truncate items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-900 dark:bg-slate-700 dark:text-slate-100"
          title={asset.assignment?.dept || 'N/A'}
        >
          {asset.assignment?.dept || 'N/A'}
        </span>
      </td>
      <td className="py-3.5 px-4 text-xs">
        <div
          className="truncate font-bold text-slate-900 dark:text-white"
          title={asset.software?.os?.name || 'No OS'}
        >
          {asset.software?.os?.name || 'No OS'}
        </div>
        <div
          className="truncate font-semibold text-slate-700 dark:text-slate-300"
          title={`${asset.hardware?.processor || '-'} / ${asset.hardware?.ram || '-'}`}
        >
          {asset.hardware?.processor || '-'} / {asset.hardware?.ram || '-'}
        </div>
      </td>
      <td className="whitespace-nowrap py-3.5 px-4 text-right space-x-3">
        <Link
          href={`/assets/${encodeURIComponent(asset.documentId)}`}
          className="text-blue-700 dark:text-blue-400 hover:underline text-xs font-bold"
          aria-label={`View asset ${asset.core_details?.asset_no || asset.documentId}`}
        >
          View
        </Link>
        <Link
          href={`/assets/${encodeURIComponent(asset.documentId)}/edit`}
          className="text-slate-800 dark:text-slate-200 hover:underline text-xs font-bold"
        >
          Edit
        </Link>
      </td>
    </tr>
  );
});

export default function DashboardPage() {
  const [allAssets, setAllAssets] = useState([]);
  const [aiAssets, setAiAssets] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Overall Stats (Always locked to full inventory)
  const [overallStats, setOverallStats] = useState({
    totalAssets: 0,
    totalValue: 0,
    workstations: 0,
    assigned: 0,
    analytics: { byDept: [], byBrand: [], byType: [] },
  });

  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [limit, setLimit] = useState(10);

  // Analytics, Help Guide & Export UI states
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [showAiHelp, setShowAiHelp] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  const keywordInputRef = useRef(null);
  const tableContainerRef = useRef(null);

  // Standard Filter States
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [type, setType] = useState('');

  // AI Search States
  const [aiPrompt, setAiPrompt] = useState('');
  const [activeAiQuery, setActiveAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [isAiFiltered, setIsAiFiltered] = useState(false);
  const [aiError, setAiError] = useState('');
  const [inventoryError, setInventoryError] = useState('');
  const [actionError, setActionError] = useState('');

  // Serial copy state
  const [copiedId, setCopiedId] = useState(null);

  const samplePrompts = [
    'Laptops over RM 4500',
    'Assets using CrowdStrike antivirus',
    'IT department assets with 32GB or 256GB RAM',
    'All Dell or HP assets',
  ];

  // Load saved preferences from Settings on mount
  useEffect(() => {
    try {
      const savedLimit = localStorage.getItem('it_inventory_table_limit');
      const parsedLimit = Number(savedLimit);
      if (ROWS_PER_PAGE.includes(parsedLimit)) setLimit(parsedLimit);

      const savedPrefs = localStorage.getItem('it_inventory_prefs');
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        if (typeof parsed.defaultShowAnalytics === 'boolean') {
          setShowAnalytics(parsed.defaultShowAnalytics);
        }
      }
    } catch (e) {}
  }, []);

  // Heuristic #7: Keyboard Accelerator ('/' focuses search, 'Escape' clears active input)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        e.preventDefault();
        keywordInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const hasActiveFilter = Boolean(isAiFiltered || search.trim() || dept || type);

  const filteredAssets = useMemo(() => {
    const source = isAiFiltered ? aiAssets : allAssets;
    if (isAiFiltered) return source;

    const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const normalizedDept = dept.trim().toLowerCase();
    const normalizedType = type.trim().toLowerCase();

    return source.filter((asset) => {
      const searchableValues = [
        asset.documentId,
        asset.core_details?.asset_no,
        asset.core_details?.serial,
        asset.core_details?.manufacturer,
        asset.core_details?.model,
        asset.core_details?.comp_name,
        asset.assignment?.user,
      ]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase());

      const matchesSearch = terms.every((term) =>
        searchableValues.some((value) => value.includes(term))
      );
      const matchesDept =
        !normalizedDept || asset.assignment?.dept?.toLowerCase() === normalizedDept;
      const matchesType =
        !normalizedType || asset.core_details?.type?.toLowerCase() === normalizedType;

      return matchesSearch && matchesDept && matchesType;
    });
  }, [allAssets, aiAssets, isAiFiltered, search, dept, type]);

  const pageCount = Math.max(1, Math.ceil(filteredAssets.length / limit));
  const page = Math.min(currentPage, pageCount);
  const pagination = { page, pages: pageCount, total: filteredAssets.length };
  const assets = useMemo(
    () => filteredAssets.slice((page - 1) * limit, page * limit),
    [filteredAssets, page, limit]
  );

  const fetchInventory = useCallback(async () => {
    setIsRefreshing(true);
    setInventoryError('');
    setCurrentPage(1);

    try {
      const response = await AssetService.getAssets({ page: 1, limit: 1000 });
      const items = response.data || [];
      setAllAssets(items);
      setOverallStats(
        response.stats || calculateFallbackStats(items, response.pagination?.total)
      );
    } catch (error) {
      setInventoryError(error.message);
    } finally {
      setInitialLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const handlePageChange = (nextPage) => {
    setCurrentPage(Math.max(1, Math.min(nextPage, pageCount)));
  };

  const handleLimitChange = (newLimit) => {
    const parsed = Number(newLimit);
    if (!ROWS_PER_PAGE.includes(parsed)) {
      setActionError('Choose 10, 20, or 50 rows per page.');
      return;
    }

    setActionError('');
    setCurrentPage(1);
    setLimit(parsed);
    try {
      localStorage.setItem('it_inventory_table_limit', String(parsed));
    } catch {
      setActionError('Could not save your rows-per-page preference in this browser.');
    }
    tableContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFilteredList = () => {
    setCurrentPage(1);
    setIsAiFiltered(false);
    setActiveAiQuery('');
  };

  const handleSearchChange = (value) => {
    resetFilteredList();
    setSearch(value);
  };

  const handleDeptChange = (value) => {
    resetFilteredList();
    setDept(value);
  };

  const handleTypeChange = (value) => {
    resetFilteredList();
    setType(value);
  };

  const handleAiSearch = async (e, customPrompt = null) => {
    if (e) e.preventDefault();
    const queryText = customPrompt !== null ? customPrompt : aiPrompt;
    if (!queryText.trim()) return;

    if (customPrompt !== null) setAiPrompt(customPrompt);

    setAiLoading(true);
    setAiError('');
    setInventoryError('');
    try {
      const res = await AssetService.aiSearch(queryText);
      const items = res.data || [];
      setAiAssets(items);
      setCurrentPage(1);
      setIsAiFiltered(true);
      setActiveAiQuery(queryText.trim());
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const clearAllFilters = () => {
    setAiPrompt('');
    setActiveAiQuery('');
    setIsAiFiltered(false);
    setAiError('');
    setSearch('');
    setDept('');
    setType('');
    setCurrentPage(1);
  };

  const getRowsToExport = () => (isAiFiltered ? aiAssets : filteredAssets);

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      setActionError('');
      const rowsToExport = await getRowsToExport();

      if (!rowsToExport.length) {
        alert('No assets to export.');
        return;
      }

      const { downloadAssetsExcel } = await import('../services/downloadAssetsExcel');
      await downloadAssetsExcel(
        rowsToExport,
        hasActiveFilter ? 'IT_Inventory_Filtered' : 'IT_Inventory_Full'
      );
    } catch (err) {
      setActionError('Failed to export Excel: ' + err.message);
    } finally {
      setExportingExcel(false);
    }
  };

  const handleCopySerial = useCallback(async (documentId, serial) => {
    if (!serial) return;
    try {
      setActionError('');
      await navigator.clipboard.writeText(serial);
      setCopiedId(documentId);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setActionError('Failed to copy serial number. Check clipboard permissions and try again.');
    }
  }, []);

  const formatCurrency = (val) =>
    `RM ${Number(val || 0).toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <InventoryRefreshWatcher onRefresh={fetchInventory} />
      </Suspense>

      {/* Header with Analytics Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Hardware & Software Assets
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Monitor, find, and manage your organization&apos;s IT inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAnalytics((prev) => !prev)}
            className={`min-h-10 rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
              showAnalytics
                ? 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
            }`}
          >
            {showAnalytics ? 'Hide Visual Analytics' : 'Show Visual Analytics'}
          </button>
        </div>
      </div>

      {/* Keep AI search above analytics, which are populated asynchronously. */}
      <div className="interactive-card rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-900 dark:bg-slate-800">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8">
                <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" strokeLinejoin="round" />
                <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              AI Natural Language Inventory Search
            </span>
            <button
              type="button"
              onClick={() => setShowAiHelp((prev) => !prev)}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900 cursor-pointer"
            >
              {showAiHelp ? 'Hide Search Guide' : 'Search Guide'}
            </button>
          </div>
          {isAiFiltered && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
            >
              Reset AI Filter
            </button>
          )}
        </div>

        {showAiHelp && (
          <div className="mb-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
            <p className="font-extrabold text-slate-900 dark:text-white">
              What can you ask the AI Search?
            </p>
            <p>
              You can combine multiple criteria in plain English across <strong>Brand</strong> (HP, Dell, Lenovo, HPE),{' '}
              <strong>Model</strong> (ProBook, ThinkPad, OptiPlex), <strong>Specs</strong> (16GB, 32GB RAM, i5, i7, 1TB),{' '}
              <strong>Cost</strong> (over RM 5000, under RM 4000), <strong>Department</strong> (IT, Finance, HR, Operations),{' '}
              <strong>Software/AV</strong> (CrowdStrike, Kaspersky, Sophos, SAP, Docker), or <strong>Supplier</strong> (VSTECS, Ingram Micro).
            </p>
          </div>
        )}

        <form onSubmit={(e) => handleAiSearch(e)} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Ask in plain English, e.g. 'Show all laptops in Finance or IT over RM 4,500'..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setAiPrompt('');
              }}
              className="w-full pl-4 pr-9 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {aiPrompt && (
              <button
                type="button"
                onClick={() => {
                  setAiPrompt('');
                  if (isAiFiltered) clearAllFilters();
                }}
                title="Clear AI search input"
                aria-label="Clear AI search input"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold text-sm px-1 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="min-h-11 shrink-0 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiLoading ? 'Analyzing Query...' : 'Ask AI'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Try:</span>
          {samplePrompts.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => handleAiSearch(null, item)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>

        {aiError && (
          <div className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-bold text-red-700 dark:text-red-300">
            {aiError}
          </div>
        )}
      </div>

      {/* Overall Inventory Summary Stats (Always Locked to Overall Inventory) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Overall Inventory Summary — Showing all registered assets
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="metric-card interactive-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Assets
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
              {overallStats.totalAssets}
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
              All registered inventory
            </p>
          </div>

          <div className="metric-card interactive-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Asset Value
            </p>
            <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 mt-1.5">
              {formatCurrency(overallStats.totalValue)}
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
              Cumulative procurement cost
            </p>
          </div>

          <div className="metric-card interactive-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Laptops & Desktops
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
              {overallStats.workstations}
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
              End-user workstations
            </p>
          </div>

          <div className="metric-card interactive-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Assigned Assets
            </p>
            <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1.5">
              {overallStats.assigned}{' '}
              <span className="text-sm font-bold text-slate-600 dark:text-slate-400">
                / {overallStats.totalAssets}
              </span>
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-1">
              Actively deployed to staff
            </p>
          </div>
        </div>
      </div>

      {showAnalytics && initialLoading && <VisualAnalyticsSkeleton />}
      {showAnalytics && !initialLoading && overallStats.totalAssets > 0 && (
        <VisualAnalytics
          overallStats={overallStats}
          dept={dept}
          search={search}
          type={type}
          onDepartmentSelect={handleDeptChange}
          onBrandSelect={handleSearchChange}
          onTypeSelect={handleTypeChange}
          formatCurrency={formatCurrency}
        />
      )}
      {showAnalytics && !initialLoading && overallStats.totalAssets === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Visual Analytics
          </h3>
          <p
            className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400"
            role={inventoryError ? 'alert' : 'status'}
          >
            {inventoryError
              ? `Analytics are unavailable because inventory data could not be loaded: ${inventoryError} Check that NEXT_PUBLIC_API_URL is configured for the deployed frontend.`
              : 'No inventory assets are available yet. Add assets to see the analytics breakdown.'}
          </p>
        </div>
      )}

      {/* Standard Search & Filter Bar (With Heuristic #3 Clear Input & Heuristic #7 '/' Shortcut Badge) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <input
            ref={keywordInputRef}
            type="text"
            placeholder="Quick keyword search (Press '/' to focus)..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleSearchChange('');
            }}
            className="w-full pl-4 pr-14 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              title="Clear keyword search"
              aria-label="Clear keyword search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold text-sm px-1 cursor-pointer"
            >
              ✕
            </button>
          ) : (
            <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-500 bg-slate-100 dark:bg-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-500 rounded">
              /
            </kbd>
          )}
        </div>
        <div>
          <label htmlFor="department-filter" className="sr-only">
            Department
          </label>
          <select
            id="department-filter"
            value={dept}
            onChange={(e) => handleDeptChange(e.target.value)}
            aria-label="Filter by department"
            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Departments</option>
            <option value="IT">IT</option>
            <option value="Finance">Finance</option>
            <option value="HR">Human Resources</option>
            <option value="Operations">Operations</option>
          </select>
        </div>
        <div>
          <label htmlFor="asset-type-filter" className="sr-only">
            Asset type
          </label>
          <select
            id="asset-type-filter"
            value={type}
            onChange={(e) => handleTypeChange(e.target.value)}
            aria-label="Filter by asset type"
            className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Asset Types</option>
            <option value="Laptop">Laptop</option>
            <option value="Desktop">Desktop</option>
            <option value="Server">Server</option>
            <option value="Monitor">Monitor</option>
          </select>
        </div>
      </div>

      {/* Table Toolbar Directly Above the List (Heuristic #1 Visibility of Active Filters & #3 User Control) */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-extrabold text-slate-900 dark:text-white mr-1">
            Showing {assets.length} of {pagination.total} matching assets
          </span>

          {/* Removable Active Filter Chips */}
          {isAiFiltered && activeAiQuery && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800">
              AI: &ldquo;{activeAiQuery}&rdquo;
              <button
                type="button"
                onClick={clearAllFilters}
                className="hover:text-red-600 font-extrabold cursor-pointer"
                title="Remove AI filter"
              >
                ✕
              </button>
            </span>
          )}

          {search.trim() && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              Keyword: &ldquo;{search.trim()}&rdquo;
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="hover:text-red-600 font-extrabold cursor-pointer"
                title="Remove keyword filter"
              >
                ✕
              </button>
            </span>
          )}

          {dept && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
              Dept: {dept}
              <button
                type="button"
                onClick={() => handleDeptChange('')}
                className="hover:text-red-600 font-extrabold cursor-pointer"
                title="Remove department filter"
              >
                ✕
              </button>
            </span>
          )}

          {type && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              Type: {type}
              <button
                type="button"
                onClick={() => handleTypeChange('')}
                className="hover:text-red-600 font-extrabold cursor-pointer"
                title="Remove type filter"
              >
                ✕
              </button>
            </span>
          )}

          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer ml-1"
            >
              Clear All
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isAiFiltered && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="assets-per-page" className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Rows:
              </label>
              <select
                id="assets-per-page"
                value={limit}
                onChange={(e) => handleLimitChange(e.target.value)}
                aria-label="Assets per page"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
              >
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingExcel || pagination.total === 0}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 transition cursor-pointer shadow-xs"
          >
            {exportingExcel
              ? 'Preparing Excel...'
              : `Export to Excel (${pagination.total})`}
          </button>
        </div>
        {actionError && (
          <p role="alert" className="basis-full text-sm font-medium text-red-700 dark:text-red-300">
            {actionError}
          </p>
        )}
      </div>

      {isRefreshing && !initialLoading && (
        <p role="status" className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Updating inventory results...
        </p>
      )}

      {/* Data Table */}
      <div
        ref={tableContainerRef}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed border-collapse text-left">
            <thead>
              <tr className="bg-slate-200/70 dark:bg-slate-700 border-b border-slate-300 dark:border-slate-600 text-xs uppercase text-slate-900 dark:text-slate-100 font-bold tracking-wider">
                <th className="w-[13%] py-3.5 px-4">Photo</th>
                <th className="w-[12%] py-3.5 px-4">Asset No</th>
                <th className="w-[14%] py-3.5 px-4">Type & Model</th>
                <th className="w-[14%] py-3.5 px-4">Serial No</th>
                <th className="w-[16%] py-3.5 px-4">Assigned User</th>
                <th className="w-[10%] py-3.5 px-4">Department</th>
                <th className="w-[11%] py-3.5 px-4">OS / Hardware</th>
                <th className="w-[10%] py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              aria-busy={isRefreshing || aiLoading}
              className="divide-y divide-slate-200 text-sm text-slate-900 transition-none dark:divide-slate-700 dark:text-slate-100"
            >
              {initialLoading ? (
                Array.from({ length: limit }, (_, rowIndex) => (
                  <tr
                    key={`loading-${rowIndex}`}
                    className="h-28"
                    style={{ height: TABLE_ROW_HEIGHT }}
                  >
                    <td colSpan="8" className="px-5 py-3.5">
                      <div
                        className="flex items-center gap-4"
                        role={rowIndex === 0 ? 'status' : undefined}
                        aria-label={rowIndex === 0 ? 'Loading assets' : undefined}
                      >
                        <div className="loading-shimmer h-12 w-14 shrink-0 rounded-lg" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="loading-shimmer h-3 w-1/4 rounded" />
                          <div className="loading-shimmer h-3 w-2/5 rounded opacity-70" />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : inventoryError ? (
                <>
                  <tr className="h-28" style={{ height: TABLE_ROW_HEIGHT }}>
                    <td colSpan="8" className="px-4 py-5 text-center">
                      <div className="mx-auto max-w-md space-y-3">
                        <p className="text-base font-extrabold text-red-800 dark:text-red-300">
                          Inventory could not be loaded
                        </p>
                        <p role="alert" className="text-sm text-slate-700 dark:text-slate-300">
                          {inventoryError}
                        </p>
                        <button
                          type="button"
                          onClick={fetchInventory}
                          className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700"
                        >
                          Retry
                        </button>
                      </div>
                    </td>
                  </tr>
                  {Array.from({ length: Math.max(0, limit - 1) }, (_, rowIndex) => (
                    <tr
                      key={`error-placeholder-${rowIndex}`}
                      aria-hidden="true"
                      className="h-28"
                      style={{ height: TABLE_ROW_HEIGHT }}
                    >
                      <td colSpan="8" className="p-0" />
                    </tr>
                  ))}
                </>
              ) : assets.length === 0 ? (
                <>
                  <tr className="h-28" style={{ height: TABLE_ROW_HEIGHT }}>
                    <td colSpan="8" className="py-8 px-4 text-center">
                      <div className="mx-auto max-w-md space-y-3">
                        <p className="text-base font-extrabold text-slate-900 dark:text-white">
                          No matching IT assets found
                        </p>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          We couldn&apos;t find any records matching your current search criteria.
                          Try broadening your terms or reset the active filters below.
                        </p>
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={clearAllFilters}
                            className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700"
                          >
                            Reset All Filters &amp; Show All Assets
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {Array.from({ length: Math.max(0, limit - 1) }, (_, rowIndex) => (
                    <tr
                      key={`empty-placeholder-${rowIndex}`}
                      aria-hidden="true"
                      className="h-28"
                      style={{ height: TABLE_ROW_HEIGHT }}
                    >
                      <td colSpan="8" className="p-0" />
                    </tr>
                  ))}
                </>
              ) : (
                <>
                  {assets.map((asset) => (
                    <AssetTableRow
                      key={String(asset._id || asset.documentId)}
                      asset={asset}
                      isCopied={copiedId === asset.documentId}
                      onCopy={handleCopySerial}
                    />
                  ))}
                  {Array.from({ length: Math.max(0, limit - assets.length) }, (_, rowIndex) => (
                    <tr
                      key={`page-placeholder-${rowIndex}`}
                      aria-hidden="true"
                      className="h-28"
                      style={{ height: TABLE_ROW_HEIGHT }}
                    >
                      <td colSpan="8" className="p-0" />
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 bg-slate-100 dark:bg-slate-800 border-t border-slate-300 dark:border-slate-700 flex items-center justify-between text-xs text-slate-900 dark:text-slate-200 font-bold">
          <span>
            Page {pagination.page} of {pagination.pages || 1}
          </span>
          <div className="space-x-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => handlePageChange(pagination.page - 1)}
              className="px-3 py-1.5 rounded-md border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold disabled:opacity-40 hover:bg-slate-200 transition-colors"
            >
              Previous
            </button>
            <button
              disabled={pagination.page >= pagination.pages}
              onClick={() => handlePageChange(pagination.page + 1)}
              className="px-3 py-1.5 rounded-md border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold disabled:opacity-40 hover:bg-slate-200 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

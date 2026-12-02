'use client';

export default function VisualAnalytics({
  overallStats,
  dept,
  search,
  type,
  onDepartmentSelect,
  onBrandSelect,
  onTypeSelect,
  formatCurrency,
}) {
  const byDept = overallStats.analytics?.byDept || [];
  const byBrand = overallStats.analytics?.byBrand || [];
  const byType = overallStats.analytics?.byType || [];

  return (
    <div className="page-enter grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="interactive-card min-h-96 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Spend by Department
          </h3>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Click bar to filter
          </span>
        </div>
        <div className="space-y-3">
          {byDept.map((item) => {
            const pct =
              overallStats.totalValue > 0
                ? Math.round((item.value / overallStats.totalValue) * 100)
                : 0;
            const isSelected = dept === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onDepartmentSelect(isSelected ? '' : item.name)}
                title={`Click to filter by ${item.name} department`}
                className={`w-full text-left space-y-1 p-1.5 -mx-1.5 rounded-lg transition cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-slate-700/70 ring-1 ring-blue-300 dark:ring-blue-700'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'
                }`}
              >
                <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>
                    {item.name}{' '}
                    <span className="text-slate-600 dark:text-slate-300">
                      ({item.count} units)
                    </span>
                  </span>
                  <span className="text-blue-700 dark:text-blue-400">
                    {formatCurrency(item.value)} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="interactive-card min-h-96 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Assets by Brand
          </h3>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Click bar to filter
          </span>
        </div>
        <div className="space-y-3">
          {byBrand.map((item) => {
            const pct =
              overallStats.totalAssets > 0
                ? Math.round((item.count / overallStats.totalAssets) * 100)
                : 0;
            const isSelected = search.toLowerCase() === item.name.toLowerCase();
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onBrandSelect(isSelected ? '' : item.name)}
                title={`Click to filter by ${item.name}`}
                className={`w-full text-left space-y-1 p-1.5 -mx-1.5 rounded-lg transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 dark:bg-slate-700/70 ring-1 ring-indigo-300 dark:ring-indigo-700'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'
                }`}
              >
                <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>{item.name}</span>
                  <span>
                    {item.count} units ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="interactive-card min-h-96 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Device Categories
          </h3>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Click bar to filter
          </span>
        </div>
        <div className="space-y-3">
          {byType.map((item) => {
            const pct =
              overallStats.totalAssets > 0
                ? Math.round((item.count / overallStats.totalAssets) * 100)
                : 0;
            const isSelected = type === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onTypeSelect(isSelected ? '' : item.name)}
                title={`Click to filter by ${item.name}`}
                className={`w-full text-left space-y-1 p-1.5 -mx-1.5 rounded-lg transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 dark:bg-slate-700/70 ring-1 ring-emerald-300 dark:ring-emerald-700'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'
                }`}
              >
                <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>
                    {item.name}{' '}
                    <span className="text-slate-600 dark:text-slate-300">({pct}%)</span>
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {item.count} units &bull; {formatCurrency(item.value)}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

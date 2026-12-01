'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, ChevronLeft, ChevronRight, ShieldCheck, Building2, ArrowRight, X, RefreshCw, Sparkles, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/Header';
import { Footer } from '@/components/landing/Footer';

interface ProgrammeItem {
  programme_id: string;
  canonical_name: string;
  programme_type: string;
  government_level: string;
  jurisdiction: string;
  authority?: string;
  ministry?: string;
  department?: string;
  category: string;
  state_or_ut?: string;
  beneficiary_type: string;
  description?: string;
  benefit_summary?: string;
  eligibility_status: string;
  eligibility_status_label: string;
  applicability: string;
  source_url?: string;
  last_verified_at?: string;
  certified: boolean;
  is_provisional?: boolean;
  summary_source?: 'OFFICIAL_PUBLISHED' | 'PROVISIONAL_METADATA' | 'SOURCE_ORIGINAL';
}

interface FilterCounts {
  categories: Record<string, number>;
  states_and_uts: Record<string, number>;
  jurisdictions: Record<string, number>;
  ministries: Record<string, number>;
  programme_types: Record<string, number>;
  applicabilities: Record<string, number>;
  eligibility_statuses: Record<string, number>;
  total_programmes: number;
  certified_recommendation_pool: number;
}

const CATEGORY_TABS = [
  { id: '', label: 'All Schemes', icon: '🏛️' },
  { id: 'Education', label: 'Education & Scholarships', icon: '🎓' },
  { id: 'Agriculture', label: 'Agriculture & Farmers', icon: '🌾' },
  { id: 'Health', label: 'Health & Healthcare', icon: '🏥' },
  { id: 'Housing', label: 'Housing & Shelter', icon: '🏠' },
  { id: 'Loan', label: 'Loans & Business', icon: '💼' },
  { id: 'Pension', label: 'Pensions & Seniors', icon: '👴' },
  { id: 'Women', label: 'Women & Child', icon: '👩' },
  { id: 'Skills', label: 'Skills & Employment', icon: '⚡' },
];

function getCategoryMeta(item: ProgrammeItem) {
  const name = (item.canonical_name || '').toLowerCase();
  const cat = (item.category || '').toLowerCase();

  if (
    /scholarship|fellowship|shiksha|education|school|matric|university|college|aicte|ugc|gate|study|student|shreshta|vidya/.test(
      name
    ) ||
    cat.includes('education')
  ) {
    return {
      label: 'Education & Scholarships',
      icon: '🎓',
      badgeBg: 'bg-sky-500/10 border-sky-500/30 text-sky-300',
      hoverBorder: 'hover:border-sky-500/40',
      titleHover: 'group-hover:text-sky-300',
      tag: 'Education',
    };
  }
  if (
    /kisan|krishi|farm|agri|crop|fasal|soil|horticulture|dairy|fisheries|matsya|pashu/.test(
      name
    ) ||
    cat.includes('agri')
  ) {
    return {
      label: 'Agriculture & Farming',
      icon: '🌾',
      badgeBg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
      hoverBorder: 'hover:border-emerald-500/40',
      titleHover: 'group-hover:text-emerald-300',
      tag: 'Agriculture',
    };
  }
  if (
    /health|ayush|arogya|hospital|swasthya|medical|cancer|treatment|drug|matru|poshan/.test(
      name
    ) ||
    cat.includes('health')
  ) {
    return {
      label: 'Health & Healthcare',
      icon: '🏥',
      badgeBg: 'bg-rose-500/10 border-rose-500/30 text-rose-300',
      hoverBorder: 'hover:border-rose-500/40',
      titleHover: 'group-hover:text-rose-300',
      tag: 'Health',
    };
  }
  if (
    /awas|housing|shelter|pmay|makan|ghar/.test(name) ||
    cat.includes('housing')
  ) {
    return {
      label: 'Housing & Shelter',
      icon: '🏠',
      badgeBg: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
      hoverBorder: 'hover:border-amber-500/40',
      titleHover: 'group-hover:text-amber-300',
      tag: 'Housing',
    };
  }
  if (
    /mudra|loan|credit|svanidhi|subsidy|fund|finance|microfinance|venture/.test(
      name
    ) ||
    cat.includes('loan')
  ) {
    return {
      label: 'Loans & Business',
      icon: '💼',
      badgeBg: 'bg-purple-500/10 border-purple-500/30 text-purple-300',
      hoverBorder: 'hover:border-purple-500/40',
      titleHover: 'group-hover:text-purple-300',
      tag: 'Loans & Credit',
    };
  }
  if (
    /pension|vayo|vridha|elderly|senior citizen|nsap|atal pension|apy/.test(
      name
    ) ||
    cat.includes('pension')
  ) {
    return {
      label: 'Pensions & Seniors',
      icon: '👴',
      badgeBg: 'bg-teal-500/10 border-teal-500/30 text-teal-300',
      hoverBorder: 'hover:border-teal-500/40',
      titleHover: 'group-hover:text-teal-300',
      tag: 'Pension',
    };
  }
  if (
    /mahila|women|kanya|girl|ladli|sukanya|shakti|samriddhi/.test(name) ||
    cat.includes('women')
  ) {
    return {
      label: 'Women & Child',
      icon: '👩',
      badgeBg: 'bg-pink-500/10 border-pink-500/30 text-pink-300',
      hoverBorder: 'hover:border-pink-500/40',
      titleHover: 'group-hover:text-pink-300',
      tag: 'Women & Child',
    };
  }
  if (
    /bima|insurance|suraksha bima|jeevan jyoti/.test(name) ||
    cat.includes('insurance')
  ) {
    return {
      label: 'Insurance & Cover',
      icon: '🛡️',
      badgeBg: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
      hoverBorder: 'hover:border-cyan-500/40',
      titleHover: 'group-hover:text-cyan-300',
      tag: 'Insurance',
    };
  }
  if (
    /skill|employment|rozgar|kaushal|training|internship|yuva|apprentice/.test(
      name
    )
  ) {
    return {
      label: 'Skills & Jobs',
      icon: '⚡',
      badgeBg: 'bg-blue-500/10 border-blue-500/30 text-blue-300',
      hoverBorder: 'hover:border-blue-500/40',
      titleHover: 'group-hover:text-blue-300',
      tag: 'Skills',
    };
  }
  return {
    label: item.category || 'Social Welfare',
    icon: '🏛️',
    badgeBg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300',
    hoverBorder: 'hover:border-indigo-500/40',
    titleHover: 'group-hover:text-indigo-300',
    tag: 'Welfare',
  };
}

function getDisplayDescription(item: ProgrammeItem): string {
  const d = (item.description || '').trim();
  if (
    d &&
    !d.startsWith('Deterministic') &&
    !d.startsWith('Component of parent') &&
    !d.startsWith('Statutory funding charter') &&
    d.length > 25
  ) {
    return d;
  }
  const name = (item.canonical_name || '').toLowerCase();
  const m = item.ministry || item.authority || 'Government of India';

  if (
    /scholarship|fellowship|shiksha|education|school|matric|university|college|aicte|ugc|gate|study|student|shreshta|vidya/.test(
      name
    )
  ) {
    return `Scholarship grant and financial educational aid for eligible students under ${m}.`;
  }
  if (
    /kisan|krishi|farm|agri|crop|fasal|soil|horticulture|dairy|fisheries|matsya|pashu/.test(
      name
    )
  ) {
    return `Direct financial benefit, farming input subsidies, and income support for agricultural families under ${m}.`;
  }
  if (/awas|housing|shelter|pmay|makan|ghar/.test(name)) {
    return `Financial housing subsidy and construction assistance for eligible rural and urban families under ${m}.`;
  }
  if (
    /health|ayush|arogya|hospital|swasthya|medical|cancer|treatment|drug|matru|poshan/.test(
      name
    )
  ) {
    return `Medical treatment assistance, hospital healthcare coverage, and health support under ${m}.`;
  }
  if (/bima|insurance|suraksha bima|jeevan jyoti/.test(name)) {
    return `Affordable life and accident insurance protection providing financial security under ${m}.`;
  }
  if (
    /pension|vayo|vridha|elderly|senior citizen|nsap|atal pension|apy/.test(name)
  ) {
    return `Monthly pension and dedicated social security scheme to safeguard senior citizens under ${m}.`;
  }
  if (
    /mudra|loan|credit|svanidhi|subsidy|fund|finance|microfinance|venture/.test(
      name
    )
  ) {
    return `Collateral-free working capital loan, credit guarantee, or microfinance facility under ${m}.`;
  }
  if (/mahila|women|kanya|girl|ladli|sukanya|shakti|samriddhi/.test(name)) {
    return `Empowerment, education incentives, and social protection support designed for women and girls under ${m}.`;
  }
  if (
    /skill|employment|rozgar|kaushal|training|internship|yuva|apprentice/.test(
      name
    )
  ) {
    return `Vocational skill development, apprenticeship stipend, and career training scheme under ${m}.`;
  }
  return `Government welfare programme providing direct benefits, subsidies, or services under ${m}.`;
}

function ProgrammesContent() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<ProgrammeItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(24);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get('q') || searchParams.get('search') || ''
  );
  const [selectedJurisdiction, setSelectedJurisdiction] = useState(
    searchParams.get('jurisdiction') || ''
  );
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || ''
  );
  const [selectedState, setSelectedState] = useState(
    searchParams.get('state') || ''
  );
  const [selectedMinistry, setSelectedMinistry] = useState(
    searchParams.get('ministry') || ''
  );
  const [selectedSort, setSelectedSort] = useState('name_asc');

  // Filter metadata
  const [filterMeta, setFilterMeta] = useState<FilterCounts | null>(null);

  // Sync with URL params
  useEffect(() => {
    const urlMinistry = searchParams.get('ministry') || '';
    const urlState = searchParams.get('state') || '';
    const urlCategory = searchParams.get('category') || '';
    const urlQuery = searchParams.get('q') || searchParams.get('search') || '';
    const urlJurisdiction = searchParams.get('jurisdiction') || '';

    setSelectedMinistry((prev) => (prev !== urlMinistry ? urlMinistry : prev));
    setSelectedState((prev) => (prev !== urlState ? urlState : prev));
    setSelectedCategory((prev) => (prev !== urlCategory ? urlCategory : prev));
    setSearchQuery((prev) => (prev !== urlQuery ? urlQuery : prev));
    setSelectedJurisdiction((prev) =>
      prev !== urlJurisdiction ? urlJurisdiction : prev
    );
    setPage(1);
  }, [searchParams]);

  // Load filter metadata
  useEffect(() => {
    fetch('/api/programmes/filters')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.total_programmes) {
          setFilterMeta(data);
        }
      })
      .catch((err) => console.error('Failed to load filter metadata', err));
  }, []);

  // Fetch Programmes
  const fetchProgrammes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (selectedJurisdiction) params.set('jurisdiction', selectedJurisdiction);
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedState) params.set('state', selectedState);
      if (selectedMinistry) params.set('ministry', selectedMinistry);
      if (selectedSort) params.set('sort', selectedSort);
      params.set('page', page.toString());
      params.set('page_size', pageSize.toString());

      const res = await fetch(`/api/programmes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total);
        setTotalPages(data.total_pages || 1);
      }
    } catch (err) {
      console.error('Failed to load programmes', err);
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    selectedJurisdiction,
    selectedCategory,
    selectedState,
    selectedMinistry,
    selectedSort,
    page,
    pageSize,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProgrammes();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchProgrammes]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedJurisdiction('');
    setSelectedCategory('');
    setSelectedState('');
    setSelectedMinistry('');
    setSelectedSort('name_asc');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    searchQuery ||
      selectedJurisdiction ||
      selectedCategory ||
      selectedState ||
      selectedMinistry
  );

  return (
    <div className="min-h-screen bg-[#020205] text-slate-200">
      <Header />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Page Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-3">
            National Welfare Directory
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-2">
            Government Schemes & Programmes
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Find and explore {total !== null ? total.toLocaleString() : 'all'} active verified Central and State welfare initiatives.
          </p>
        </div>

        {/* Controls Container */}
        <div className="bg-[#080d1a] border border-white/10 rounded-2xl p-4 sm:p-5 mb-8 shadow-2xl backdrop-blur-xl">
          {/* Main Search Input & Dropdowns */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by scheme name, keywords, or ministry..."
                className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* State Filter */}
              <select
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setPage(1);
                }}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 max-w-[160px] truncate"
              >
                <option value="" className="bg-slate-900">
                  All States / UTs
                </option>
                {filterMeta?.states_and_uts &&
                  Object.keys(filterMeta.states_and_uts)
                    .sort()
                    .map((st) => (
                      <option key={st} value={st} className="bg-slate-900">
                        {st}
                      </option>
                    ))}
              </select>

              {/* Level Filter */}
              <select
                value={selectedJurisdiction}
                onChange={(e) => {
                  setSelectedJurisdiction(e.target.value);
                  setPage(1);
                }}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="" className="bg-slate-900">
                  All Levels
                </option>
                <option value="CENTRAL" className="bg-slate-900">
                  Central
                </option>
                <option value="STATE" className="bg-slate-900">
                  State
                </option>
                <option value="UT" className="bg-slate-900">
                  Union Territory
                </option>
              </select>

              {/* Ministry Filter */}
              <select
                value={selectedMinistry}
                onChange={(e) => {
                  setSelectedMinistry(e.target.value);
                  setPage(1);
                }}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50 max-w-[170px] truncate"
              >
                <option value="" className="bg-slate-900">
                  All Ministries
                </option>
                {filterMeta?.ministries &&
                  Object.keys(filterMeta.ministries)
                    .sort()
                    .map((min) => (
                      <option key={min} value={min} className="bg-slate-900">
                        {min}
                      </option>
                    ))}
              </select>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="px-3 py-2 text-xs text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl font-medium flex items-center gap-1 transition-all"
                >
                  <X className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Clean Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none text-xs border-t border-white/5 pt-3">
            {CATEGORY_TABS.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(isActive ? '' : cat.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl shrink-0 transition-all flex items-center gap-1.5 font-medium ${
                    isActive
                      ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/30'
                      : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count Bar */}
        <div className="flex items-center justify-between mb-5 text-xs text-slate-400 px-1">
          <div>
            Showing <span className="font-bold text-white">{items.length}</span> of{' '}
            <span className="font-bold text-white">
              {total !== null ? total.toLocaleString() : '...'}
            </span>{' '}
            programmes
            {searchQuery && (
              <span>
                {' '}
                matching &quot;<span className="text-white">{searchQuery}</span>&quot;
              </span>
            )}
            {selectedCategory && (
              <span>
                {' '}
                in <span className="text-white">{selectedCategory}</span>
              </span>
            )}
            {selectedState && (
              <span>
                {' '}
                in <span className="text-white">{selectedState}</span>
              </span>
            )}
          </div>
          <div>
            Page {page} of {totalPages}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-20 text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Searching schemes...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && items.length === 0 && (
          <div className="bg-[#080d1a] border border-white/10 rounded-2xl p-10 text-center max-w-md mx-auto my-12">
            <HelpCircle className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white mb-1">
              No programmes match these filters.
            </h3>
            <p className="text-slate-400 text-xs mb-4">
              Try searching with broader terms or resetting your filters.
            </p>
            <Button
              onClick={resetFilters}
              size="sm"
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold"
            >
              Reset Filters
            </Button>
          </div>
        )}

        {/* Programme Cards Grid */}
        {!loading && items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
            {items.map((item) => {
              const meta = getCategoryMeta(item);
              const cleanDesc = getDisplayDescription(item);
              const isEligibleReady =
                item.certified || item.eligibility_status === 'ELIGIBILITY_READY';

              return (
                <div
                  key={item.programme_id}
                  className={`bg-[#080d1a]/90 border border-white/10 ${meta.hoverBorder} rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 group shadow-lg`}
                >
                  <div>
                    {/* Top Meta Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${meta.badgeBg}`}
                      >
                        <span>{meta.icon}</span>
                        <span>{meta.label}</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        {item.is_provisional && (
                          <span className="text-[10px] font-semibold text-amber-400 px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30">
                            Provisional
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-slate-400 px-2 py-0.5 rounded-md bg-white/5 border border-white/5">
                          {item.state_or_ut || item.government_level}
                        </span>
                      </div>
                    </div>

                    {/* Scheme Name */}
                    <h3
                      className={`text-base font-bold text-white ${meta.titleHover} transition-colors leading-snug mb-2 line-clamp-2`}
                    >
                      <Link href={`/programmes/${item.programme_id}`}>
                        {item.canonical_name}
                      </Link>
                    </h3>

                    {/* Ministry / Department */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3 line-clamp-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">
                        {item.ministry || item.authority || 'Government of India'}
                      </span>
                    </div>

                    {/* Clean Descriptive Text */}
                    <p className="text-xs text-slate-300 leading-relaxed mb-4 line-clamp-3">
                      {cleanDesc}
                    </p>
                  </div>

                  {/* Card Footer: Action & Status */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-2 mt-auto">
                    {isEligibleReady ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Verified Rules
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                        Official Scheme
                      </span>
                    )}

                    {isEligibleReady ? (
                      <Button
                        asChild
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-600/20"
                      >
                        <Link
                          href={`/check-eligibility?scheme=${item.programme_id}`}
                        >
                          Check Eligibility <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        asChild
                        size="sm"
                        variant="ghost"
                        className="text-slate-300 hover:text-white hover:bg-white/10 rounded-xl text-xs font-medium"
                      >
                        <Link href={`/programmes/${item.programme_id}`}>
                          View Details <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between py-4 border-t border-white/10 text-xs text-slate-400">
            <div>
              Page <span className="font-bold text-white">{page}</span> of{' '}
              <span className="font-bold text-white">{totalPages}</span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="bg-white/5 border-white/10 hover:bg-white/10 text-slate-300 rounded-xl text-xs"
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="bg-white/5 border-white/10 hover:bg-white/10 text-slate-300 rounded-xl text-xs"
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function ProgrammesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#020205] flex items-center justify-center text-slate-400 text-sm">
          Loading programmes...
        </div>
      }
    >
      <ProgrammesContent />
    </Suspense>
  );
}

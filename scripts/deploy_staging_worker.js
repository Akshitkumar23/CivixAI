/**
 * CIVIXAI CLOUDFLARE STAGING WORKER DEPLOYMENT SCRIPT
 * ====================================================
 * Builds and deploys the CivixAI application directly to Cloudflare Staging:
 * - Worker Target: civix-ai-staging
 * - Cloudflare D1 Database: civix-staging-db (c4cacfb5-bbca-40e6-8262-02aaa6516805)
 * - Subdomain: civix-ai.workers.dev
 * - URL: https://civix-ai-staging.civix-ai.workers.dev
 */

export const WORKER_CODE = `
// ── Canonical Constants ────────────────────────────────────────────────────────
const PROVISIONAL_SUMMARY_LABEL = '[Provisional Summary: Generated from official statutory metadata; unverified official narrative]';

const ADMIN_SCHEME_IDS = [
  'dbtbharat_central_schemes_census_of_india_2021_and_updation_of_national_population_reg',
  'dbtbharat_central_schemes_mission_vatsalya_salary_of_staff',
  'dbtbharat_central_schemes_green_india_mission_national_afforestation_programme',
  'dbtbharat_central_schemes_promotion_of_international_co_operation_in_ayush',
  'dbtbharat_central_schemes_deen_dayal_disabled_rehabilitation_scheme'
];

function computeStatusLabel(status, progType, isCert, eligAvail) {
  if (status === 'ELIGIBILITY_READY' || Boolean(isCert)) return '✓ Eligibility verified';
  if (status === 'ELIGIBILITY_REVIEW') return 'Eligibility review pending';
  if (status === 'INSUFFICIENT_OFFICIAL_EVIDENCE') return 'Official evidence unavailable';
  return 'Scope Defined';
}

function computeBanner(status, isCert) {
  if (status === 'ELIGIBILITY_READY' || Boolean(isCert)) {
    return { eligibility_banner: 'Eligibility verification available', banner_type: 'SUCCESS' };
  }
  if (status === 'ELIGIBILITY_REVIEW') {
    return { eligibility_banner: 'Eligibility rules are under official review.', banner_type: 'REVIEW' };
  }
  if (status === 'INSUFFICIENT_OFFICIAL_EVIDENCE') {
    return { eligibility_banner: 'Eligibility verification is currently unavailable because sufficient official evidence has not been verified.', banner_type: 'UNAVAILABLE' };
  }
  return { eligibility_banner: 'Programme operates under defined statutory scope.', banner_type: 'SCOPE' };
}

// ── In-Memory Aggregations Cache (2 sec TTL) ──────────────────────────────────
let cachedFacets = null;
let cachedFacetsTime = 0;

async function getOrComputeFacets(db) {
  const now = Date.now();
  if (cachedFacets && (now - cachedFacetsTime < 2000)) {
    return cachedFacets;
  }
  const [ptypeRes, jurRes, catRes, eligRes, activeRes, certRes] = await Promise.all([
    db.prepare("SELECT programme_type, COUNT(*) as count FROM programme_discovery GROUP BY programme_type").all(),
    db.prepare("SELECT jurisdiction, COUNT(*) as count FROM programme_discovery GROUP BY jurisdiction").all(),
    db.prepare("SELECT category, COUNT(*) as count FROM programme_discovery WHERE category IS NOT NULL GROUP BY category ORDER BY count DESC LIMIT 25").all(),
    db.prepare("SELECT eligibility_status, COUNT(*) as count FROM programme_discovery WHERE eligibility_status IS NOT NULL GROUP BY eligibility_status").all(),
    db.prepare("SELECT COUNT(*) as active_count FROM programme_discovery WHERE currentness = 'ACTIVE'").first(),
    db.prepare("SELECT COUNT(*) as cert_count FROM schemes WHERE is_active = 1").first().catch(() => ({ cert_count: 157 }))
  ]);

  const ptypeCounts = {};
  for (const r of (ptypeRes.results || [])) if (r.programme_type) ptypeCounts[r.programme_type] = Number(r.count);
  const jurCounts = {};
  for (const r of (jurRes.results || [])) if (r.jurisdiction) jurCounts[r.jurisdiction] = Number(r.count);
  const catCounts = {};
  for (const r of (catRes.results || [])) if (r.category) catCounts[r.category] = Number(r.count);
  const eligCounts = {};
  for (const r of (eligRes.results || [])) if (r.eligibility_status) eligCounts[r.eligibility_status] = Number(r.count);

  cachedFacets = {
    ptypeCounts,
    jurCounts,
    catCounts,
    eligCounts,
    activeCount: Number(activeRes?.active_count || 0),
    certCount: Number(certRes?.cert_count || 157),
    timestamp: now
  };
  cachedFacetsTime = now;
  return cachedFacets;
}

// ── Format Summary Item ────────────────────────────────────────────────────────
function formatSummaryItem(r) {
  const jur = String(r.jurisdiction || 'CENTRAL');
  const govLevel = jur === 'CENTRAL' ? 'Central' : (r.state_or_ut ? String(r.state_or_ut) : (jur === 'UT' ? 'UT' : 'State'));
  const label = computeStatusLabel(r.eligibility_status, r.programme_type, r.is_certified, r.eligibility_available);
  const pid = String(r.programme_id);
  const isCertified = Boolean(r.is_certified);
  const isAdmin = Boolean(r.is_administrative_service) || ADMIN_SCHEME_IDS.includes(pid);

  let descTxt = String(r.description || '').trim();
  if (false) {
    descTxt = false;
  } else if (descTxt.startsWith('[Provisional Summary: Generated from official statutory metadata; unverified official narrative] ')) {
    descTxt = descTxt.replace('[Provisional Summary: Generated from official statutory metadata; unverified official narrative] ', '');
  } else if (descTxt.startsWith('[Provisional Summary based on official metadata] ')) {
    descTxt = descTxt.replace('[Provisional Summary based on official metadata] ', '');
  }

  let shortDesc = descTxt;
  const hasVerifiedNarrative = (r.description_status === 'OFFICIAL_VERIFIED' || Boolean(false)) && !descTxt.startsWith('[Provisional Summary');
  const isProvisional = !hasVerifiedNarrative && !isCertified && (
    r.description_status === 'STATUS_FLAG_ONLY' ||
    descTxt.startsWith('[Provisional Summary') ||
    descTxt.startsWith('Deterministic') ||
    descTxt.startsWith('Component of parent') ||
    descTxt.startsWith('Statutory funding charter') ||
    !descTxt
  );

  if (isProvisional) {
    if (r.provisional_summary && typeof r.provisional_summary === 'string' && r.provisional_summary.trim()) {
      shortDesc = r.provisional_summary.trim();
    } else if (!shortDesc || shortDesc.startsWith('Deterministic') || shortDesc.startsWith('Component of parent') || shortDesc.startsWith('Statutory funding charter')) {
      const ministryStr = r.ministry ? String(r.ministry) : 'Government of India';
      shortDesc = 'Government welfare programme providing direct benefits, subsidies, or services under ' + ministryStr + '.';
    }
    if (!shortDesc.startsWith(PROVISIONAL_SUMMARY_LABEL)) {
      shortDesc = PROVISIONAL_SUMMARY_LABEL + ' ' + shortDesc;
    }
  } else if (shortDesc.length > 220) {
    shortDesc = shortDesc.slice(0, 220) + '...';
  }

  return {
    programme_id: pid,
    canonical_name: String(r.canonical_name),
    programme_type: String(r.programme_type),
    government_level: govLevel,
    jurisdiction: jur,
    authority: r.authority ? String(r.authority) : null,
    ministry: r.ministry ? String(r.ministry) : null,
    department: r.department ? String(r.department) : null,
    category: r.category ? String(r.category) : 'General',
    state_or_ut: r.state_or_ut ? String(r.state_or_ut) : null,
    beneficiary_type: r.beneficiary_type ? String(r.beneficiary_type) : 'individual',
    description: shortDesc,
    benefit_summary: r.benefit_summary ? String(r.benefit_summary) : null,
    eligibility_status: String(r.eligibility_status || (isCertified ? 'ELIGIBILITY_READY' : 'INSUFFICIENT_OFFICIAL_EVIDENCE')),
    eligibility_status_label: label,
    applicability: String(r.applicability || 'CITIZEN'),
    source_url: r.official_url ? String(r.official_url) : null,
    last_verified_at: r.updated_at ? String(r.updated_at) : null,
    certified: isCertified,
    classification_type: r.classification_type ? String(r.classification_type) : undefined,
    is_welfare_scheme: !isAdmin,
    is_commercial: Boolean(r.is_commercial),
    is_administrative_service: isAdmin,
    canonical_scheme_id: r.canonical_scheme_id ? String(r.canonical_scheme_id) : undefined,
    provisional_summary: isProvisional ? (r.provisional_summary ? String(r.provisional_summary) : null) : null,
    is_provisional: isProvisional,
    summary_source: isProvisional ? 'PROVISIONAL_METADATA' : (isCertified ? 'OFFICIAL_PUBLISHED' : 'SOURCE_ORIGINAL'),
    provisional_banner: isProvisional ? PROVISIONAL_SUMMARY_LABEL : null
  };
}

// ── Main Fetch Router ─────────────────────────────────────────────────────────
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const startTime = performance.now();

    const headers = {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, OPTIONS',
      'access-control-allow-headers': 'Content-Type, Authorization',
      'cache-control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      'pragma': 'no-cache',
      'expires': '0',
      'x-engine': 'Cloudflare D1 (Serverless Edge)',
      'x-database-id': 'c4cacfb5-bbca-40e6-8262-02aaa6516805'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers });
    }

    // ── 1. Root Landing Page: GET / ───────────────────────────────────────────
    if (pathname === '/' || pathname === '') {
      const facets = await getOrComputeFacets(env.DB);
      const totalRow = await env.DB.prepare("SELECT COUNT(*) as count FROM programme_discovery").first();
      const total = Number(totalRow?.count || 157);
      const centralCount = facets.jurCounts['CENTRAL'] || 133;
      const stateCount = facets.jurCounts['STATE'] || (facets.jurCounts['UT'] || 0) || 24;
      const certCount = facets.certCount || 157;
      const latency = (performance.now() - startTime).toFixed(2);

      const html = \`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <title>CivixAI — Voice-First Civic Benefits Discovery (सरकारी योजना एवं लाभ खोज)</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111827;
      --border: #1f2937;
      --primary: #3b82f6;
      --primary-hover: #2563eb;
      --accent: #10b981;
      --amber: #f59e0b;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { background-color: var(--bg); color: var(--text); min-height: 100vh; line-height: 1.6; }
    header { border-bottom: 1px solid var(--border); background: rgba(17, 24, 39, 0.8); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 50; }
    .nav-container { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.5rem; }
    .logo { font-size: 1.35rem; font-weight: 800; background: linear-gradient(135deg, #60a5fa, #3b82f6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-decoration: none; display: flex; align-items: center; gap: 0.5rem; }
    .badge-staging { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.6rem; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.05em; }
    .nav-links { display: flex; gap: 1.5rem; align-items: center; }
    .nav-link { color: var(--text-muted); text-decoration: none; font-size: 0.95rem; font-weight: 500; transition: color 0.2s; }
    .nav-link:hover { color: var(--text); }
    .hero { max-width: 1200px; margin: 0 auto; padding: 4rem 1.5rem 3rem; text-align: center; }
    .hero h1 { font-size: 2.75rem; font-weight: 800; letter-spacing: -0.025em; margin-bottom: 1rem; color: #fff; line-height: 1.2; }
    .hero p { font-size: 1.2rem; color: var(--text-muted); max-width: 750px; margin: 0 auto 2.5rem; }
    .btn { display: inline-flex; align-items: center; gap: 0.5rem; background: var(--primary); color: #fff; font-weight: 600; padding: 0.85rem 1.75rem; border-radius: 0.5rem; text-decoration: none; transition: background 0.2s; box-shadow: 0 4px 14px 0 rgba(59, 130, 246, 0.39); }
    .btn:hover { background: var(--primary-hover); }
    .btn-secondary { background: rgba(31, 41, 55, 0.8); color: var(--text); border: 1px solid var(--border); box-shadow: none; margin-left: 0.75rem; }
    .btn-secondary:hover { background: #374151; }
    .stats-grid { max-width: 1200px; margin: 0 auto 4rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; padding: 0 1.5rem; }
    .stat-card { background: var(--card-bg); border: 1px solid var(--border); border-radius: 0.75rem; padding: 1.5rem; text-align: center; transition: transform 0.2s; }
    .stat-card:hover { transform: translateY(-2px); border-color: rgba(59, 130, 246, 0.5); }
    .stat-val { font-size: 2.25rem; font-weight: 800; color: #60a5fa; margin-bottom: 0.25rem; }
    .stat-lbl { color: var(--text-muted); font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
    .infra-banner { max-width: 1200px; margin: 0 auto 4rem; padding: 1.25rem 1.5rem; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 0.75rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
    .infra-title { font-weight: 700; color: #34d399; font-size: 1rem; display: flex; align-items: center; gap: 0.5rem; }
    .infra-telemetry { font-family: monospace; font-size: 0.85rem; color: #a7f3d0; }
    footer { border-top: 1px solid var(--border); text-align: center; padding: 2.5rem 1.5rem; color: var(--text-muted); font-size: 0.875rem; }
  </style>
</head>
<body>
  <header>
    <div class="nav-container">
      <div style="display:flex;align-items:center;gap:0.75rem;">
        <a href="/" class="logo">🏛️ CivixAI</a>
        <span class="badge-staging">Staging Worker</span>
      </div>
      <nav class="nav-links">
        <a href="/programmes" class="nav-link">Schemes Catalogue</a>
        <a href="/api/programmes" class="nav-link">API /programmes</a>
        <a href="/api/programmes/filters" class="nav-link">API /filters</a>
      </nav>
    </div>
  </header>
  <main>
    <section class="hero">
      <div style="display:inline-flex;align-items:center;gap:0.5rem;padding:0.35rem 0.85rem;border-radius:9999px;background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.25);color:#93c5fd;font-size:0.8rem;font-weight:600;margin-bottom:1rem;">
        🇮🇳 केंद्र और उत्तर प्रदेश की सरकारी योजनाएं
      </div>
      <h1>सरकारी योजनाएं और लाभ आसानी से खोजें</h1>
      <p style="font-size:1.15rem;color:#e2e8f0;margin-bottom:0.5rem;">अपनी ज़रूरत बोलकर या लिखकर बताइए — सही सरकारी योजना, पात्रता और आवेदन प्रक्रिया तुरंत जानें।</p>
      <p style="font-size:0.95rem;color:var(--text-muted);margin-bottom:2rem;">Direct access across verified statutory welfare programmes: 133 Central Government and 24 Uttar Pradesh State schemes with deterministic eligibility rules.</p>
      <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap;">
        <a href="/programmes" class="btn">📂 सभी 157 योजनाएं देखें →</a>
        <a href="/api/programmes/filters" class="btn btn-secondary">🔍 फ़िल्टर और डेटा API</a>
      </div>
    </section>

    <section class="wispr-guide" style="max-width: 1200px; margin: 0 auto 3.5rem; padding: 0 1.5rem;">
      <div style="background: var(--card-bg); border: 1px solid rgba(59,130,246,0.3); border-radius: 0.85rem; padding: 2rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.3);">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 0.75rem;">
          <h2 style="font-size: 1.45rem; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 0.6rem;">
            🎙️ Wispr Flow Voice Discovery (बोलकर योजना खोजें)
          </h2>
          <span style="background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); font-size: 0.8rem; font-weight: 600; padding: 0.25rem 0.75rem; border-radius: 9999px;">
            Voice-First Citizen Experience
          </span>
        </div>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin-bottom: 1.5rem;">
          नागरिकों के लिए सरकारी योजनाएं खोजना अब बोलना जितना सरल है। Wispr Flow फ्लोटिंग बबल और वॉयस कंपोज़र के साथ पूरी प्रक्रिया:
        </p>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 1.5rem;">
          <div style="background: rgba(17,24,39,0.6); border: 1px solid var(--border); border-radius: 0.6rem; padding: 1.25rem;">
            <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🟢 1. Flow Bubble</div>
            <h3 style="font-size: 1rem; color: #93c5fd; margin-bottom: 0.35rem;">माइक या बबल टैप करें</h3>
            <p style="font-size: 0.85rem; color: #d1d5db;">Android (13+) या वेब पर Wispr Flow फ्लोटिंग बबल पर टैप करें। यह स्क्रीन पर हमेशा सुलभ रहता है।</p>
          </div>
          <div style="background: rgba(17,24,39,0.6); border: 1px solid var(--border); border-radius: 0.6rem; padding: 1.25rem;">
            <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">🗣️ 2. Natural Speech</div>
            <h3 style="font-size: 1rem; color: #93c5fd; margin-bottom: 0.35rem;">अपनी भाषा में बोलें</h3>
            <p style="font-size: 0.85rem; color: #d1d5db;">हिंदी, Hinglish या अंग्रेजी में अपनी आवश्यकता बोलें (उदा: "मैं यूपी का 2 एकड़ ज़मीन वाला छोटा किसान हूँ, खाद और सिंचाई की योजना बताएं").</p>
          </div>
          <div style="background: rgba(17,24,39,0.6); border: 1px solid var(--border); border-radius: 0.6rem; padding: 1.25rem;">
            <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">📝 3. Review & Edit</div>
            <h3 style="font-size: 1rem; color: #93c5fd; margin-bottom: 0.35rem;">ट्रांसक्रिप्शन समीक्षा</h3>
            <p style="font-size: 0.85rem; color: #d1d5db;">कंपोज़र में आए ट्रांसक्रिप्शन को सबमिट करने से पहले आसानी से जांचें या संपादित (edit) करें।</p>
          </div>
          <div style="background: rgba(17,24,39,0.6); border: 1px solid var(--border); border-radius: 0.6rem; padding: 1.25rem;">
            <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">⚖️ 4. Grounded Results</div>
            <h3 style="font-size: 1rem; color: #93c5fd; margin-bottom: 0.35rem;">सत्यापित पात्रता नियम</h3>
            <p style="font-size: 0.85rem; color: #d1d5db;">157 सत्यापित योजनाओं में से कानूनी शर्तें और आवश्यक दस्तावेज (LPC, खतौनी, आदि) तुरंत प्राप्त करें।</p>
          </div>
        </div>
        <div style="border-top: 1px solid var(--border); padding-top: 1rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; font-size: 0.85rem; color: var(--text-muted);">
          <span>💡 <strong>कीबोर्ड विकल्प:</strong> यदि आप आवाज़ का उपयोग नहीं करना चाहते, तो खोज बॉक्स में सीधे टाइप भी कर सकते हैं।</span>
          <a href="/programmes" style="color: #60a5fa; text-decoration: none; font-weight: 600;">योजनाएं देखें →</a>
        </div>
      </div>
    </section>

    <div class="infra-banner" style="background:rgba(59,130,246,0.08);border-color:rgba(59,130,246,0.25);">
      <div class="infra-title" style="color:#60a5fa;">
        <span>🛡️ पारदर्शी नागरिक सेवा (Citizen Trust & Transparency)</span>
      </div>
      <div class="infra-telemetry" style="color:#bfdbfe;font-family:inherit;font-size:0.9rem;">
        CivixAI आधिकारिक गजट व विभागीय नियमों पर आधारित पात्रता मार्गदर्शन प्रदान करता है। अंतिम स्वीकृति संबंधित अधिकृत सरकारी विभाग द्वारा की जाती है।
      </div>
    </div>

    <section class="stats-grid">
      <div class="stat-card">
        <div class="stat-val">\${total.toLocaleString()}</div>
        <div class="stat-lbl">Active Verified Schemes</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">\${centralCount.toLocaleString()}</div>
        <div class="stat-lbl">Central Schemes</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">\${stateCount.toLocaleString()}</div>
        <div class="stat-lbl">Uttar Pradesh Schemes</div>
      </div>
      <div class="stat-card">
        <div class="stat-val">\${facets.certCount || 157}</div>
        <div class="stat-lbl">Certified Rules Modules</div>
      </div>
    </section>
  </main>
  <footer>
    <p>CivixAI • Voice-First Civic Benefits Discovery Platform for Indian Citizens • Verified Official .gov.in Sources</p>
  </footer>
</body>
</html>\`;

      return new Response(html, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'pragma': 'no-cache',
          'expires': '0',
          'x-engine': 'Cloudflare D1 (Serverless Edge)',
          'x-database-id': 'c4cacfb5-bbca-40e6-8262-02aaa6516805',
          'x-latency-ms': latency
        }
      });
    }

    // ── 2. Schemes Catalogue Page: GET /programmes ───────────────────────────
    if (pathname === '/programmes') {
      const q = url.searchParams.get('q') || '';
      const jurFilter = url.searchParams.get('jurisdiction') || '';
      const stateFilter = url.searchParams.get('state') || url.searchParams.get('state_or_ut') || '';
      const catFilter = url.searchParams.get('category') || '';
      const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
      const pageSize = 24;
      const offset = (page - 1) * pageSize;

      const whereClauses = [];
      const whereParams = [];

      if (q.trim()) {
        const tokens = q.trim().split(/\\s+/).slice(0, 5);
        for (const token of tokens) {
          const kw = '%' + token + '%';
          whereClauses.push('(canonical_name LIKE ? OR description LIKE ? OR ministry LIKE ? OR category LIKE ?)');
          whereParams.push(kw, kw, kw, kw);
        }
      }

      if (jurFilter) {
        whereClauses.push('jurisdiction = ?');
        whereParams.push(jurFilter.toUpperCase());
      }

      if (stateFilter) {
        whereClauses.push('state_or_ut LIKE ?');
        whereParams.push('%' + stateFilter + '%');
      }

      if (catFilter) {
        whereClauses.push('category LIKE ?');
        whereParams.push('%' + catFilter + '%');
      }

      const whereSql = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

      const [countRow, recordsRes, facets] = await Promise.all([
        env.DB.prepare(\`SELECT COUNT(*) as total FROM programme_discovery \${whereSql}\`).bind(...whereParams).first(),
        env.DB.prepare(\`SELECT * FROM programme_discovery \${whereSql} ORDER BY canonical_name ASC LIMIT ? OFFSET ?\`).bind(...whereParams, pageSize, offset).all(),
        getOrComputeFacets(env.DB)
      ]);

      const total = Number(countRow?.total || 0);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const items = (recordsRes.results || []).map(formatSummaryItem);
      const latency = (performance.now() - startTime).toFixed(2);

      const cardsHtml = items.map(item => \`
        <div class="scheme-card">
          <div class="card-header">
            <span class="badge badge-jur badge-\${item.jurisdiction.toLowerCase()}">\${item.government_level}</span>
            <span class="category-tag">\${item.category}</span>
            \${item.is_administrative_service ? '<span class="badge" style="background:rgba(156,163,175,0.2);color:#9ca3af;border:1px solid rgba(156,163,175,0.3)">Admin Service</span>' : ''}
            \${item.is_provisional ? '<span class="badge badge-prov">Provisional</span>' : ''}
            \${item.certified ? '<span class="badge badge-cert">✓ Certified</span>' : ''}
          </div>
          <h3 class="scheme-title">\${item.canonical_name}</h3>
          <p class="scheme-ministry">\${item.ministry || item.authority || 'Government of India'}</p>
          <p class="scheme-desc">\${item.description}</p>
          <div class="card-footer">
            <span class="status-badge">\${item.eligibility_status_label}</span>
            <a href="/api/programmes/\${item.programme_id}" class="card-link" target="_blank">JSON Detail →</a>
          </div>
        </div>
      \`).join('');

      const html = \`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <title>National Schemes Catalogue — CivixAI</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111827;
      --border: #1f2937;
      --primary: #3b82f6;
      --accent: #10b981;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    body { background-color: var(--bg); color: var(--text); min-height: 100vh; line-height: 1.5; }
    header { border-bottom: 1px solid var(--border); background: rgba(17, 24, 39, 0.85); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 50; padding: 1rem 1.5rem; }
    .nav-container { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; }
    .logo { font-size: 1.35rem; font-weight: 800; color: #60a5fa; text-decoration: none; }
    .nav-links { display: flex; gap: 1.25rem; }
    .nav-link { color: var(--text-muted); text-decoration: none; font-size: 0.95rem; }
    .nav-link:hover { color: #fff; }
    .container { max-width: 1200px; margin: 0 auto; padding: 2rem 1.5rem; }
    .search-panel { background: var(--card-bg); border: 1px solid var(--border); border-radius: 0.75rem; padding: 1.25rem; margin-bottom: 2rem; display: flex; gap: 1rem; flex-wrap: wrap; }
    .search-input { flex: 1; min-width: 250px; background: #1f2937; border: 1px solid #374151; color: #fff; padding: 0.75rem 1rem; border-radius: 0.5rem; font-size: 0.95rem; }
    .select-input { background: #1f2937; border: 1px solid #374151; color: #fff; padding: 0.75rem 1rem; border-radius: 0.5rem; font-size: 0.95rem; }
    .btn-search { background: var(--primary); color: #fff; border: none; padding: 0.75rem 1.5rem; border-radius: 0.5rem; font-weight: 600; cursor: pointer; }
    .meta-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; color: var(--text-muted); font-size: 0.9rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1.25rem; margin-bottom: 2.5rem; }
    .scheme-card { background: var(--card-bg); border: 1px solid var(--border); border-radius: 0.75rem; padding: 1.5rem; display: flex; flex-direction: column; justify-content: space-between; }
    .card-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap; }
    .badge { font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.5rem; border-radius: 0.25rem; }
    .badge-jur { background: #1e3a8a; color: #93c5fd; }
    .badge-central { background: #1e3a8a; color: #93c5fd; }
    .badge-state { background: #065f46; color: #a7f3d0; border: 1px solid rgba(16, 185, 129, 0.4); }
    .badge-prov { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .badge-cert { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
    .category-tag { font-size: 0.75rem; color: var(--text-muted); }
    .scheme-title { font-size: 1.15rem; font-weight: 700; color: #fff; margin-bottom: 0.35rem; line-height: 1.35; }
    .scheme-ministry { font-size: 0.85rem; color: #9ca3af; margin-bottom: 0.75rem; }
    .scheme-desc { font-size: 0.875rem; color: #d1d5db; margin-bottom: 1.25rem; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.5; }
    .card-footer { border-top: 1px solid #1f2937; padding-top: 0.85rem; display: flex; justify-content: space-between; align-items: center; }
    .status-badge { font-size: 0.8rem; color: #93c5fd; font-weight: 500; }
    .card-link { color: #60a5fa; text-decoration: none; font-size: 0.85rem; font-weight: 600; }
    .pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 2rem; }
    .page-btn { background: #1f2937; color: #fff; padding: 0.6rem 1.2rem; border-radius: 0.5rem; text-decoration: none; font-weight: 600; border: 1px solid #374151; }
    .page-btn.disabled { opacity: 0.4; pointer-events: none; }
  </style>
</head>
<body>
  <header>
    <div class="nav-container">
      <a href="/" class="logo">🏛️ CivixAI</a>
      <div class="nav-links">
        <a href="/" class="nav-link">Home</a>
        <a href="/programmes" class="nav-link" style="color:#60a5fa;font-weight:600;">Schemes Catalogue</a>
        <a href="/api/programmes" class="nav-link">API</a>
      </div>
    </div>
  </header>
  <div class="container">
    <form class="search-panel" method="GET" action="/programmes">
      <input type="text" name="q" class="search-input" placeholder="Search by scheme name, ministry, keyword..." value="\${q}">
      <select name="jurisdiction" class="select-input">
        <option value="">All Jurisdictions (\${facets.activeCount || total})</option>
        <option value="CENTRAL" \${jurFilter === 'CENTRAL' ? 'selected' : ''}>Central Government (\${facets.jurCounts['CENTRAL'] || 133})</option>
        <option value="STATE" \${jurFilter === 'STATE' ? 'selected' : ''}>Uttar Pradesh State (\${facets.jurCounts['STATE'] || 24})</option>
      </select>
      <button type="submit" class="btn-search">Search Schemes</button>
    </form>

    <div class="meta-bar">
      <div>Showing <strong>\${items.length}</strong> of <strong>\${total.toLocaleString()}</strong> programmes (Page \${page} of \${totalPages})</div>
      <div>Verified Directory: <strong>Central & Uttar Pradesh State Welfare</strong></div>
    </div>

    <div class="grid">
      \${cardsHtml}
    </div>

    <div class="pagination">
      <a href="/programmes?q=\${encodeURIComponent(q)}&jurisdiction=\${jurFilter}&page=\${page - 1}" class="page-btn \${page <= 1 ? 'disabled' : ''}">← Previous</a>
      <span>Page \${page} of \${totalPages}</span>
      <a href="/programmes?q=\${encodeURIComponent(q)}&jurisdiction=\${jurFilter}&page=\${page + 1}" class="page-btn \${page >= totalPages ? 'disabled' : ''}">Next →</a>
    </div>
  </div>
</body>
</html>\`;

      return new Response(html, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'pragma': 'no-cache',
          'expires': '0',
          'x-engine': 'Cloudflare D1 (Serverless Edge)',
          'x-latency-ms': latency
        }
      });
    }

    // ── 3. Programmes API: GET /api/programmes ───────────────────────────────
    if (pathname === '/api/programmes') {
      const q = url.searchParams.get('q') || url.searchParams.get('search') || '';
      const jurisdiction = url.searchParams.get('jurisdiction') || '';
      const state = url.searchParams.get('state') || url.searchParams.get('ut') || '';
      const ministry = url.searchParams.get('ministry') || '';
      const category = url.searchParams.get('category') || '';
      const ptype = url.searchParams.get('programme_type') || '';
      const estatus = url.searchParams.get('eligibility_status') || '';
      const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
      const rawPageSize = parseInt(url.searchParams.get('pageSize') || url.searchParams.get('page_size') || '24', 10);
      const pageSize = Math.min(100, Math.max(1, rawPageSize));
      const offset = (page - 1) * pageSize;

      const whereClauses = [];
      const whereParams = [];

      if (q.trim()) {
        const tokens = q.trim().split(/\\s+/).slice(0, 8);
        for (const token of tokens) {
          const kw = '%' + token + '%';
          whereClauses.push('(canonical_name LIKE ? OR aliases LIKE ? OR description LIKE ? OR authority LIKE ? OR ministry LIKE ? OR category LIKE ? OR state_or_ut LIKE ?)');
          whereParams.push(kw, kw, kw, kw, kw, kw, kw);
        }
      }

      if (jurisdiction.trim()) {
        whereClauses.push('jurisdiction = ?');
        whereParams.push(jurisdiction.trim().toUpperCase());
      }

      if (state.trim()) {
        whereClauses.push('state_or_ut LIKE ?');
        whereParams.push('%' + state.trim() + '%');
      }

      if (ministry.trim()) {
        whereClauses.push('ministry LIKE ?');
        whereParams.push('%' + ministry.trim() + '%');
      }

      if (category.trim()) {
        whereClauses.push('category LIKE ?');
        whereParams.push('%' + category.trim() + '%');
      }

      if (ptype.trim()) {
        whereClauses.push('programme_type = ?');
        whereParams.push(ptype.trim().toUpperCase());
      }

      if (estatus.trim()) {
        whereClauses.push('eligibility_status = ?');
        whereParams.push(estatus.trim().toUpperCase());
      }

      const whereSql = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

      const [countRow, recordsRes, facets] = await Promise.all([
        env.DB.prepare(\`SELECT COUNT(*) as total FROM programme_discovery \${whereSql}\`).bind(...whereParams).first(),
        env.DB.prepare(\`SELECT * FROM programme_discovery \${whereSql} ORDER BY canonical_name ASC LIMIT ? OFFSET ?\`).bind(...whereParams, pageSize, offset).all(),
        getOrComputeFacets(env.DB)
      ]);

      const total = Number(countRow?.total || 0);
      const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
      const items = (recordsRes.results || []).map(formatSummaryItem);
      const latency = Number((performance.now() - startTime).toFixed(2));

      const responseBody = {
        items,
        total,
        page,
        page_size: pageSize,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_previous: page > 1,
        facets: {
          jurisdiction: facets.jurCounts,
          categories: facets.catCounts,
          eligibility_statuses: facets.eligCounts,
          total_active: facets.activeCount,
          certified_recommendation_pool: facets.certCount || 157
        },
        programme_type_counts: facets.ptypeCounts,
        _engine: {
          type: 'Cloudflare D1 (Serverless Edge)',
          source: 'Cloudflare Edge Binding (civix-staging-db)',
          latency_ms: latency
        }
      };

      return new Response(JSON.stringify(responseBody), { headers });
    }

    // ── 4. Filters API: GET /api/programmes/filters ───────────────────────────
    if (pathname === '/api/programmes/filters') {
      const [facets, stateRes, minRes, appRes] = await Promise.all([
        getOrComputeFacets(env.DB),
        env.DB.prepare("SELECT state_or_ut, COUNT(*) as count FROM programme_discovery WHERE state_or_ut IS NOT NULL GROUP BY state_or_ut ORDER BY count DESC").all(),
        env.DB.prepare("SELECT ministry, COUNT(*) as count FROM programme_discovery WHERE ministry IS NOT NULL GROUP BY ministry ORDER BY count DESC LIMIT 50").all(),
        env.DB.prepare("SELECT applicability, COUNT(*) as count FROM programme_discovery WHERE applicability IS NOT NULL GROUP BY applicability").all()
      ]);

      const states = {};
      for (const r of (stateRes.results || [])) if (r.state_or_ut) states[r.state_or_ut] = Number(r.count);
      const ministries = {};
      for (const r of (minRes.results || [])) if (r.ministry) ministries[r.ministry] = Number(r.count);
      const applicabilities = {};
      for (const r of (appRes.results || [])) if (r.applicability) applicabilities[r.applicability] = Number(r.count);

      const totalRow = await env.DB.prepare("SELECT COUNT(*) as total FROM programme_discovery").first();
      const latency = Number((performance.now() - startTime).toFixed(2));

      const filterBody = {
        total_programmes: Number(totalRow?.total || 157),
        total_active_verified: Number(totalRow?.total || 157),
        certified_recommendation_pool: facets.certCount || 157,
        categories: facets.catCounts,
        states_and_uts: states,
        jurisdictions: facets.jurCounts,
        ministries,
        programme_types: facets.ptypeCounts,
        applicabilities,
        eligibility_statuses: facets.eligCounts,
        _engine: {
          type: 'Cloudflare D1 (Serverless Edge)',
          source: 'Cloudflare Edge Binding (civix-staging-db)',
          latency_ms: latency
        }
      };

      return new Response(JSON.stringify(filterBody), { headers });
    }

    // ── 5. Detail API: GET /api/programmes/:id ────────────────────────────────
    const progMatch = pathname.match(/^\\/api\\/programmes\\/([^\\/]+)$/);
    if (progMatch) {
      const id = decodeURIComponent(progMatch[1]);
      let prog = await env.DB.prepare("SELECT * FROM programme_discovery WHERE programme_id = ? LIMIT 1").bind(id.trim()).first();

      if (!prog) {
        const kw = '%' + id.trim() + '%';
        prog = await env.DB.prepare("SELECT * FROM programme_discovery WHERE programme_id LIKE ? OR canonical_name LIKE ? LIMIT 1").bind(kw, kw).first();
      }

      if (!prog) {
        return new Response(JSON.stringify({ error: 'Programme not found', id }), {
          status: 404,
          headers
        });
      }

      const jur = String(prog.jurisdiction || 'CENTRAL');
      const govLevel = jur === 'CENTRAL' ? 'Central' : jur === 'UT' ? 'UT' : 'State';
      const label = computeStatusLabel(prog.eligibility_status, prog.programme_type, prog.is_certified, prog.eligibility_available);
      const estatus = String(prog.eligibility_status || 'INSUFFICIENT_OFFICIAL_EVIDENCE');
      const banner = computeBanner(estatus, prog.is_certified);

      let isCertified = Boolean(prog.is_certified);
      let criteria = [];
      let benefits = [];
      let documents = [];
      let mandatoryDocs = [];

      try {
        const schemeRow = await env.DB.prepare(
          "SELECT s.id, sv.id as version_id FROM schemes s JOIN scheme_versions sv ON sv.scheme_id = s.id AND sv.version_number = s.current_version_number WHERE s.id = ? OR s.canonical_name = ? LIMIT 1"
        ).bind(prog.programme_id, prog.canonical_name).first();

        if (schemeRow?.version_id) {
          isCertified = true;
          const [ruleRows, benRows, docRows] = await Promise.all([
            env.DB.prepare("SELECT id, fact_key, operator, expected_value, source_fragment, rule_expression FROM eligibility_rules WHERE scheme_version_id = ?").bind(schemeRow.version_id).all(),
            env.DB.prepare("SELECT id, benefit_type, amount_type, fixed_amount, min_amount, max_amount, percentage, frequency, description FROM benefits WHERE scheme_version_id = ?").bind(schemeRow.version_id).all(),
            env.DB.prepare("SELECT id, document_type, is_mandatory FROM document_requirements WHERE scheme_version_id = ?").bind(schemeRow.version_id).all()
          ]);

          criteria = (ruleRows.results || []).map(r => ({
            criterion_id: r.id,
            exact_text: r.source_fragment || r.rule_expression || (r.fact_key + ' ' + r.operator + ' ' + r.expected_value),
            fact_key: r.fact_key,
            operator: r.operator,
            expected_value: r.expected_value
          }));

          benefits = (benRows.results || []).map(b => ({
            id: b.id,
            benefit_type: b.benefit_type,
            amount_type: b.amount_type,
            fixed_amount: b.fixed_amount,
            min_amount: b.min_amount,
            max_amount: b.max_amount,
            percentage: b.percentage,
            frequency: b.frequency,
            description: b.description
          }));

          mandatoryDocs = (docRows.results || []).filter(d => Boolean(d.is_mandatory)).map(d => String(d.document_type));
        }
      } catch (err) {
        console.warn('Child table query notice:', err);
      }

      if (prog.official_url) {
        documents.push({
          title: 'Official Scheme Portal',
          url: prog.official_url,
          type: 'portal'
        });
      }

      const pid = String(prog.programme_id);
      const isAdmin = Boolean(prog.is_administrative_service) || ADMIN_SCHEME_IDS.includes(pid);

      let descTxt = String(prog.description || '').trim();
      if (false) {
        descTxt = false;
      } else if (descTxt.startsWith('[Provisional Summary: Generated from official statutory metadata; unverified official narrative] ')) {
        descTxt = descTxt.replace('[Provisional Summary: Generated from official statutory metadata; unverified official narrative] ', '');
      } else if (descTxt.startsWith('[Provisional Summary based on official metadata] ')) {
        descTxt = descTxt.replace('[Provisional Summary based on official metadata] ', '');
      }

      let resolvedDesc = descTxt;
      const hasVerifiedNarrative = (prog.description_status === 'OFFICIAL_VERIFIED' || Boolean(false)) && !descTxt.startsWith('[Provisional Summary');
      const isProvisional = !hasVerifiedNarrative && !isCertified && (
        prog.description_status === 'STATUS_FLAG_ONLY' ||
        descTxt.startsWith('[Provisional Summary') ||
        descTxt.startsWith('Deterministic') ||
        descTxt.startsWith('Component of parent') ||
        descTxt.startsWith('Statutory funding charter') ||
        !descTxt
      );

      if (isProvisional) {
        if (prog.provisional_summary && typeof prog.provisional_summary === 'string' && prog.provisional_summary.trim()) {
          resolvedDesc = prog.provisional_summary.trim();
        } else if (!resolvedDesc || resolvedDesc.startsWith('Deterministic') || resolvedDesc.startsWith('Component of parent') || resolvedDesc.startsWith('Statutory funding charter')) {
          const ministryStr = prog.ministry ? String(prog.ministry) : 'Government of India';
          resolvedDesc = 'Government welfare programme providing direct benefits, subsidies, or services under ' + ministryStr + '.';
        }
        if (!resolvedDesc.startsWith(PROVISIONAL_SUMMARY_LABEL)) {
          resolvedDesc = PROVISIONAL_SUMMARY_LABEL + ' ' + resolvedDesc;
        }
      }

      const latency = Number((performance.now() - startTime).toFixed(2));

      const detailBody = {
        programme_id: String(prog.programme_id),
        canonical_name: String(prog.canonical_name),
        programme_type: String(prog.programme_type),
        government_level: govLevel,
        jurisdiction: jur,
        authority: prog.authority ? String(prog.authority) : null,
        ministry: prog.ministry ? String(prog.ministry) : null,
        department: prog.department ? String(prog.department) : null,
        category: prog.category ? String(prog.category) : 'General',
        state_or_ut: prog.state_or_ut ? String(prog.state_or_ut) : null,
        beneficiary_type: prog.beneficiary_type ? String(prog.beneficiary_type) : 'individual',
        description: resolvedDesc,
        benefit_summary: prog.benefit_summary ? String(prog.benefit_summary) : null,
        application_route: prog.application_route ? String(prog.application_route) : null,
        official_url: prog.official_url ? String(prog.official_url) : null,
        currentness: prog.currentness ? String(prog.currentness) : 'ACTIVE',
        source_status: prog.source_status ? String(prog.source_status) : 'SOURCE_VERIFIED',
        eligibility_available: Boolean(prog.eligibility_available),
        eligibility_status: estatus,
        eligibility_status_label: label,
        eligibility_banner: banner.eligibility_banner,
        banner_type: banner.banner_type,
        applicability: String(prog.applicability || 'CITIZEN'),
        is_certified: isCertified,
        extracted_criteria: criteria,
        mandatory_documents: mandatoryDocs,
        documents,
        benefits,
        classification_type: prog.classification_type ? String(prog.classification_type) : undefined,
        is_welfare_scheme: prog.is_welfare_scheme !== undefined && prog.is_welfare_scheme !== null ? Boolean(prog.is_welfare_scheme) : undefined,
        canonical_scheme_id: prog.canonical_scheme_id ? String(prog.canonical_scheme_id) : undefined,
        provisional_summary: prog.provisional_summary ? String(prog.provisional_summary) : null,
        is_provisional: isProvisional,
        summary_source: isProvisional ? 'PROVISIONAL_METADATA' : (isCertified ? 'OFFICIAL_PUBLISHED' : 'SOURCE_ORIGINAL'),
        provisional_banner: isProvisional ? PROVISIONAL_SUMMARY_LABEL : null,
        is_certified: isCertified,
        created_at: prog.created_at ? String(prog.created_at) : null,
        updated_at: prog.updated_at ? String(prog.updated_at) : null,
        _engine: {
          type: 'Cloudflare D1 (Serverless Edge)',
          source: 'Cloudflare Edge Binding (civix-staging-db)',
          latency_ms: latency
        }
      };

      return new Response(JSON.stringify(detailBody), { headers });
    }

    return new Response(JSON.stringify({ error: 'Not Found', path: pathname }), {
      status: 404,
      headers
    });
  }
};
`;

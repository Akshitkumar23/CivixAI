const BASE_URL = 'https://civix-ai-staging.civix-ai.workers.dev';

async function fetchUrl(path) {
  const res = await fetch(BASE_URL + path, {
    headers: {
      'User-Agent': 'CivixAI-Live-Audit/1.0',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  });
  const body = await res.text();
  return {
    statusCode: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body
  };
}

async function runAudit() {
  console.log('====================================================');
  console.log('CIVIXAI LIVE STAGING DEPLOYMENT AUDIT');
  console.log('Target:', BASE_URL);
  console.log('Timestamp:', new Date().toISOString());
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Root Landing Page
  console.log('--- 1. Testing GET / (Landing Page) ---');
  const root = await fetchUrl('/');
  assert(root.statusCode === 200, 'HTTP status is 200');
  assert(root.body.includes('<title>CivixAI — Voice-First Civic Benefits Discovery (सरकारी योजना एवं लाभ खोज)</title>'), 'Title is citizen-first');
  assert(root.body.includes('सरकारी मदद ढूंढना अब आसान है'), 'H1 is Hindi citizen heading');
  assert(root.body.includes('Wispr Flow Voice Discovery (बोलकर योजना खोजें)'), 'Wispr Flow guide is displayed');
  assert(root.body.includes('Active Verified Schemes') && root.body.includes('157'), 'Stats display 157 Active Schemes');
  assert(root.body.includes('Central Schemes') && root.body.includes('133'), 'Stats display 133 Central Schemes');
  assert(root.body.includes('Uttar Pradesh Schemes') && root.body.includes('24'), 'Stats display 24 UP Schemes');
  assert(!root.body.includes('Phase 12 Staging Edge Verification'), 'Phase 12 label is NOT present');
  assert(!root.body.includes('Sovereign Public Welfare & Schemes Intelligence'), 'Sovereign label is NOT present');

  // 2. Filters API
  console.log('\n--- 2. Testing GET /api/programmes/filters ---');
  const filtersRes = await fetchUrl('/api/programmes/filters');
  assert(filtersRes.statusCode === 200, 'Filters HTTP status is 200');
  const filters = JSON.parse(filtersRes.body);
  assert(filters.total_programmes === 157, `Total programmes is 157 (got ${filters.total_programmes})`);
  assert(filters.jurisdictions?.CENTRAL === 133, `Central jurisdiction is 133 (got ${filters.jurisdictions?.CENTRAL})`);
  assert(filters.jurisdictions?.STATE === 24, `State jurisdiction is 24 (got ${filters.jurisdictions?.STATE})`);
  assert(filters.states_and_uts?.['Uttar Pradesh'] === 24, `UP state count is 24 (got ${filters.states_and_uts?.['Uttar Pradesh']})`);
  assert(Object.keys(filters.states_and_uts || {}).length === 1, 'Only Uttar Pradesh in states_and_uts');
  assert(filters.certified_recommendation_pool === 157, `Certified recommendation pool is 157 (got ${filters.certified_recommendation_pool})`);

  // 3. Programmes Catalogue Page
  console.log('\n--- 3. Testing GET /programmes ---');
  const progPage = await fetchUrl('/programmes');
  assert(progPage.statusCode === 200, 'Programmes page HTTP status is 200');
  assert(progPage.body.includes('157 programmes') || progPage.body.includes('157'), 'Programmes page references 157 total');
  assert(!progPage.body.includes('<span class="badge badge-prov">'), 'Zero provisional badge elements rendered in catalogue');
  assert(progPage.body.includes('badge-cert'), 'Certified badges rendered');

  // 4. Programmes API Paginated
  console.log('\n--- 4. Testing GET /api/programmes?page=1&pageSize=10 ---');
  const progApiRes = await fetchUrl('/api/programmes?page=1&pageSize=10');
  assert(progApiRes.statusCode === 200, 'Programmes API HTTP status is 200');
  const progApi = JSON.parse(progApiRes.body);
  assert(progApi.total === 157, `API total is 157 (got ${progApi.total})`);
  assert(progApi.items.length === 10, `API returned page size 10 (got ${progApi.items.length})`);
  assert(progApi.total_pages === 16, `Total pages is 16 (got ${progApi.total_pages})`);

  // 5. Central Scheme Detail: PM-KISAN
  console.log('\n--- 5. Testing Central Scheme Detail: PM-KISAN ---');
  const pmKisanRes = await fetchUrl('/api/programmes/pm_kisan');
  assert(pmKisanRes.statusCode === 200, 'PM-KISAN HTTP status is 200');
  const pmKisan = JSON.parse(pmKisanRes.body);
  assert(pmKisan.canonical_name?.includes('PM Kisan') || pmKisan.canonical_name?.includes('PM-KISAN'), 'PM-KISAN name verified');
  assert(pmKisan.jurisdiction === 'CENTRAL', 'PM-KISAN is CENTRAL');
  assert(pmKisan.is_certified === true, 'PM-KISAN is certified');
  assert(pmKisan.extracted_criteria?.length > 0, `PM-KISAN has ${pmKisan.extracted_criteria?.length} extracted criteria`);
  assert(pmKisan.benefits?.length > 0, `PM-KISAN has ${pmKisan.benefits?.length} benefits`);

  // 6. UP Scheme Detail: Kanya Sumangala Yojana
  console.log('\n--- 6. Testing UP Scheme Detail: Mukhyamantri Kanya Sumangala Yojana ---');
  const kanyaRes = await fetchUrl('/api/programmes/myscheme_ksy');
  assert(kanyaRes.statusCode === 200, 'Kanya Sumangala HTTP status is 200');
  const kanya = JSON.parse(kanyaRes.body);
  assert(kanya.state_or_ut === 'Uttar Pradesh', 'Kanya Sumangala state is Uttar Pradesh');
  assert(kanya.is_certified === true, 'Kanya Sumangala is certified');
  const fixedAmt = kanya.benefits?.[0]?.fixed_amount || kanya.benefits?.[0]?.max_amount;
  assert(fixedAmt === 25000 || kanya.benefit_summary?.includes('25,000'), 'Kanya Sumangala benefit is ₹25,000');

  // 7. UP Scheme Detail: Samuhik Vivah Yojana
  console.log('\n--- 7. Testing UP Scheme Detail: Samuhik Vivah Yojana ---');
  const msvyRes = await fetchUrl('/api/programmes/myscheme_msvy');
  assert(msvyRes.statusCode === 200, 'Samuhik Vivah HTTP status is 200');
  const msvy = JSON.parse(msvyRes.body);
  assert(msvy.state_or_ut === 'Uttar Pradesh', 'Samuhik Vivah state is Uttar Pradesh');
  assert(msvy.is_certified === true, 'Samuhik Vivah is certified');
  const msvyAmt = msvy.benefits?.[0]?.fixed_amount || msvy.benefits?.[0]?.max_amount;
  assert(msvyAmt === 101000 || msvy.benefit_summary?.includes('1,01,000'), 'Samuhik Vivah benefit is ₹1,01,000');

  // 8. UP Scheme Detail: Shadi Anudan Yojana
  console.log('\n--- 8. Testing UP Scheme Detail: Shadi Anudan Yojana ---');
  const shadiRes = await fetchUrl('/api/programmes/state_up_uttar_pradesh_shadi_anudan_yojan');
  assert(shadiRes.statusCode === 200, 'Shadi Anudan HTTP status is 200');
  const shadi = JSON.parse(shadiRes.body);
  assert(shadi.state_or_ut === 'Uttar Pradesh', 'Shadi Anudan state is Uttar Pradesh');
  assert(shadi.is_certified === true, 'Shadi Anudan is certified');
  const shadiAmt = shadi.benefits?.[0]?.fixed_amount || shadi.benefits?.[0]?.max_amount;
  assert(shadiAmt === 20000 || shadi.benefit_summary?.includes('20,000'), 'Shadi Anudan benefit is ₹20,000');

  console.log('\n====================================================');
  console.log(`AUDIT COMPLETE: ${passed} passed, ${failed} failed`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAudit().catch(err => {
  console.error('Audit execution error:', err);
  process.exit(1);
});

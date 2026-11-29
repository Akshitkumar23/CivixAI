const BASE_URL = 'https://civix-ai-staging.civix-ai.workers.dev';

async function auditLive() {
  console.log('=== CIVIXAI LIVE STAGING ADVERSARIAL ACCEPTANCE AUDIT ===\n');
  const failures = [];

  // 1. Root Landing Page: GET /
  console.log('1. Auditing GET / ...');
  const homeRes = await fetch(`${BASE_URL}/`);
  const homeHtml = await homeRes.text();

  if (homeHtml.includes('5742') || homeHtml.includes('5,742')) {
    failures.push('Root page still contains 5742/5,742');
  }
  if (homeHtml.includes('3895') || homeHtml.includes('3,895')) {
    failures.push('Root page still contains 3895/3,895');
  }
  if (homeHtml.includes('1847') || homeHtml.includes('1,847')) {
    failures.push('Root page still contains 1847/1,847');
  }
  if (!homeHtml.includes('Active Verified Schemes')) {
    failures.push('Root page missing "Active Verified Schemes"');
  }
  if (!homeHtml.includes('State Schemes (0 Ingested)')) {
    failures.push('Root page missing "State Schemes (0 Ingested)"');
  }
  if (!homeHtml.includes('135') || !homeHtml.includes('Certified Rules Modules')) {
    failures.push('Root page missing 135 Certified Rules Modules');
  }
  console.log('   - 5742 present:', homeHtml.includes('5742') || homeHtml.includes('5,742'));
  console.log('   - 3895 present:', homeHtml.includes('3895') || homeHtml.includes('3,895'));
  console.log('   - 1847 present:', homeHtml.includes('1847') || homeHtml.includes('1,847'));
  console.log('   - Active Verified Schemes label:', homeHtml.includes('Active Verified Schemes'));
  console.log('   - State Schemes (0 Ingested) label:', homeHtml.includes('State Schemes (0 Ingested)'));
  console.log('   - 135 Certified Modules label:', homeHtml.includes('Certified Rules Modules') && homeHtml.includes('135'));

  // 2. Filters API: GET /api/programmes/filters
  console.log('\n2. Auditing GET /api/programmes/filters ...');
  const filterRes = await fetch(`${BASE_URL}/api/programmes/filters`);
  const filterJson = await filterRes.json();
  console.log('   - total_programmes:', filterJson.total_programmes);
  console.log('   - jurisdictions:', JSON.stringify(filterJson.jurisdictions));
  console.log('   - states_and_uts:', JSON.stringify(filterJson.states_and_uts));
  console.log('   - certified_recommendation_pool:', filterJson.certified_recommendation_pool);

  if (filterJson.total_programmes !== 133) {
    failures.push(`Filter API total_programmes is ${filterJson.total_programmes}, expected 133`);
  }
  if (filterJson.jurisdictions?.CENTRAL !== 133 || filterJson.jurisdictions?.STATE || filterJson.jurisdictions?.UT) {
    failures.push(`Filter API jurisdictions mismatch: ${JSON.stringify(filterJson.jurisdictions)}`);
  }
  if (Object.keys(filterJson.states_and_uts || {}).length !== 0) {
    failures.push(`Filter API states_and_uts should be empty, got ${JSON.stringify(filterJson.states_and_uts)}`);
  }

  // 3. Programmes Catalogue Across All Pages
  console.log('\n3. Auditing GET /programmes across all pages ...');
  let totalCards = 0;
  let totalCertified = 0;
  let totalAdmin = 0;
  let totalProvisional = 0;

  for (let page = 1; page <= 6; page++) {
    const pageRes = await fetch(`${BASE_URL}/programmes?page=${page}`);
    const pageHtml = await pageRes.text();
    const cards = (pageHtml.match(/class="scheme-card"/g) || []).length;
    const certs = (pageHtml.match(/badge-cert/g) || []).length;
    const admins = (pageHtml.match(/badge-admin/g) || []).length;
    const provs = (pageHtml.match(/badge-prov/g) || []).length;

    totalCards += cards;
    totalCertified += certs;
    totalAdmin += admins;
    totalProvisional += provs;
    console.log(`   - Page ${page}: ${cards} cards, ${certs} certified, ${admins} admin, ${provs} provisional`);
  }

  console.log(`\n   Catalogue Totals Across 6 Pages:`);
  console.log(`   - Total Cards Rendered: ${totalCards} (Expected: 133)`);
  console.log(`   - Total Certified Badges: ${totalCertified} (Expected: 133)`);
  console.log(`   - Total Admin Badges: ${totalAdmin} (Expected: 5)`);
  console.log(`   - Total Provisional Badges: ${totalProvisional} (Expected: 0)`);

  if (totalCards !== 133) {
    failures.push(`Total cards rendered across pages is ${totalCards}, expected 133`);
  }
  if (totalCertified !== 133) {
    failures.push(`Total certified badges across pages is ${totalCertified}, expected 133`);
  }
  if (totalAdmin !== 5) {
    failures.push(`Total admin badges across pages is ${totalAdmin}, expected 5`);
  }
  if (totalProvisional > 0) {
    failures.push(`Found ${totalProvisional} provisional badges, expected 0`);
  }

  // 4. Detail API: Ayushman Bharat
  console.log('\n4. Auditing GET /api/programmes/ayushman_bharat_v2 ...');
  const abRes = await fetch(`${BASE_URL}/api/programmes/ayushman_bharat_v2`);
  const abJson = await abRes.json();
  console.log('   - is_certified:', abJson.is_certified);
  console.log('   - is_provisional:', abJson.is_provisional);
  console.log('   - provisional_banner:', abJson.provisional_banner);
  console.log('   - description sample:', (abJson.description || '').slice(0, 80));

  if (abJson.is_provisional !== false) {
    failures.push(`Ayushman Bharat is_provisional is ${abJson.is_provisional}, expected false`);
  }
  if (abJson.provisional_banner !== null) {
    failures.push(`Ayushman Bharat provisional_banner is ${abJson.provisional_banner}, expected null`);
  }
  if ((abJson.description || '').startsWith('[Provisional Summary')) {
    failures.push(`Ayushman Bharat description starts with Provisional Summary`);
  }

  // 5. Detail API: PM-KISAN
  console.log('\n5. Auditing GET /api/programmes/pm_kisan ...');
  const pkRes = await fetch(`${BASE_URL}/api/programmes/pm_kisan`);
  const pkJson = await pkRes.json();
  console.log('   - PM-KISAN is_certified:', pkJson.is_certified);
  console.log('   - PM-KISAN is_provisional:', pkJson.is_provisional);
  console.log('   - PM-KISAN description sample:', (pkJson.description || '').slice(0, 80));

  if (pkJson.is_provisional !== false) {
    failures.push(`PM-KISAN is_provisional is ${pkJson.is_provisional}, expected false`);
  }

  // 6. Administrative Service Scheme Detail: Census & NPR
  console.log('\n6. Auditing GET /api/programmes/dbtbharat_central_schemes_census_of_india_2021_and_updation_of_national_population_reg ...');
  const censusRes = await fetch(`${BASE_URL}/api/programmes/dbtbharat_central_schemes_census_of_india_2021_and_updation_of_national_population_reg`);
  const censusJson = await censusRes.json();
  console.log('   - is_administrative_service:', censusJson.is_administrative_service);
  console.log('   - is_welfare_scheme:', censusJson.is_welfare_scheme);

  if (censusJson.is_administrative_service !== true) {
    failures.push(`Census scheme is_administrative_service is ${censusJson.is_administrative_service}, expected true`);
  }
  if (censusJson.is_welfare_scheme !== false) {
    failures.push(`Census scheme is_welfare_scheme is ${censusJson.is_welfare_scheme}, expected false`);
  }

  console.log('\n================ AUDIT SUMMARY ================');
  if (failures.length === 0) {
    console.log('>>> 100% SUCCESS: ALL 6 EDGE AUDIT CRITERIA FULLY VERIFIED ON LIVE CLOUDFLARE STAGING! <<<');
  } else {
    console.error(`>>> AUDIT FAILED with ${failures.length} issues:`);
    failures.forEach(f => console.error('  - ' + f));
    process.exit(1);
  }
}

auditLive().catch(err => {
  console.error('Audit threw unhandled error:', err);
  process.exit(1);
});

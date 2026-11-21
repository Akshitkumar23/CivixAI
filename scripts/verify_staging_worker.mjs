/**
 * Live HTTP Verification Suite for Cloudflare Staging Worker
 * Worker URL: https://civix-ai-staging.civix-ai.workers.dev
 */

const BASE_URL = 'https://civix-ai-staging.civix-ai.workers.dev';

async function runTests() {
  console.log(`Starting Live Staging Worker Verification on: ${BASE_URL}\n`);
  const results = [];

  // Helper for fetch
  async function testEndpoint(name, path, validator) {
    const start = performance.now();
    try {
      const res = await fetch(`${BASE_URL}${path}`);
      const duration = (performance.now() - start).toFixed(2);
      const contentType = res.headers.get('content-type') || '';
      let body;
      if (contentType.includes('application/json')) {
        body = await res.json();
      } else {
        body = await res.text();
      }
      
      const validation = validator(res.status, res.headers, body);
      const passed = validation.passed;
      
      const logEntry = {
        name,
        path,
        status: res.status,
        durationMs: duration,
        engine: res.headers.get('x-engine'),
        databaseId: res.headers.get('x-database-id'),
        passed,
        details: validation.details
      };
      results.push(logEntry);
      
      console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name} (${res.status}) - ${duration}ms`);
      if (validation.details) {
        console.log(`       Evidence: ${JSON.stringify(validation.details)}`);
      }
    } catch (err) {
      console.error(`[FAIL] ${name} threw error:`, err.message);
      results.push({ name, path, passed: false, error: err.message });
    }
  }

  // 1. Root Landing Page
  await testEndpoint('1. Root Landing Page', '/', (status, headers, body) => {
    const passed = status === 200 &&
      typeof body === 'string' &&
      body.includes('CivixAI') &&
      body.includes('5,742') &&
      body.includes('Cloudflare D1');
    return {
      passed,
      details: {
        containsCivixAI: body.includes('CivixAI'),
        containsTotal5742: body.includes('5,742'),
        containsD1Telemetry: body.includes('civix-staging-db (c4cacfb5)')
      }
    };
  });

  // 2. Programmes HTML Catalogue
  await testEndpoint('2. Programmes HTML Catalogue', '/programmes?pageSize=24', (status, headers, body) => {
    const passed = status === 200 &&
      typeof body === 'string' &&
      body.includes('National Schemes Catalogue') &&
      body.includes('scheme-card');
    return {
      passed,
      details: {
        containsTitle: body.includes('National Schemes Catalogue'),
        containsCards: body.includes('scheme-card'),
        htmlLength: body.length
      }
    };
  });

  // 3. Programmes JSON API
  await testEndpoint('3. Programmes API Listing', '/api/programmes?pageSize=5', (status, headers, body) => {
    const passed = status === 200 &&
      body.total === 5742 &&
      Array.isArray(body.items) &&
      body.items.length === 5 &&
      body.items[0].programme_id &&
      body._engine.type.includes('Cloudflare D1');
    return {
      passed,
      details: {
        total: body.total,
        pageSize: body.page_size,
        itemsCount: body.items?.length,
        firstScheme: body.items?.[0]?.canonical_name,
        engine: body._engine
      }
    };
  });

  // 4. Filters API
  await testEndpoint('4. Programmes Filters API', '/api/programmes/filters', (status, headers, body) => {
    const passed = status === 200 &&
      body.total_programmes === 5742 &&
      body.jurisdictions?.CENTRAL > 0 &&
      body.states_and_uts &&
      body._engine.type.includes('Cloudflare D1');
    return {
      passed,
      details: {
        total_programmes: body.total_programmes,
        central_schemes: body.jurisdictions?.CENTRAL,
        state_schemes: body.jurisdictions?.STATE,
        categoriesCount: Object.keys(body.categories || {}).length,
        statesCount: Object.keys(body.states_and_uts || {}).length
      }
    };
  });

  // 5. Detail API - Certified Scheme (e.g. Atal Pension Yojana or PM Kisan)
  await testEndpoint('5. Programme Detail (Central Certified)', '/api/programmes/dbtbharat_central_schemes_atal_pension_yojana', (status, headers, body) => {
    const passed = status === 200 &&
      body.programme_id === 'dbtbharat_central_schemes_atal_pension_yojana' &&
      body.canonical_name.includes('Atal Pension Yojana') &&
      body.jurisdiction === 'CENTRAL';
    return {
      passed,
      details: {
        id: body.programme_id,
        name: body.canonical_name,
        jurisdiction: body.jurisdiction,
        eligibility_status: body.eligibility_status,
        eligibility_banner: body.eligibility_banner,
        benefitsCount: body.benefits?.length,
        criteriaCount: body.extracted_criteria?.length
      }
    };
  });

  // 6. Detail API - Search / Fallback Matching (e.g. PM Kisan)
  await testEndpoint('6. Programme Detail (PM Kisan Search)', '/api/programmes/pm_kisan', (status, headers, body) => {
    const passed = status === 200 &&
      body.canonical_name &&
      body.programme_id;
    return {
      passed,
      details: {
        id: body.programme_id,
        name: body.canonical_name,
        is_certified: body.is_certified,
        eligibility_status: body.eligibility_status
      }
    };
  });

  // 7. Non-existent Scheme 404 Verification
  await testEndpoint('7. Non-existent Scheme (Hostile 404 Check)', '/api/programmes/completely_non_existent_scheme_99999', (status, headers, body) => {
    const passed = status === 404 && body.error === 'Programme not found';
    return {
      passed,
      details: {
        status,
        error: body.error
      }
    };
  });

  console.log('\n───────────────────────────────────────────────────');
  const allPassed = results.every(r => r.passed);
  console.log(`OVERALL STATUS: ${allPassed ? 'ALL TESTS PASSED (7/7)' : 'FAILURES DETECTED'}`);
  console.log('───────────────────────────────────────────────────');
  
  return { results, allPassed };
}

runTests().then(({ results, allPassed }) => {
  if (!allPassed) process.exit(1);
});

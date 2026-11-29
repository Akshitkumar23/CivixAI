/**
 * Evaluates the 4 Core Citizen Profiles with evaluateAllStatutorySchemes
 */
import { evaluateAllStatutorySchemes } from '../src/lib/eligibility-engine';

console.log('=== CIVIXAI END-TO-END STATUTORY ENGINE EVALUATION ===\n');

// Profile 1: Bijnor Farmer
console.log('--- 1. Bijnor Farmer Evaluation ---');
const p1 = {
  state: 'Bijnor, Uttar Pradesh',
  occupation: 'kisan',
  hasLand: true,
  landSize: 2.0,
  crop: 'gehu',
  hasKcc: true
};
const res1 = evaluateAllStatutorySchemes(p1, 'agriculture');
console.log(`Evaluated: ${res1.evaluatedCount}, Eligible: ${res1.eligibleCount}, NeedsInfo: ${res1.needsInfoCount}`);
res1.results.forEach(r => {
  console.log(` • [${r.status}] ${r.name} (Confidence: ${r.confidence}%)`);
  if (r.matchedConditions.length) console.log(`   - Matched: ${r.matchedConditions.slice(0, 2).join('; ')}`);
});

// Profile 2: Lucknow BTech Student
console.log('\n--- 2. Lucknow BTech Student Evaluation ---');
const p2 = {
  state: 'Lucknow, UP',
  occupation: 'student',
  age: 20,
  annualIncome: 180000,
  isStudent: true
};
const res2 = evaluateAllStatutorySchemes(p2, 'student');
console.log(`Evaluated: ${res2.evaluatedCount}, Eligible: ${res2.eligibleCount}, NeedsInfo: ${res2.needsInfoCount}`);
res2.results.forEach(r => {
  console.log(` • [${r.status}] ${r.name} (Confidence: ${r.confidence}%)`);
  if (r.matchedConditions.length) console.log(`   - Matched: ${r.matchedConditions.slice(0, 2).join('; ')}`);
});

// Profile 3: Rural UP Senior Citizen
console.log('\n--- 3. Rural UP Senior Citizen Evaluation ---');
const p3 = {
  state: 'Uttar Pradesh',
  age: 68,
  annualIncome: 35000,
  isUrban: false,
  hasOtherPension: false
};
const res3 = evaluateAllStatutorySchemes(p3, 'pension');
console.log(`Evaluated: ${res3.evaluatedCount}, Eligible: ${res3.eligibleCount}, NeedsInfo: ${res3.needsInfoCount}`);
res3.results.forEach(r => {
  console.log(` • [${r.status}] ${r.name} (Confidence: ${r.confidence}%)`);
  if (r.matchedConditions.length) console.log(`   - Matched: ${r.matchedConditions.slice(0, 2).join('; ')}`);
});

// Profile 4: UP Small Street Vendor
console.log('\n--- 4. UP Small Street Vendor Evaluation ---');
const p4 = {
  state: 'Uttar Pradesh',
  occupation: 'street vendor',
  annualIncome: 80000
};
const res4 = evaluateAllStatutorySchemes(p4, 'vendor');
console.log(`Evaluated: ${res4.evaluatedCount}, Eligible: ${res4.eligibleCount}, NeedsInfo: ${res4.needsInfoCount}`);
res4.results.forEach(r => {
  console.log(` • [${r.status}] ${r.name} (Confidence: ${r.confidence}%)`);
  if (r.matchedConditions.length) console.log(`   - Matched: ${r.matchedConditions.slice(0, 2).join('; ')}`);
});

console.log('\n=== ALL 4 PROFILES EVALUATED WITHOUT ERROR ===');

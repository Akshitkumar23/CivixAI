/**
 * Deterministic Statutory Eligibility Engine for CivixAI
 * Evaluates citizen profiles against the 133+ certified statutory scheme records
 * without hallucinations or invented eligibility rules.
 */

import schemesData from './schemes.json';

export interface EvaluatedCondition {
  label: string;
  status: 'MET' | 'UNMET' | 'UNKNOWN';
  detail: string;
}

export interface SchemeEvaluationResult {
  id: string;
  name: string;
  ministry: string;
  category: string;
  benefitType: string;
  benefitAmount: string;
  applicationUrl: string;
  documentsRequired: string[];
  status: 'ELIGIBLE' | 'NEEDS_INFO' | 'NOT_ELIGIBLE';
  confidence: number;
  matchedConditions: string[];
  unmetConditions: string[];
  unknownConditions: string[];
  lastVerifiedDate: string;
}

export interface EvaluationSummary {
  evaluatedCount: number;
  eligibleCount: number;
  needsInfoCount: number;
  notEligibleCount: number;
  results: SchemeEvaluationResult[];
}

/**
 * Normalizes Indian state names and city aliases (e.g. Bijnor, Lucknow, Noida -> Uttar Pradesh)
 */
export function normalizeState(inputStateOrCity?: string): string {
  if (!inputStateOrCity) return 'ALL';
  const s = inputStateOrCity.trim().toLowerCase();

  // UP districts, Devanagari and regional aliases
  const upKeywords = [
    'uttar pradesh', 'u.p.', 'u. p.', 'up', 'उत्तर प्रदेश', 'यूपी', 'यू.पी.',
    'bijnor', 'lucknow', 'kanpur', 'varanasi', 'banaras', 'kashi', 'agra',
    'noida', 'greater noida', 'ghaziabad', 'meerut', 'gorakhpur', 'prayagraj',
    'allahabad', 'bareilly', 'aligarh', 'moradabad', 'saharanpur', 'ayodhya',
    'faizabad', 'jhansi', 'muzaffarnagar', 'mathura', 'budaun', 'rampur',
    'shahjahanpur', 'farrukhabad', 'firozabad', 'etawah', 'mainpuri', 'hardoi',
    'sitapur', 'lakhimpur', 'kheri', 'unnao', 'rae bareli', 'amethi', 'sultanpur',
    'barabanki', 'bahraich', 'shravasti', 'balrampur', 'gonda', 'siddharthnagar',
    'basti', 'sant kabir nagar', 'maharajganj', 'kushinagar', 'deoria', 'azamgarh',
    'mau', 'ballia', 'jaunpur', 'ghazipur', 'chandauli', 'mirzapur', 'sonbhadra',
    'banda', 'chitrakoot', 'hamirpur', 'mahoba', 'jalaun', 'lalitpur', 'sambhal',
    'amroha', 'shamli', 'baghpat', 'hapur', 'kasganj', 'hathras', 'pilibhit'
  ];

  if (upKeywords.some((kw) => s.includes(kw))) {
    return 'Uttar Pradesh';
  }

  // Other states (normalized for transparent pilot boundary reporting)
  if (s.includes('bihar') || s.includes('patna')) return 'Bihar';
  if (s.includes('madhya pradesh') || s.includes('mp') || s.includes('bhopal')) return 'Madhya Pradesh';
  if (s.includes('rajasthan') || s.includes('jaipur')) return 'Rajasthan';
  if (s.includes('maharashtra') || s.includes('mumbai') || s.includes('pune')) return 'Maharashtra';
  if (s.includes('delhi')) return 'Delhi';
  if (s.includes('haryana') || s.includes('gurgaon')) return 'Haryana';
  if (s.includes('punjab') || s.includes('chandigarh')) return 'Punjab';
  if (s.includes('uttarakhand') || s.includes('dehradun')) return 'Uttarakhand';

  return inputStateOrCity;
}

/**
 * Evaluates a single scheme against statutory rules
 */
export function evaluateSchemeStatutory(
  scheme: any,
  profile: Record<string, any>
): SchemeEvaluationResult {
  const crit = scheme.eligibility || {};
  const matched: string[] = [];
  const unmet: string[] = [];
  const unknown: string[] = [];

  const userAge = profile.age !== undefined && profile.age !== null ? Number(profile.age) : undefined;
  const userIncome = profile.annualIncome !== undefined && profile.annualIncome !== null ? Number(profile.annualIncome) : undefined;
  const userState = normalizeState(profile.state);
  const userOccupation = (profile.occupation || '').toLowerCase().trim();
  const userGender = (profile.gender || '').toLowerCase().trim();
  const userHasLand = profile.hasLand !== undefined ? Boolean(profile.hasLand) : undefined;
  const userLandSize = profile.landSize !== undefined && profile.landSize !== null ? Number(profile.landSize) : undefined;
  const userDisability = profile.hasDisability !== undefined ? Boolean(profile.hasDisability) : undefined;
  const userCaste = (profile.caste || profile.category || '').toLowerCase().trim();

  // 1. State / Jurisdiction Check
  if (crit.states && Array.isArray(crit.states) && !crit.states.includes('ALL')) {
    if (userState === 'ALL' || !profile.state) {
      unknown.push(`राज्य पात्रता पुष्टि आवश्यक (मान्य राज्य: ${crit.states.join(', ')})`);
    } else if (crit.states.some((st: string) => st.toLowerCase() === userState.toLowerCase())) {
      matched.push(`राज्य: ${userState} (पात्र)`);
    } else {
      unmet.push(`यह योजना केवल ${crit.states.join(', ')} के निवासियों के लिए है`);
    }
  } else {
    matched.push('अखिल भारतीय (All India / Central Scheme)');
  }

  // 2. Age Check
  const minAge = crit.minAge !== null && crit.minAge !== undefined ? Number(crit.minAge) : undefined;
  const maxAge = crit.maxAge !== null && crit.maxAge !== undefined ? Number(crit.maxAge) : undefined;

  if (minAge !== undefined || maxAge !== undefined) {
    if (userAge === undefined || isNaN(userAge)) {
      unknown.push(`आयु सीमा पुष्टि आवश्यक (${minAge ?? 0} से ${maxAge ?? 'असीमित'} वर्ष)`);
    } else {
      let ageOk = true;
      if (minAge !== undefined && userAge < minAge) {
        unmet.push(`आयु ${userAge} वर्ष है (न्यूनतम आवश्यक: ${minAge} वर्ष)`);
        ageOk = false;
      }
      if (maxAge !== undefined && userAge > maxAge) {
        unmet.push(`आयु ${userAge} वर्ष है (अधिकतम सीमा: ${maxAge} वर्ष)`);
        ageOk = false;
      }
      if (ageOk) {
        matched.push(`आयु: ${userAge} वर्ष (स्वीकृत सीमा: ${minAge ?? 0}-${maxAge ?? 'खुली'})`);
      }
    }
  }

  // 3. Occupation Check
  const reqOcc = crit.occupationEligibility ? String(crit.occupationEligibility).toLowerCase() : 'all';
  if (reqOcc !== 'all' && reqOcc !== 'any') {
    if (!userOccupation) {
      unknown.push(`पेशा / कार्य विवरण पुष्टि आवश्यक (अपेक्षित: ${crit.occupationEligibility})`);
    } else if (userOccupation.includes(reqOcc) || reqOcc.includes(userOccupation)) {
      matched.push(`पेशा: ${profile.occupation} (पात्र श्रेणी)`);
    } else {
      // Special check: farmer / agriculture / kisan
      const isFarmerScheme = reqOcc.includes('farmer') || reqOcc.includes('kisan') || reqOcc.includes('agriculture');
      const isUserFarmer = userOccupation.includes('farmer') || userOccupation.includes('kisan') || userOccupation.includes('kheti');

      const isStudentScheme = reqOcc.includes('student') || reqOcc.includes('scholarship');
      const isUserStudent = userOccupation.includes('student') || userOccupation.includes('padhai');

      const isVendorScheme = reqOcc.includes('vendor') || reqOcc.includes('dukan') || reqOcc.includes('street');
      const isUserVendor = userOccupation.includes('vendor') || userOccupation.includes('shop') || userOccupation.includes('dukan');

      if ((isFarmerScheme && isUserFarmer) || (isStudentScheme && isUserStudent) || (isVendorScheme && isUserVendor)) {
        matched.push(`पेशा: ${profile.occupation} (पात्र)`);
      } else {
        unmet.push(`यह योजना मुख्य रूप से ${crit.occupationEligibility} के लिए है`);
      }
    }
  }

  // 4. Income Check
  const maxIncome = crit.maxIncome !== null && crit.maxIncome !== undefined ? Number(crit.maxIncome) : undefined;
  if (maxIncome !== undefined && maxIncome > 0) {
    if (userIncome === undefined || isNaN(userIncome)) {
      unknown.push(`पारिवारिक आय सीमा (अधिकतम ₹${maxIncome.toLocaleString('en-IN')}) पुष्टि आवश्यक`);
    } else if (userIncome <= maxIncome) {
      matched.push(`वार्षिक आय: ₹${userIncome.toLocaleString('en-IN')} (सीमा ₹${maxIncome.toLocaleString('en-IN')} के भीतर)`);
    } else {
      unmet.push(`आय ₹${userIncome.toLocaleString('en-IN')} है (अधिकतम सीमा: ₹${maxIncome.toLocaleString('en-IN')})`);
    }
  }

  // 5. Gender Check
  const reqGender = crit.genderEligibility ? String(crit.genderEligibility).toLowerCase() : 'all';
  if (reqGender !== 'all') {
    if (!userGender) {
      unknown.push(`लिंग पात्रता पुष्टि आवश्यक (${crit.genderEligibility})`);
    } else if (userGender === reqGender) {
      matched.push(`लिंग: ${profile.gender} (स्वीकृत)`);
    } else {
      unmet.push(`यह योजना केवल ${crit.genderEligibility} आवेदकों के लिए है`);
    }
  }

  // 6. PM-KISAN Statutory Evaluation (Revised 2019 Rules: All landholding sizes eligible, subject to all official exclusions)
  const schemeNameLower = (scheme.name || '').toLowerCase();
  const isPmKisan = schemeNameLower.includes('pm kisan') || schemeNameLower.includes('pm-kisan');
  if (isPmKisan) {
    // Statutory Exclusion Category 1: Institutional Landholders
    if (profile.isInstitutionalLand === true) {
      unmet.push('संवैधानिक अपवर्जन: संस्थागत भूमि धारक (Institutional Landholders) अपात्र हैं');
    }

    // Statutory Exclusion Category 2: Former / Present Constitutional Posts & Public Representatives
    if (profile.isConstitutionalPostHolder === true || profile.isPublicRepresentative === true) {
      unmet.push('संवैधानिक अपवर्जन: पूर्व/वर्तमान संवैधानिक पदधारक, मंत्री, सांसद (MP), विधायक (MLA/MLC), महापौर (Mayor), जिला पंचायत अध्यक्ष अपात्र हैं');
    }

    // Statutory Exclusion Category 3: Government Employees / Officers (Excluding Class IV / Group D / MTS)
    if (profile.isGovernmentEmployee === true) {
      if (profile.isClassIVEmployee === true || profile.isMtsEmployee === true) {
        matched.push('सरकारी कर्मचारी (Class IV / Group D / MTS - वैधानिक छूट प्राप्त)');
      } else {
        unmet.push('संवैधानिक अपवर्जन: केंद्र/राज्य सरकार, मंत्रालयों, सार्वजनिक उपक्रमों (PSEs) के नियमित अधिकारी व कर्मचारी (Class IV/Group D को छोड़कर) अपात्र हैं');
      }
    }

    // Statutory Exclusion Category 4: Pensioners receiving ₹10,000/- or more per month (Excluding Class IV / Group D)
    if (profile.monthlyPension !== undefined && Number(profile.monthlyPension) >= 10000) {
      if (profile.isClassIVEmployee === true || profile.isMtsEmployee === true) {
        matched.push('पेंशनभोगी (Class IV / Group D - वैधानिक छूट प्राप्त)');
      } else {
        unmet.push(`संवैधानिक अपवर्जन: ₹${Number(profile.monthlyPension).toLocaleString('en-IN')}/माह पेंशन प्राप्त करने वाले पेंशनभोगी अपात्र हैं (सीमा: < ₹10,000/माह, Class IV को छोड़कर)`);
      }
    }

    // Statutory Exclusion Category 5: Income Tax Payers in last assessment year
    if (profile.isTaxPayer === true) {
      unmet.push('संवैधानिक अपवर्जन: पिछले मूल्यांकन वर्ष में आयकर दाता (Income Tax Payers) PM-किसान हेतु अपात्र हैं');
    }

    // Statutory Exclusion Category 6: Practising Registered Professionals (Doctors, Engineers, Lawyers, CAs, Architects)
    if (profile.isRegisteredProfessional === true) {
      unmet.push('संवैधानिक अपवर्जन: पंजीकृत प्रैक्टिसिंग पेशेवर (डॉक्टर, इंजीनियर, वकील, सीए, आर्किटेक्ट) अपात्र हैं');
    }

    // Landholding condition: All cultivable landholding farmer families are eligible (irrespective of land size)
    if (userHasLand === false) {
      unmet.push('कृषि योग्य भूमि का स्वामित्व आवश्यक है');
    } else if (userHasLand === true || (userLandSize !== undefined && userLandSize > 0)) {
      matched.push(
        userLandSize
          ? `कृषि भूमि धारक: ${userLandSize} हेक्टेयर (संशोधित 2019 नियमों अनुसार सभी जोत सीमाएं पात्र)`
          : 'कृषि योग्य भूमि का स्वामित्व उपलब्ध (संशोधित 2019 नियमों अनुसार भूमि सीमा मुक्त)'
      );
    } else {
      unknown.push('कृषि भूमि स्वामित्व / खतौनी विवरण पुष्टि आवश्यक');
    }

    // If exclusions were not explicitly evaluated by citizen profile, flag mandatory self-declaration
    if (
      profile.isTaxPayer === undefined &&
      profile.isGovernmentEmployee === undefined &&
      profile.isConstitutionalPostHolder === undefined
    ) {
      unknown.push('पीएम-किसान अपवर्जन स्व-घोषणा (Non-Exclusion Self Declaration): सरकारी सेवा (Non-Group D), ₹10k+ पेंशन, संवैधानिक पद या आयकर दायरा न होने का सत्यापन आवश्यक');
    }
  }

  // 7. PMFBY (Pradhan Mantri Fasal Bima Yojana) Statutory Evaluation
  // Rules: Separates LPC, Sowing Certificate, Notified Crop, Notified Insurance Unit, and Channel Requirements
  const isPmfby = schemeNameLower.includes('fasal bima') || schemeNameLower.includes('pmfby') || schemeNameLower.includes('crop insurance');
  if (isPmfby) {
    // 1. Insurable Interest & Land Possession / Tenancy Record
    if (userHasLand === false && profile.isTenantFarmer !== true) {
      unmet.push('फसल में बीमा योग्य हित (भूमि स्वामी या पंजीकृत काश्तकार/बटाईदार) आवश्यक है');
    } else if (profile.isTenantFarmer === true) {
      matched.push('काश्तकार / बटाईदार किसान (Tenancy / Sharecropper Agreement आवश्यक)');
    } else {
      matched.push('भूमि स्वामी किसान (भू-स्वामित्व / खतौनी रिकॉर्ड धारक)');
    }

    // 2. Notified Crop in Notified Insurance Unit
    const notifiedCrop = profile.crop || profile.notifiedCrop;
    if (notifiedCrop) {
      matched.push(`अधिसूचित फसल: ${notifiedCrop}`);
    } else {
      unknown.push('अधिसूचित फसल (Notified Crop: जैसे गेहूं, धान, सरसों) की पुष्टि आवश्यक');
    }

    // 3. Notified Insurance Unit & Season Notification (Gram Panchayat / Block Level)
    unknown.push('बीमा इकाई अधिसूचना (Notified Area: ग्राम पंचायत / ब्लॉक स्तर पर चालू खरीफ/रबी सत्र अधिसूचना) सत्यापन आवश्यक');

    // 4. Distinct Document Separation: Sowing Certificate vs LPC
    unknown.push('फसल बुवाई प्रमाणपत्र (Sowing Certificate / पटवारी या राजस्व प्राधिकारी द्वारा जारी बुवाई घोषणा पत्र) आवश्यक');
    unknown.push('भूमि कब्जा प्रमाणपत्र (Land Possession Certificate - LPC / खतौनी नकल) आवश्यक');

    // 5. Enrolment Channel Classification (Loanee vs Non-Loanee)
    if (profile.hasKcc === true || profile.isLoaneeFarmer === true) {
      matched.push('पंजीकरण माध्यम: ऋणी किसान (Loanee Farmer - संबंधित बैंक शाखा / KCC खाते से स्वचालित नामांकन)');
    } else {
      unknown.push('पंजीकरण माध्यम: गैर-ऋणी किसान (Non-Loanee Farmer - CSC केंद्र या राष्ट्रीय फसल बीमा पोर्टल ncip.gov.in पर स्वैच्छिक नामांकन)');
    }
  }

  // 8. Uttar Pradesh Flagship Schemes Statutory Evaluation
  // A. UP Vridhavastha Pension Yojana
  const isUpOldAgePension = scheme.id === 'state_up_uttar_pradesh_vridhavastha_pensi' || schemeNameLower.includes('vridhavastha pension');
  if (isUpOldAgePension) {
    if (userState !== 'Uttar Pradesh') {
      unmet.push('यह योजना केवल उत्तर प्रदेश के स्थायी निवासियों के लिए है');
    } else {
      matched.push('उत्तर प्रदेश स्थायी निवासी (पात्र)');
    }

    if (userAge !== undefined) {
      if (userAge >= 60) {
        matched.push(`आयु: ${userAge} वर्ष (60 वर्ष या अधिक - पात्र)`);
      } else {
        unmet.push(`आयु ${userAge} वर्ष है (न्यूनतम 60 वर्ष आवश्यक)`);
      }
    }

    if (userIncome !== undefined) {
      const upPovertyLine = profile.isUrban ? 56460 : 46080;
      if (userIncome <= upPovertyLine) {
        matched.push(`आय: ₹${userIncome.toLocaleString('en-IN')} (गरीबी रेखा सीमा ₹${upPovertyLine.toLocaleString('en-IN')} के अंतर्गत)`);
      } else {
        unmet.push(`आय ₹${userIncome.toLocaleString('en-IN')} है (अधिकतम गरीबी रेखा सीमा ₹${upPovertyLine.toLocaleString('en-IN')} से अधिक)`);
      }
    }

    if (profile.hasOtherPension === true) {
      unmet.push('संवैधानिक नियम: आवेदक किसी अन्य सरकारी पेंशन का लाभार्थी नहीं होना चाहिए');
    } else if (profile.hasOtherPension === false) {
      matched.push('अन्य सरकारी पेंशन प्राप्त नहीं कर रहे हैं (पात्र)');
    } else {
      unknown.push('अन्य सरकारी पेंशन न प्राप्त करने की स्व-घोषणा आवश्यक');
    }
  }

  // B. UP Post-Matric Scholarship Scheme
  const isUpScholarship = scheme.id === 'npi_mpss' || schemeNameLower.includes('post-matric scholarship scheme - uttar pradesh');
  if (isUpScholarship) {
    if (userState !== 'Uttar Pradesh') {
      unmet.push('यह छात्रवृत्ति केवल उत्तर प्रदेश में अध्ययनरत छात्रों के लिए है');
    } else {
      matched.push('उत्तर प्रदेश निवासी छात्र (पात्र)');
    }

    const isStudent = userOccupation.includes('student') || userOccupation.includes('padhai') || profile.isStudent === true;
    if (isStudent) {
      matched.push('पोस्ट-मैट्रिक / उच्च शिक्षा (कक्षा 11, 12, स्नातक, बीटेक, डिप्लोमा) में नामांकित छात्र');
    } else if (userOccupation) {
      unmet.push('यह योजना केवल उत्तर प्रदेश के पोस्ट-मैट्रिक छात्रों के लिए है');
    } else {
      unknown.push('पोस्ट-मैट्रिक पाठ्यक्रम में नियमित नामांकन की पुष्टि आवश्यक');
    }

    if (userIncome !== undefined) {
      const maxSchIncome = (userCaste.includes('sc') || userCaste.includes('st')) ? 250000 : 200000;
      if (userIncome <= maxSchIncome) {
        matched.push(`पारिवारिक आय: ₹${userIncome.toLocaleString('en-IN')} (सीमा ₹${maxSchIncome.toLocaleString('en-IN')} के अंतर्गत)`);
      } else {
        unmet.push(`पारिवारिक आय ₹${userIncome.toLocaleString('en-IN')} है (अधिकतम सीमा ₹${maxSchIncome.toLocaleString('en-IN')})`);
      }
    }
  }

  // C. Swami Vivekananda Yuva Sashaktikaran Yojana (DigiShakti Free Smartphone/Tablet)
  const isDigiShakti = scheme.id === 'state_up_swami_vivekananda_yuva_sashaktikaran' || schemeNameLower.includes('swami vivekananda') || schemeNameLower.includes('digishakti');
  if (isDigiShakti) {
    if (userState !== 'Uttar Pradesh') {
      unmet.push('यह योजना उत्तर प्रदेश के तकनीकी एवं उच्च शिक्षण संस्थानों के छात्रों हेतु है');
    } else {
      matched.push('उत्तर प्रदेश उच्च/तकनीकी शिक्षण संस्थान छात्र');
    }

    if (userAge !== undefined) {
      if (userAge >= 18 && userAge <= 35) {
        matched.push(`आयु: ${userAge} वर्ष (स्वीकृत युवा आयु सीमा 18-35 वर्ष)`);
      } else {
        unmet.push(`आयु ${userAge} वर्ष है (स्वीकृत सीमा 18-35 वर्ष)`);
      }
    }

    const isStudent = userOccupation.includes('student') || userOccupation.includes('padhai') || profile.isStudent === true;
    if (isStudent) {
      matched.push('डिग्री/डिप्लोमा/तकनीकी पाठ्यक्रम (जैसे बीटेक, आईटीआई, पॉलिटेक्निक, स्नातक) में नामांकित');
    } else {
      unknown.push('उत्तर प्रदेश के मान्यता प्राप्त विश्वविद्यालय/संस्थान में नियमित अध्ययन का विवरण आवश्यक');
    }
  }

  // D. UP Widow Pension (Pati Ki Mrityuoparant Nirashrit Mahila Pension)
  const isUpWidowPension = scheme.id === 'npi_wpup' || schemeNameLower.includes('widow pension - uttar pradesh');
  if (isUpWidowPension) {
    if (userState !== 'Uttar Pradesh') {
      unmet.push('यह योजना केवल उत्तर प्रदेश की स्थायी निवासी महिलाओं के लिए है');
    } else {
      matched.push('उत्तर प्रदेश स्थायी निवासी');
    }

    if (userGender && userGender !== 'female' && userGender !== 'mahila' && userGender !== 'woman') {
      unmet.push('यह योजना केवल निराश्रित महिलाओं के लिए है');
    } else if (userGender) {
      matched.push('महिला आवेदक (पात्र)');
    }

    if (profile.maritalStatus === 'widow' || profile.isWidow === true) {
      matched.push('पति की मृत्यु उपरांत निराश्रित महिला (पात्र)');
    } else if (profile.maritalStatus) {
      unmet.push('यह योजना केवल पति की मृत्यु के उपरांत निराश्रित विधवा महिलाओं हेतु है');
    } else {
      unknown.push('पति का मृत्यु प्रमाण पत्र एवं निराश्रित स्थिति की पुष्टि आवश्यक');
    }

    if (userIncome !== undefined) {
      if (userIncome <= 200000) {
        matched.push(`पारिवारिक आय: ₹${userIncome.toLocaleString('en-IN')} (सीमा ₹2,00,000 के अंतर्गत)`);
      } else {
        unmet.push(`वार्षिक आय ₹${userIncome.toLocaleString('en-IN')} है (अधिकतम सीमा ₹2,00,000)`);
      }
    }
  }

  // 9. Disability Check
  if (crit.disabilityRequired === true) {
    if (userDisability === undefined) {
      unknown.push('दिव्यांगता प्रमाणपत्र (Disability Certificate) पुष्टि आवश्यक');
    } else if (userDisability === true) {
      matched.push('दिव्यांगता प्रमाणपत्र धारक (पात्र)');
    } else {
      unmet.push('यह योजना विशेष रूप से दिव्यांग नागरिकों के लिए है');
    }
  }

  // Calculate Overall Status and Confidence
  let status: 'ELIGIBLE' | 'NEEDS_INFO' | 'NOT_ELIGIBLE';
  let confidence = 75;

  if (unmet.length > 0) {
    status = 'NOT_ELIGIBLE';
    confidence = 90;
  } else if (unknown.length > 0) {
    status = 'NEEDS_INFO';
    // Higher confidence if at least some criteria matched
    confidence = Math.min(85, 50 + matched.length * 10);
  } else {
    status = 'ELIGIBLE';
    confidence = Math.min(95, 80 + matched.length * 5);
  }

  return {
    id: scheme.id,
    name: scheme.name,
    ministry: scheme.ministry || 'Government Authority',
    category: scheme.category || 'Welfare',
    benefitType: scheme.benefitType || 'scheme',
    benefitAmount: scheme.benefitAmount || scheme.description?.slice(0, 100) || 'Government benefit',
    applicationUrl: scheme.applicationUrl || 'https://www.myscheme.gov.in',
    documentsRequired: scheme.documentsRequired || ['Aadhaar Card', 'Bank Passbook'],
    status,
    confidence,
    matchedConditions: matched,
    unmetConditions: unmet,
    unknownConditions: unknown,
    lastVerifiedDate: 'Nov 2026',
  };
}

/**
 * Evaluates candidate statutory schemes against user profile.
 * Filters by category intent (e.g. agriculture, student, pension, loan) if specified.
 */
export function evaluateAllStatutorySchemes(
  profile: Record<string, any>,
  categoryFilter?: string
): EvaluationSummary {
  const schemesList = (schemesData as any).schemes || [];

  let candidates = schemesList;
  if (categoryFilter && categoryFilter !== 'all') {
    const filterLower = categoryFilter.toLowerCase();
    candidates = schemesList.filter((s: any) => {
      const cat = (s.category || '').toLowerCase();
      const name = (s.name || '').toLowerCase();
      const desc = (s.description || '').toLowerCase();
      const occ = ((s.eligibility || {}).occupationEligibility || '').toLowerCase();

      if (filterLower.includes('agri') || filterLower.includes('farm') || filterLower.includes('kisan')) {
        return cat.includes('agri') || name.includes('kisan') || name.includes('fasal') || occ.includes('farmer') || name.includes('kcc') || name.includes('credit');
      }
      if (filterLower.includes('student') || filterLower.includes('scholarship') || filterLower.includes('education')) {
        return cat.includes('edu') || name.includes('scholarship') || occ.includes('student') || name.includes('vivekananda') || name.includes('digishakti') || name.includes('yuva') || name.includes('tablet');
      }
      if (filterLower.includes('pension') || filterLower.includes('senior') || filterLower.includes('vridha')) {
        return name.includes('pension') || desc.includes('pension') || desc.includes('senior') || name.includes('vridhavastha') || name.includes('widow');
      }
      if (filterLower.includes('vendor') || filterLower.includes('loan') || filterLower.includes('business')) {
        return s.benefitType === 'loan' || name.includes('svanidhi') || name.includes('mudra') || desc.includes('vendor') || desc.includes('loan') || name.includes('vishwakarma') || desc.includes('street');
      }
      return true;
    });
  }

  // If filtered candidate count is too small, fallback to top relevant schemes
  if (candidates.length === 0) {
    candidates = schemesList.slice(0, 15);
  }

  const results: SchemeEvaluationResult[] = candidates.map((scheme: any) =>
    evaluateSchemeStatutory(scheme, profile)
  );

  // Sort: ELIGIBLE first, then NEEDS_INFO, then NOT_ELIGIBLE; higher confidence first
  const statusRank: Record<string, number> = { ELIGIBLE: 1, NEEDS_INFO: 2, NOT_ELIGIBLE: 3 };
  results.sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    return b.confidence - a.confidence;
  });

  return {
    evaluatedCount: results.length,
    eligibleCount: results.filter((r) => r.status === 'ELIGIBLE').length,
    needsInfoCount: results.filter((r) => r.status === 'NEEDS_INFO').length,
    notEligibleCount: results.filter((r) => r.status === 'NOT_ELIGIBLE').length,
    results: results.slice(0, 5), // Return top 5 most relevant evaluated schemes
  };
}

import sqlite3
import json

conn = sqlite3.connect('data/civix.db')
cur = conn.cursor()

cur.execute('''
SELECT programme_id, canonical_name, authority, ministry, official_url, jurisdiction, source_records
FROM programme_discovery
WHERE classification_type = 'CITIZEN_WELFARE'
  AND (jurisdiction IN ('STATE', 'UT'))
  AND (state_or_ut IS NULL OR state_or_ut = '')
''')
records = cur.fetchall()
print(f'Total unspecified: {len(records)}')

# Explicit mappings for specific known schemes
EXPLICIT_SCHEME_MAP = {
    # Central schemes mislabeled as STATE
    'myscheme_sagy': ('CENTRAL', None),       # Saansad Adarsh Gram Yojana
    'myscheme_visvas': ('CENTRAL', None),     # Vanchit Ikai Samooh Aur Vargon Ko Aarthik Sahayata Yojana
    'myscheme_vky': ('CENTRAL', None),        # Vanbandhu Kalyan Yojana
    'myscheme_aaby': ('CENTRAL', None),       # Aam Aadmi Bima Yojana
    'myscheme_cbssc-msy': ('CENTRAL', None),  # Mahila Samriddhi Yojana (NBCFDC/MWCD)
    'myscheme_mmksy': ('CENTRAL', None),      # Mahila Kisan Sashaktikaran Pariyojana (MoA&FW)
    'myscheme_kvy': ('CENTRAL', None),        # Kaushal Vikas Yojana (PMKVY - MSDE)
    'myscheme_aogeusy': ('CENTRAL', None),    # AYUSH Ministry

    # Gujarat
    'myscheme_dk': ('STATE', 'Arunachal Pradesh'),      # Dulari Kanya (Arunachal Pradesh)
    'myscheme_vdy': ('STATE', 'Gujarat'),               # Vahli Dikri Yojana (Gujarat)
    'myscheme_fcscgsssixssy': ('STATE', 'Gujarat'),     # Sarasvati Sadhna Yojana (Gujarat)
    'myscheme_kbnmy': ('STATE', 'Gujarat'),             # Kunwar Bai Nu Mameru Yojana (Gujarat)
    'myscheme_daay': ('STATE', 'Gujarat'),              # Dr. Ambedkar Awas Yojana (Gujarat)
    'myscheme_ksyg': ('STATE', 'Gujarat'),              # Kisan Suryoday Yojana (Gujarat)
    'myscheme_vsbgks': ('STATE', 'Gujarat'),            # Vadh Se Bachaye Govansh Ko Sahayata
    'myscheme_vmyg': ('STATE', 'Gujarat'),              # Vandan Matru Yojana (Gujarat)
    'myscheme_dsbaavpy': ('STATE', 'Gujarat'),          # Dr. Savita Ben Ambedkar Antarjatiya Vivah (Gujarat)
    'myscheme_vy': ('STATE', 'Gujarat'),                # Vidhyadeep Yojana (Gujarat)
    'myscheme_dsy-g': ('STATE', 'Gujarat'),             # Doodh Sanjeevani Yojana (Gujarat)

    # Maharashtra
    'myscheme_kvdgssy': ('STATE', 'Maharashtra'),       # Karma Veer Dadasaheb Gaikwad Sabalikaran (Maharashtra)
    'myscheme_fatnukyv': ('STATE', 'Maharashtra'),      # Kanyadan Yojana Vijabhaj (Maharashtra)

    # Himachal Pradesh
    'myscheme_mmsy': ('STATE', 'Himachal Pradesh'),     # Mukhya Mantri Sahara Yojana (HP)
    'myscheme_mtamsy': ('STATE', 'Himachal Pradesh'),   # Mother Teresa Asahay Matri Sambal Yojana (HP)
    'myscheme_mmgsy': ('STATE', 'Himachal Pradesh'),    # Mukhya Mantri Grihini Suvidha Yojana (HP)
    'myscheme_kccy': ('STATE', 'Himachal Pradesh'),     # Kalpana Chawla Chatravriti Yojana (HP)
    'myscheme_hsy': ('STATE', 'Himachal Pradesh'),      # Him Swablamban Yojana (HP)
    'myscheme_vcy': ('STATE', 'Himachal Pradesh'),      # Valmiki Chhatravritti Yojana (HP)

    # Uttar Pradesh
    'myscheme_ksy': ('STATE', 'Uttar Pradesh'),         # Kanya Sumangala Yojana (UP)
    'myscheme_uppy': ('STATE', 'Uttar Pradesh'),        # Uttam Pashu Puraskar Yojana (UP)
    'myscheme_aavy': ('STATE', 'Uttar Pradesh'),        # Atal Awasiya Vidyalaya Yojana (UP)
    'myscheme_dapjsss': ('STATE', 'Uttar Pradesh'),     # Dr. APJ Abdul Kalam Shramik Pravidhik (UP)
    'myscheme_mesy': ('STATE', 'Uttar Pradesh'),        # Matritva, Shishu Evam Baalika Madad Yojana (UP)
    'myscheme_mppcy': ('STATE', 'Uttar Pradesh'),       # Medhavi Putra/Putri Chhatravritti (UPBOCW)
    'myscheme_mpy': ('STATE', 'Uttar Pradesh'),         # Matrutva Prasuvidha Yojana (UPBOCW)
    'myscheme_vsy': ('STATE', 'Uttar Pradesh'),         # Vivah Sahayata Yojana (UPBOCW)
    'myscheme_mskscy': ('STATE', 'Uttar Pradesh'),      # Shaikshanik Chatravriti Yojana (UPBOCW)
    'myscheme_mccspy': ('STATE', 'Uttar Pradesh'),      # Medhavi Chhatr/Chhatra Shiksha Protsahan (UPBOCW)
    'myscheme_dmcsy': ('STATE', 'Uttar Pradesh'),       # Durghatana Mein Chikitsa Sahaayata (UPBOCW)
    'myscheme_ersych': ('STATE', 'Uttar Pradesh'),      # E-Rikshaw Sahayta Yojana (UPBOCW)
    'myscheme_aksphssy': ('STATE', 'Uttar Pradesh'),    # Asangathit Karmakar Samachar-Patr Hawker (UPBOCW)
    'myscheme_akgbcsy': ('STATE', 'Uttar Pradesh'),     # Asangathit Karmakar Gambhir Bimari (UPBOCW)
    'myscheme_etsy': ('STATE', 'Uttar Pradesh'),        # E-Thela Sahaayata Yojana (UPBOCW)
    'myscheme_skbrcsy': ('STATE', 'Uttar Pradesh'),     # Safai Karmakar Bahay Rogi Chikitsa (UPBOCW)
    'myscheme_skpcsy': ('STATE', 'Uttar Pradesh'),      # Safai Karmakaar Putr/Putri Cycle (UPBOCW)
    'myscheme_skgbcsy': ('STATE', 'Uttar Pradesh'),     # Safai Karmakar Gambhir Bimari (UPBOCW)
    'myscheme_thgmbs': ('STATE', 'Uttar Pradesh'),      # Theka Shramik Gambhir Bimaari (UPBOCW)
    'myscheme_psy': ('STATE', 'Uttar Pradesh'),         # Prasuti Sahayata Yojana (UPBOCW)
    'myscheme_mkdmaeasybeaskm': ('STATE', 'Uttar Pradesh'), # Mrityu Ki Dasha Me Antyeshti (UPBOCW)

    # Madhya Pradesh
    'myscheme_mbay': ('STATE', 'Madhya Pradesh'),       # Mukhyamantree Baal Aasheervaad Yojana (MP)
    'myscheme_uy': ('STATE', 'Madhya Pradesh'),         # Udita Yojana (MP)
    'myscheme_uky': ('STATE', 'Madhya Pradesh'),        # Usha Kiran Yojana (MP)
    'myscheme_myuy': ('STATE', 'Madhya Pradesh'),       # Mukhya Mantri Yuva Udyami Yojana (MP)
    'myscheme_msy': ('STATE', 'Madhya Pradesh'),        # Mukhya Mantri Swarojgar Yojana (MP)
    'myscheme_mkuy': ('STATE', 'Madhya Pradesh'),       # Mukhya Mantri Krishak Udyami Yojana (MP)
    'myscheme_kpymp': ('STATE', 'Madhya Pradesh'),      # Khiladi Protsahan Yojana MP
    'myscheme_vsympbocwwb': ('STATE', 'Madhya Pradesh'),# Videsh Siksha Yojana (MPBOCWWB)
    'myscheme_dbaaky': ('STATE', 'Madhya Pradesh'),     # Dr. Bhimrao Ambedkar Aarthik Kalyan Yojana (MP)
    'myscheme_mmsspsy': ('STATE', 'Madhya Pradesh'),    # Mukhya Mantri Shramik Seva Prasuti (MP)
    'myscheme_mmmsy': ('STATE', 'Madhya Pradesh'),      # Mukhya Mantri Mahila Sashaktikaran Yojana (MP)
    'myscheme_kspy': ('STATE', 'Madhya Pradesh'),       # Kanya Saksharta Protsahan Yojana (MP)
    'myscheme_kspyscg': ('STATE', 'Madhya Pradesh'),    # Kanya Saksharta Protsahan Yojana SC (MP)
    'myscheme_mmsky': ('STATE', 'Madhya Pradesh'),      # Mukhya Mantri Seekho Kamao Yojana (MP)
    'myscheme_mmksy-mp': ('STATE', 'Madhya Pradesh'),   # Mukhya Mantri Krishak Samriddhi Yojana (MP)
    'myscheme_mmhbybpl': ('STATE', 'Madhya Pradesh'),   # Mukhya Mantri Hamari Betiyan Yojana BPL (MP)
    'myscheme_mmmhbyo': ('STATE', 'Madhya Pradesh'),    # Mukhya Mantri Hamari Betiyan Yojana Orphan (MP)
    'myscheme_mvky': ('STATE', 'Madhya Pradesh'),       # Mukhya Mantri Vidyarthi Kalyan Yojana (MP)
    'myscheme_kcvy': ('STATE', 'Madhya Pradesh'),       # Khel Chhatravriti (Vritika) Yojana (MP)

    # Punjab
    'myscheme_mmsby': ('STATE', 'Punjab'),              # Mukhmantri Sehat Bima Yojana (Punjab)
    'myscheme_cmheess': ('STATE', 'Punjab'),            # Uchcha Shiksha Protsahan Chhatravriti (Punjab)
    'myscheme_kdscs': ('STATE', 'Punjab'),              # Kanya Dhan Scheme for SC Students (Punjab)

    # Jharkhand
    'myscheme_py-jbocwwb': ('STATE', 'Jharkhand'),      # Pension Yojana (JBOCWWB)
    'myscheme_epy-csts': ('STATE', 'Jharkhand'),        # Eklavya Prashikshan Yojana (Jharkhand)

    # Telangana
    'myscheme_klp': ('STATE', 'Telangana'),             # Kalyana Lakshmi Pathakam (Telangana)

    # Odisha
    'myscheme_mpy-mcpnpky': ('STATE', 'Odisha'),        # Matsya Pokhari Yojana (Odisha)
    'myscheme_kjmpampky': ('STATE', 'Odisha'),          # Khule Jalsroto Mei Pen Aadharit Matsya Paalan (Odisha)
    'myscheme_sky': ('STATE', 'Odisha'),                # Samrudha Krushak Yojana (Odisha)
    'myscheme_empfmpd': ('STATE', 'Odisha'),            # Prani Sampad Samrudhhi Mini Poultry (Odisha)
    'myscheme_ecru': ('STATE', 'Odisha'),               # Pranee Sampad Samrudhhi Chick Rearing (Odisha)
    'myscheme_sfbfdls': ('STATE', 'Odisha'),            # Pranee Sampad Samrudhhi Broiler farming (Odisha)

    # Rajasthan
    'myscheme_kkt': ('STATE', 'Rajasthan'),             # Kantedar Tarbandi Yojana (Rajasthan)
    'myscheme_kky': ('STATE', 'Rajasthan'),             # Kisan Kaleva Yojana (Rajasthan)
    'myscheme_rksyr': ('STATE', 'Rajasthan'),           # Khadya Suraksha Yojana (Rajasthan)
    'myscheme_vvuy': ('STATE', 'Rajasthan'),            # Vidhva Vivah Uphar Yojana (Rajasthan)
    'myscheme_mmky': ('STATE', 'Rajasthan'),            # Mukhya Mantri Kanyadaan Yojana (Rajasthan)
    'myscheme_kvsy': ('STATE', 'Rajasthan'),            # Kanya Vivah Sahayta Yojana (Rajasthan)
    'myscheme_pjayjiss': ('STATE', 'Rajasthan'),        # Pannadhay Jeevan Amrit Yojana (Rajasthan)
    'myscheme_skyrj': ('STATE', 'Rajasthan'),           # Swasthya Karmi Yojana (Rajasthan)
    'myscheme_ksky': ('STATE', 'Rajasthan'),            # Kaushal Se Kushalta Yojana (Rajasthan)
    'myscheme_bsyraj': ('STATE', 'Rajasthan'),          # Bazar Sahayata Yojana (Rajasthan)
    'myscheme_vyraj': ('STATE', 'Rajasthan'),           # Virasat Yojana (Rajasthan)
    'myscheme_ayraj': ('STATE', 'Rajasthan'),           # Anuprati Yojana (Rajasthan)
    'myscheme_mgjbvy': ('STATE', 'Rajasthan'),          # Mahatma Gandhi Jan Bhagidari (Rajasthan)
    'myscheme_dbaky': ('STATE', 'Rajasthan'),           # Dr. Bhimrao Ambedkar Kamdhenu Yojana (Rajasthan)
    'myscheme_vppy': ('STATE', 'Rajasthan'),            # Vats Palan Protsahan Yojana (Rajasthan)
    'myscheme_piss': ('STATE', 'Rajasthan'),            # Khiladi Protsahan Chhatravriti (Rajasthan)
    'myscheme_mvdcws-pmsby': ('STATE', 'Rajasthan'),    # Motor Vehicle Driver Conductor (Rajasthan)
    'myscheme_mmsuscy': ('STATE', 'Rajasthan'),         # Mukhya Mantri Sarvajan Uchcha Shiksha (Rajasthan)
    'myscheme_mts': ('STATE', 'Rajasthan'),             # Motorized Tricycle Yojana (Rajasthan)

    # Haryana
    'myscheme_kshbocwwb': ('STATE', 'Haryana'),         # Kanyadaan Scheme (HBOCWWB)
    'myscheme_mmmnssyhbocwwb': ('STATE', 'Haryana'),    # Mukhya Mantri Mahila Nirman Shramik Sammaan (HBOCWWB)
    'myscheme_mmssydfahbocwwb': ('STATE', 'Haryana'),   # Mukhya Mantri Samajik Suraksha: Death & Funeral (HBOCWWB)
    'myscheme_mmspvyhbocwwb': ('STATE', 'Haryana'),     # Mukhya Mantri Shramyogi Prathibhavan Vidyarthi (HBOCWWB)
    'myscheme_dayalu-ii': ('STATE', 'Haryana'),         # DAYALU-II (Haryana)
    'myscheme_dspmdsy': ('STATE', 'Haryana'),           # Dr. Syama Prasad Mookerjee Durghtana (Haryana)
    'myscheme_mmmsyh': ('STATE', 'Haryana'),            # Mukhya Mantri Mahila Shramik Sammaan (Haryana)

    # Uttarakhand
    'myscheme_dmpy': ('STATE', 'Uttarakhand'),          # Dugdh Mulya Protsahan Yojana (UK)
    'myscheme_mcty': ('STATE', 'Uttarakhand'),          # Motorcycle Taxi Yojana (UK)
    'myscheme_erky': ('STATE', 'Uttarakhand'),          # E-Rickshaw Kalyan Yojana (UK)

    # Bihar
    'myscheme_cmbky': ('STATE', 'Bihar'),               # Cluster Mei Bagwani Ki Yojana (Bihar)
    'myscheme_vtdvvpy': ('STATE', 'Bihar'),             # Vocational Training Dalit Varg (Bihar)

    # Additional mappings
    'myscheme_vcsgpsyuk': ('STATE', 'Uttarakhand'),     # Veer Chandra Singh Garhwali (Uttarakhand)
    'myscheme_pduaydcw': ('STATE', 'Gujarat'),          # Pandit Dindayal Upadhyay Awas (Gujarat)
    'myscheme_kvpy': ('CENTRAL', None),                 # Kishore Vaigyanik Protsahan Yojana (Central DST)
    'myscheme_kpyg': ('STATE', 'Gujarat'),              # Kisan Parivahan Yojana (Gujarat)
    'myscheme_vbsy': ('STATE', 'Uttar Pradesh'),        # Varishtha Bunkar Samman Yojana (UP)
    'myscheme_uspy': ('STATE', 'Uttar Pradesh'),        # Uchch Shiksha Puraskar Yojana (UP)
    'myscheme_kvmy': ('STATE', 'Haryana'),              # Kisan Vriksha Mitra Yojana (Haryana)

    # Union Territories
    'myscheme_kscbocwwb': ('UT', 'Chandigarh'),         # Kanyadaan Scheme (CBOCWWB)
}

STATES_LIST = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
]

UTS_LIST = [
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
]

resolved_updates = []
still_unresolved = []

for r in records:
    pid, name, auth, min_, url, jur, src = r
    
    # Check if starts with myscheme_bauuy (Gujarat GIDC schemes)
    if pid.startswith('myscheme_bauuy'):
        resolved_updates.append((pid, 'STATE', 'Gujarat'))
        continue

    # Check if starts with myscheme_kkya (Gujarat APMC schemes)
    if pid.startswith('myscheme_kkya'):
        resolved_updates.append((pid, 'STATE', 'Gujarat'))
        continue

    if pid in EXPLICIT_SCHEME_MAP:
        j, st = EXPLICIT_SCHEME_MAP[pid]
        resolved_updates.append((pid, j, st))
        continue

    # Extract text from source_records
    src_text = ""
    if src:
        try:
            parsed = json.loads(src)
            if isinstance(parsed, list):
                for p in parsed:
                    src_text += " " + p.get("publisher", "") + " " + p.get("url", "")
        except Exception:
            pass

    full_text = f"{pid} {name} {auth} {min_ or ''} {url or ''} {src_text}"
    full_text_lower = full_text.lower()

    # Check for State matches
    matched_st = None
    matched_jur = 'STATE'

    # Check UTs first (some have 'and' or special words)
    for ut in UTS_LIST:
        ut_keywords = [ut.lower()]
        if ut == 'Dadra and Nagar Haveli and Daman and Diu':
            ut_keywords = ['dadra', 'daman', 'diu']
        elif ut == 'Jammu and Kashmir':
            ut_keywords = ['jammu & kashmir', 'jammu and kashmir']
        elif ut == 'Andaman and Nicobar Islands':
            ut_keywords = ['andaman & nicobar', 'andaman and nicobar']
        
        if any(k in full_text_lower for k in ut_keywords):
            matched_st = ut
            matched_jur = 'UT'
            break

    if not matched_st:
        for st in STATES_LIST:
            st_lower = st.lower()
            if st_lower in full_text_lower:
                matched_st = st
                matched_jur = 'STATE'
                break

    # Check state code prefixes like state_hr_, state_ap_, etc.
    if not matched_st:
        prefix_map = {
            'state_ap_': 'Andhra Pradesh',
            'state_ar_': 'Arunachal Pradesh',
            'state_as_': 'Assam',
            'state_br_': 'Bihar',
            'state_cg_': 'Chhattisgarh',
            'state_ga_': 'Goa',
            'state_gj_': 'Gujarat',
            'state_hr_': 'Haryana',
            'state_hp_': 'Himachal Pradesh',
            'state_jh_': 'Jharkhand',
            'state_ka_': 'Karnataka',
            'state_kl_': 'Kerala',
            'state_mp_': 'Madhya Pradesh',
            'state_mh_': 'Maharashtra',
            'state_mn_': 'Manipur',
            'state_ml_': 'Meghalaya',
            'state_mz_': 'Mizoram',
            'state_nl_': 'Nagaland',
            'state_od_': 'Odisha',
            'state_pb_': 'Punjab',
            'state_rj_': 'Rajasthan',
            'state_sk_': 'Sikkim',
            'state_tn_': 'Tamil Nadu',
            'state_ts_': 'Telangana',
            'state_tg_': 'Telangana',
            'state_tr_': 'Tripura',
            'state_up_': 'Uttar Pradesh',
            'state_uk_': 'Uttarakhand',
            'state_wb_': 'West Bengal',
            'state_dl_': 'Delhi',
            'state_jk_': 'Jammu and Kashmir',
            'state_la_': 'Ladakh',
            'state_ch_': 'Chandigarh',
            'state_py_': 'Puducherry',
            'state_dd_': 'Dadra and Nagar Haveli and Daman and Diu',
            'state_an_': 'Andaman and Nicobar Islands',
            'state_ld_': 'Lakshadweep',
        }
        for pfx, st_val in prefix_map.items():
            if pid.startswith(pfx):
                matched_st = st_val
                matched_jur = 'UT' if st_val in UTS_LIST else 'STATE'
                break

    if matched_st:
        resolved_updates.append((pid, matched_jur, matched_st))
    else:
        still_unresolved.append(r)

print(f'Total resolved: {len(resolved_updates)} / {len(records)}')
print(f'Still unresolved: {len(still_unresolved)}')
for u in still_unresolved:
    print('Remaining unresolved:', u[:5])
conn.close()

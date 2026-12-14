# How each country's regions are built. Default: Natural Earth 10m admin-1 units grouped to the sheet's regions.
# 'gb' = geoBoundaries ADM1 (current borders) cut to the Natural Earth country outline.
# 'layers' = extra shapes that take priority over the base (newer provinces built from ADM2 districts, cities carved out of districts).
from common import GBD as GB

def gb(a3, adm='ADM1'):
    return GB + (a3 + '.geojson' if adm == 'ADM1' else 'gbOpen_%s_%s.geojson' % (a3, adm))

VN_MERGE = {  # 2025 merger, old province -> new province (Resolution 202/2025/QH15)
    'Hà Giang': 'Tuyên Quang', 'Yên Bái': 'Lào Cai', 'Bắc Kạn': 'Thái Nguyên', 'Đông Bắc': 'Thái Nguyên',
    'Vĩnh Phúc': 'Phú Thọ', 'Hòa Bình': 'Phú Thọ', 'Bắc Giang': 'Bắc Ninh', 'Thái Bình': 'Hưng Yên',
    'Hải Dương': 'Hải Phòng (city)', 'Hà Nam': 'Ninh Bình', 'Nam Định': 'Ninh Bình', 'Quảng Bình': 'Quảng Trị',
    'Quàng Nam': 'Đà Nẵng (city)', 'Quảng Nam': 'Đà Nẵng (city)', 'Kon Tum': 'Quảng Ngãi', 'Bình Định': 'Gia Lai',
    'Ninh Thuận': 'Khánh Hòa', 'Đắk Nông': 'Lâm Đồng', 'Bình Thuận': 'Lâm Đồng', 'Phú Yên': 'Đắk Lắk',
    'Bình Dương': 'Hồ Chí Minh City', 'Bà Rịa - Vũng Tàu': 'Hồ Chí Minh City', 'Bình Phước': 'Đồng Nai',
    'Long An': 'Tây Ninh', 'Sóc Trăng': 'Cần Thơ (city)', 'Hau Giang': 'Cần Thơ (city)', 'Hậu Giang': 'Cần Thơ (city)',
    'Bến Tre': 'Vĩnh Long', 'Trà Vinh': 'Vĩnh Long', 'Tiền Giang': 'Đồng Tháp', 'Bạc Liêu': 'Cà Mau', 'Kiên Giang': 'An Giang',
}

R = {
    # ---------------- geoBoundaries, current borders
    'AF': {'src': gb('AFG')}, 'BD': {'src': gb('BGD'), 'alias': {'Rajshani': 'Rajshahi', 'Chittagong': 'Chattogram', 'Barisal': 'Barishal'}},
    'KH': {'src': gb('KHM')}, 'GH': {'src': gb('GHA')}, 'IN': {'src': gb('IND')}, 'KE': {'src': gb('KEN')},
    'XK': {'src': gb('XKX')}, 'LA': {'src': gb('LAO')}, 'LU': {'src': gb('LUX')}, 'MK': {'src': gb('MKD')},
    'BA': {'src': gb('BIH')}, 'PA': {'src': gb('PAN'), 'layers': [{'adm2': gb('PAN', 'ADM3'), 'names': ['TERIBE'], 'to': 'Naso Tjër Di'}]}, 'QA': {'src': gb('QAT')}, 'TW': {'src': gb('TWN')},
    'GL': {'src': gb('GRL'), 'keep_out': ['Northeast Greenland National Park']},
    'NP': {'src': gb('NPL'), 'alias': {'Province 1': 'Koshi', 'Province 2': 'Madhesh', 'Sudurpaschim': 'Sudurpashchim'}},
    'LB': {'src': gb('LBN'), 'alias': {'Keserwan-Jbeil': 'Mount Lebanon'}},
    'ME': {'src': gb('MNE')},
    'ST': {'src': gb('STP', 'ADM2'), 'alias': {'Pagué': 'Príncipe', 'Mé-zóxi': 'Mé-Zóchi', 'Lemba': 'Lembá'}},
    'KG': {'src': gb('KGZ'), 'layers': [{'ne': ['Bishkek'], 'to': 'Bishkek (city)'}]},
    'BW': {'src': gb('BWA'), 'layers': [{'ne': [n], 'to': t} for n, t in [('Francistown', 'Francistown'), ('Gaborone', 'Gaborone'), ('Jwaneng', 'Jwaneng'), ('Lobatse', 'Lobatse'), ('Selebi-Phikwe', 'Selebi-Phikwe'), ('Sowa', 'Sowa Town')]]},
    'MG': {'src': gb('MDG'), 'alias': {'Matsiatra Ambony': 'Haute Matsiatra'}, 'layers': [
        {'adm2': gb('MDG', 'ADM2'), 'names': ['Mananjary', 'Nosy-Varika', 'Ifanadiana'], 'to': 'Vatovavy'},
        {'adm2': gb('MDG', 'ADM2'), 'names': ['Manakara Atsimo', 'Vohipeno', 'Ikongo'], 'to': 'Fitovinany'}]},
    'KZ': {'src': gb('KAZ'), 'layers': 'KZ', 'alias': {'South Kazakhstan Region': 'Turkistan'}},
    'ID': {'src': gb('IDN'), 'layers': 'ID'},
    'PH': {'src': gb('PHL'), 'layers': [{'adm2': gb('PHL', 'ADM2'), 'names': ['Negros Occidental', 'Negros Oriental', 'Siquijor'], 'to': 'Negros Island Region'},
                                        {'adm2': gb('PHL', 'ADM2'), 'names': ['Cotabato City'], 'to': 'Bangsamoro (BARMM)'}],
           'alias': {'ARMM': 'Bangsamoro (BARMM)'}},
    # ---------------- Natural Earth, regrouped or completed
    'VN': {'assign': VN_MERGE, 'assign_extra': {'Đông Nam Bộ': 'Đồng Nai', 'Đồng Bằng Sông Hồng': 'Hưng Yên'}},
    'NO': {'assign': {'Nord-Trøndelag': 'Trøndelag', 'Sør-Trøndelag': 'Trøndelag', 'Hedmark': 'Innlandet', 'Oppland': 'Innlandet',
                      'Aust-Agder': 'Agder', 'Vest-Agder': 'Agder', 'Hordaland': 'Vestland', 'Sogn og Fjordane': 'Vestland'}},
    'PK': {'assign': {'F.A.T.A.': 'Khyber Pakhtunkhwa'}},
    'IE': {'assign': {'Dún Laoghaire–Rathdown': 'Dublin', 'Fingal': 'Dublin', 'South Dublin': 'Dublin', 'South Tipperary': 'Tipperary', 'North Tipperary': 'Tipperary'}},
    'ES': {'assign': {'Navarra': 'Navarra', 'Valenciana': 'Valencian Community', 'Castellón': 'Valencian Community', 'Alicante': 'Valencian Community', 'Canary Is.': 'Canary Islands (Canarias)'}},
    'SI': {'assign_region': True, 'assign': {'Spodnjeposavska': 'Lower Sava (Posavska)', 'Jugovzhodna Slovenija': 'Southeast Slovenia (Jugovzhodna)',
                      'Notranjsko-kraška': 'Littoral-Inner Carniola (Primorsko-notranjska)', 'Osrednjeslovenska': 'Central Slovenia (Osrednjeslovenska)',
                      'Podravska': 'Drava (Podravska)', 'Pomurska': 'Mura (Pomurska)', 'Koroška': 'Carinthia (Koroška)', 'Savinjska': 'Savinja (Savinjska)',
                      'Zasavska': 'Central Sava (Zasavska)', 'Gorenjska': 'Upper Carniola (Gorenjska)', 'Goriška': 'Gorizia (Goriška)', 'Obalno-kraška': 'Coastal-Karst (Obalno-kraška)'}},
    # Americas, 2026-11-19: geoBoundaries puts towns in the right state far more often than Natural Earth here
    # (GeoNames admin-1 test: US 1 wrong vs 69, Guatemala 3 vs 16, Colombia 5 vs 20, Mexico 211 vs 323; see claude/Audit_Americas.md).
    'MX': {'src': gb('MEX'), 'alias': {'Distrito Federal': 'Ciudad de México', 'Mexico': 'México (State)'}},  # geoBoundaries gives Mexico City the State of Mexico's ISO code
    'US': {'src': gb('USA')}, 'GT': {'src': gb('GTM')}, 'CR': {'src': gb('CRI')}, 'UY': {'src': gb('URY')}, 'PY': {'src': gb('PRY')},
    'CL': {'src': gb('CHL'), 'alias': {"Región Metropolitana de Santiago": 'Santiago Metropolitan', "Región del Libertador Bernardo O'Higgins": "O'Higgins",
                                       'Región de Aysén del Gral.Ibañez del Campo': 'Aysén', 'Región de Magallanes y Antártica Chilena': 'Magallanes'}},
    'PE': {'src': gb('PER'), 'alias': {'Lima': 'Lima Region', 'El Callao': 'Callao', 'Municipalidad Metropolitana de Lima': 'Lima Metropolitan'}},
    'CO': {'src': gb('COL'), 'alias': {'Bogota Capital District': 'Bogotá D.C.', 'Archipiélago de San Andrés, Providencia y Santa Catalina': 'San Andrés y Providencia'}},
    'HU': {'enclave': True},
    'BG': {'assign': {'Sofia': 'Sofia Province', 'Grad Sofiya': 'Sofia (city)'}},
    'BY': {'assign': {'Minsk': 'Minsk Region', 'City of Minsk': 'Minsk (city)'}},
    'EC': {'assign': {'Napo': 'Tungurahua', 'Tungurahua': 'Napo'}},  # Natural Earth has these two labels swapped
    'NZ': {'leave': ['Auckland Islands']},
    'SM': {'src': gb('SMR')}, 'LI': {'src': gb('LIE')}, 'EG': {'src': gb('EGY')},
    'HR': {'assign': {'Grad Zagreb': 'City of Zagreb', 'Zagrebacka': 'Zagreb County', 'Brodsko-Posavska': 'Brod-Posavina'}, 'assign_at': [('Brodsko-Posavska', 17.6, 45.35, 'Požega-Slavonia')]},
    'RS': {'assign_at': [('Pomoravski', 21.2, 43.5, 'Rasina')], 'assign': {'Pomoravski': 'Pomoravlje'}},  # Natural Earth has two units named Pomoravski
    # Africa, 2026-11-24: same GeoNames admin-1 test (see claude/Audit_Africa.md). geoBoundaries wins for Nigeria (13 towns off vs 18:
    # Natural Earth drew Ondo and Ile-Oluji inside Osun, Opobo inside Akwa Ibom), Tanzania (6 vs 9: Biharamulo inside Geita) and
    # Eswatini (0 vs 1: Lobamba inside Manzini). Ties stay on Natural Earth (South Africa, Namibia, Senegal, Mali, Rwanda, Uganda, Lesotho).
    'NG': {'src': gb('NGA'), 'alias': {'Abuja Federal Capital Territory': 'Abuja (FCT)'}},  # the FCT name folds to nothing (all stop words), so it needs a direct link
    'SZ': {'src': gb('SWZ')},
    'UG': {'src': gb('UGA')},  # tie with Natural Earth (0 towns off); geoBoundaries has the 4 regions, so no district grouping by old names
    'RW': {'assign': {'Kigali City': 'Kigali'}},  # pinned (was linked through the previous regions.js)
    'TN': {'src': gb('TUN')},
    'IS': {'assign': {'Reykjavík': 'Capital Region (Höfuðborgarsvæði)'}},
    'UK': {'by': 'geonunit'},
    # Namibia: geoBoundaries' NAM ADM2 (2007 constituencies, public domain) has its names on the wrong shapes (its "Otjiwarongo" lies in
    # Oshikoto, its "Kahenge" in Otjozondjupa), so Kavango West is picked by a point inside each of the four western 2007 Kavango
    # constituencies (Mpungu, Kahenge, Kapako, Rundu Rural West). Checked 2026-12-13 against the region OpenStreetMap puts 7 test points in
    # (only those yes/no answers are used; no OpenStreetMap geometry).
    'NA': {'assign': {'Kavango': 'Kavango East', 'Caprivi': 'Zambezi'}, 'layers': [{'adm2': gb('NAM', 'ADM2'), 'to': 'Kavango West',
           'at': [(18.26, -18.05), (18.86, -18.29), (19.44, -18.56), (19.75, -18.3)], 'clip': (17.9, -19.4, 19.76, -17.3), 'fill_ne': 'Kavango',
           'alts': ['Kahenge', 'Kapako', 'Mpungu', 'Nkurenkuru']}]},  # Rundu Rural West straddles the 2013 border: cut at 19.76 E (Rundu itself is in Kavango East)
    'RU': {'enclave': True, 'assign': {'Moskovskaya': 'Moscow Oblast', 'Moskva': 'Moscow (city)'}},
    'UA': {'assign': {'Kiev': 'Kyiv Oblast', 'Kiev City': 'Kyiv (city)'}}, 'AE': {'enclave': True},
    'AU': {'assign': {'Lord Howe Island': 'New South Wales', 'Macquarie Island': 'Tasmania'}},
    'ML': {'assign': {'Timbuktu': 'Tombouctou'}, 'layers': [{'adm2': gb('MLI', 'ADM2'), 'names': ['Menaka'], 'to': 'Ménaka'},
                      {'adm2': gb('MLI', 'ADM3'), 'names': ['Salam'], 'to': 'Taoudénit'}]},
    'TZ': {'src': gb('TZA'), 'layers': [{'adm2': gb('TZA', 'ADM2'), 'names': ['Ileje', 'Mbozi', 'Momba', 'Songwe', 'Tunduma'], 'to': 'Songwe'}]},
    'PS': {'layers': 'PS', 'ne_as_gap': True},
}

KZ_LAYERS = [  # 2022 regions, built from districts (old district lines; Aksuat, split from Tarbagatay in 2022, is not in the data)
    {'to': 'Abai', 'within': 'East Kazakhstan Region', 'names': ['Abayskiy', 'Ayagozskiy', 'Beskaragayskiy', 'Borodulikhinskiy', 'Zharminskiy', 'Kokpektinskiy', 'Urdzharskiy', 'Semipalatinskiy']},
    {'to': 'Jetisu', 'within': 'Almaty Region', 'names': ['Aksuskiy', 'Alakolskiy', 'Karatal`skiy', 'Kerbulakskiy', 'Koksuskiy', 'Panfilovskiy', 'Sarkandskiy', 'Taldyqorghan']},
    {'to': 'Ulytau', 'within': 'Karaganda Region', 'names': ['Ulytauskiy', 'Zhanaarkinskiy']},
    {'to': 'Shymkent (city)', 'within': 'South Kazakhstan Region', 'names': ['Shymkent']},
]
ID_LAYERS = [  # 2012 and 2022 provinces, built from regencies
    {'to': 'North Kalimantan', 'names': ['Bulungan', 'Malinau', 'Nunukan', 'Tana Tidung', 'Kota Tarakan', 'Tarakan']},
    {'to': 'South Papua', 'names': ['Merauke', 'Boven Digoel', 'Mappi', 'Asmat']},
    {'to': 'Central Papua', 'names': ['Nabire', 'Paniai', 'Mimika', 'Dogiyai', 'Deiyai', 'Intan Jaya', 'Puncak', 'Puncak Jaya']},
    {'to': 'Highland Papua', 'names': ['Jayawijaya', 'Lanny Jaya', 'Mamberamo Tengah', 'Nduga', 'Pegunungan Bintang', 'Tolikara', 'Yahukimo', 'Yalimo']},
    {'to': 'Southwest Papua', 'names': ['Sorong', 'Kota Sorong', 'Sorong Selatan', 'Raja Ampat', 'Maybrat', 'Tambrauw']},
]

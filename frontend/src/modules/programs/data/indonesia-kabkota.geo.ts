import { getProvinceGeo } from "./indonesia-provinces.geo";

/**
 * Normalized Kab/Kota name -> [longitude, latitude] lookup (514 Indonesian regencies/cities).
 * Used to place Kab/Kota markers on the CommandMap when drilling down into a province.
 */
const KABKOTA_COORDS_BY_NORM_NAME: Record<string, [number, number]> = {
  "KABSIMEULUE": [
    96.0833,
    2.6167
  ],
  "KABACEHSINGKIL": [
    97.9167,
    2.4167
  ],
  "KABACEHSELATAN": [
    97.4167,
    3.1667
  ],
  "KABACEHTENGGARA": [
    97.7,
    3.3667
  ],
  "KABACEHTIMUR": [
    97.6333,
    4.6333
  ],
  "KABACEHTENGAH": [
    96.855,
    4.51
  ],
  "KABACEHBARAT": [
    96.1667,
    4.45
  ],
  "KABACEHBESAR": [
    95.5167,
    5.3833
  ],
  "KABPIDIE": [
    96.11,
    5.08
  ],
  "KABBIREUEN": [
    96.5833,
    5.0833
  ],
  "KABACEHUTARA": [
    97.14,
    4.97
  ],
  "KABACEHBARATDAYA": [
    96.8833,
    3.8333
  ],
  "KABGAYOLUES": [
    97.39,
    3.95
  ],
  "KABACEHTAMIANG": [
    97.9667,
    4.25
  ],
  "KABNAGANRAYA": [
    96.5167,
    4.1667
  ],
  "KABACEHJAYA": [
    95.64,
    4.86
  ],
  "KABBENERMERIAH": [
    96.8616,
    4.7302
  ],
  "KABPIDIEJAYA": [
    96.2167,
    5.15
  ],
  "KOTABANDAACEH": [
    95.3333,
    5.5417
  ],
  "KOTASABANG": [
    95.3109,
    5.8216
  ],
  "KOTALANGSA": [
    97.93,
    4.47
  ],
  "KOTALHOKSEUMAWE": [
    97.0667,
    5.1333
  ],
  "KOTASUBULUSSALAM": [
    97.9333,
    2.75
  ],
  "KABNIAS": [
    97.7667,
    1.0333
  ],
  "KABMANDAILINGNATAL": [
    99.2549,
    0.7838
  ],
  "KABTAPANULISELATAN": [
    99.25,
    1.5167
  ],
  "KABTAPANULITENGAH": [
    98.6667,
    1.9
  ],
  "KABTAPANULIUTARA": [
    99.0707,
    2.0028
  ],
  "KABTOBASAMOSIR": [
    99.2168,
    2.3979
  ],
  "KABLABUHANBATU": [
    100.1,
    2.2667
  ],
  "KABASAHAN": [
    99.55,
    2.7833
  ],
  "KABSIMALUNGUN": [
    99,
    2.9
  ],
  "KABDAIRI": [
    98.2333,
    2.8667
  ],
  "KABKARO": [
    98.3,
    3.1167
  ],
  "KABDELISERDANG": [
    98.6667,
    3.4167
  ],
  "KABLANGKAT": [
    98.2167,
    3.7167
  ],
  "KABNIASSELATAN": [
    97.75,
    0.77
  ],
  "KABHUMBANGHASUNDUTAN": [
    98.5038,
    2.2655
  ],
  "KABPAKPAKBHARAT": [
    98.2833,
    2.5667
  ],
  "KABSAMOSIR": [
    98.7152,
    2.6402
  ],
  "KABSERDANGBEDAGAI": [
    99.0333,
    3.3667
  ],
  "KABBATUBARA": [
    99.5265,
    3.1617
  ],
  "KABPADANGLAWASUTARA": [
    99.6735,
    1.4601
  ],
  "KABPADANGLAWAS": [
    99.9921,
    1.4468
  ],
  "KABLABUHANBATUSELATAN": [
    100.0976,
    1.983
  ],
  "KABLABUHANBATUUTARA": [
    99.6378,
    2.3335
  ],
  "KABNIASUTARA": [
    97.3196,
    1.3304
  ],
  "KABNIASBARAT": [
    97.5861,
    1.0597
  ],
  "KOTASIBOLGA": [
    98.8,
    1.7333
  ],
  "KOTATANJUNGBALAI": [
    99.7917,
    2.9583
  ],
  "KOTAPEMATANGSIANTAR": [
    99.05,
    2.9667
  ],
  "KOTATEBINGTINGGI": [
    99.1417,
    3.325
  ],
  "KOTAMEDAN": [
    98.6667,
    3.65
  ],
  "KOTABINJAI": [
    108.2333,
    3.8
  ],
  "KOTAPADANGSIDEMPUAN": [
    99.2684,
    1.3738
  ],
  "KOTAGUNUNGSITOLI": [
    97.5502,
    1.3273
  ],
  "KABKEPULAUANMENTAWAI": [
    99.5189,
    1.9892
  ],
  "KABPESISIRSELATAN": [
    100.85,
    -1.5833
  ],
  "KABSOLOK": [
    100.8167,
    -0.9667
  ],
  "KABSIJUNJUNG": [
    101.6056,
    -1.1827
  ],
  "KABTANAHDATAR": [
    100.5771,
    -0.4555
  ],
  "KABPADANGPARIAMAN": [
    100.2833,
    -0.6
  ],
  "KABAGAM": [
    100.1667,
    -0.25
  ],
  "KABLIMAPULUHKOTA": [
    100.5872,
    -0.0168
  ],
  "KABPASAMAN": [
    99.9461,
    0.425
  ],
  "KABSOLOKSELATAN": [
    101.417,
    -1.2333
  ],
  "KABDHARMASRAYA": [
    101.367,
    -1.05
  ],
  "KABPASAMANBARAT": [
    99.5196,
    0.2815
  ],
  "KOTAPADANG": [
    100.45,
    -0.9833
  ],
  "KOTASOLOK": [
    100.6167,
    -0.7667
  ],
  "KOTASAWAHLUNTO": [
    100.75,
    -0.6
  ],
  "KOTAPADANGPANJANG": [
    100.4333,
    -0.45
  ],
  "KOTABUKITTINGGI": [
    100.375,
    -0.275
  ],
  "KOTAPAYAKUMBUH": [
    100.6333,
    -0.2333
  ],
  "KOTAPARIAMAN": [
    100.1205,
    -0.6268
  ],
  "KABKUANTANSINGINGI": [
    101.4586,
    -0.4753
  ],
  "KABINDRAGIRIHULU": [
    102.3167,
    -0.55
  ],
  "KABINDRAGIRIHILIR": [
    103.1667,
    -0.3333
  ],
  "KABPELALAWAN": [
    102.1861,
    0.2082
  ],
  "KABSIAK": [
    102.0135,
    0.9745
  ],
  "KABKAMPAR": [
    101.2131,
    0.2344
  ],
  "KABROKANHULU": [
    100.4833,
    0.8833
  ],
  "KABBENGKALIS": [
    102.5096,
    0.9838
  ],
  "KABROKANHILIR": [
    100.8251,
    2.166
  ],
  "KABKEPULAUANMERANTI": [
    102.6954,
    0.9749
  ],
  "KOTAPEKANBARU": [
    101.4667,
    0.5333
  ],
  "KOTADUMAI": [
    101.4917,
    1.6159
  ],
  "KABKERINCI": [
    101.5333,
    -2.0333
  ],
  "KABMERANGIN": [
    102.133,
    -2.0693
  ],
  "KABSAROLANGUN": [
    102.65,
    -2.3
  ],
  "KABBATANGHARI": [
    103.1167,
    -1.75
  ],
  "KABMUAROJAMBI": [
    103.8216,
    -1.5521
  ],
  "KABTANJUNGJABUNGTIMUR": [
    103.6175,
    -1.132
  ],
  "KABTANJUNGJABUNGBARAT": [
    103.244,
    -1.1544
  ],
  "KABTEBO": [
    102.3747,
    -1.4558
  ],
  "KABBUNGO": [
    101.96,
    -1.5022
  ],
  "KOTAJAMBI": [
    103.65,
    -1.6167
  ],
  "KOTASUNGAIPENUH": [
    101.3217,
    -2.109
  ],
  "KABOGANKOMERINGULU": [
    104.0333,
    -4.1333
  ],
  "KABOGANKOMERINGILIR": [
    105.3667,
    -3.3667
  ],
  "KABMUARAENIM": [
    103.6141,
    -4.2327
  ],
  "KABLAHAT": [
    103.5428,
    -3.7864
  ],
  "KABMUSIRAWAS": [
    103.2,
    -3.0833
  ],
  "KABMUSIBANYUASIN": [
    103.75,
    -2.4167
  ],
  "KABBANYUASIN": [
    104.3831,
    -2.8833
  ],
  "KABOGANKOMERINGULUSELATAN": [
    104.0066,
    -4.6573
  ],
  "KABOGANKOMERINGULUTIMUR": [
    104.7521,
    -3.8568
  ],
  "KABOGANILIR": [
    104.6273,
    -3.4319
  ],
  "KABEMPATLAWANG": [
    99.0926,
    3.2267
  ],
  "KABPENUKALABABLEMATANGILIR": [
    104.0872,
    -3.2134
  ],
  "KABMUSIRAWASUTARA": [
    103.2935,
    -2.4853
  ],
  "KOTAPALEMBANG": [
    104.7167,
    -3
  ],
  "KOTAPRABUMULIH": [
    104.2229,
    -3.462
  ],
  "KOTAPAGARALAM": [
    103.2682,
    -4.1306
  ],
  "KOTALUBUKLINGGAU": [
    102.855,
    -3.2931
  ],
  "KABBENGKULUSELATAN": [
    103.0333,
    -4.35
  ],
  "KABREJANGLEBONG": [
    102.7167,
    -3.4333
  ],
  "KABBENGKULUUTARA": [
    102.05,
    -3.3333
  ],
  "KABKAUR": [
    103.3611,
    -4.7818
  ],
  "KABSELUMA": [
    102.4743,
    -3.9664
  ],
  "KABMUKOMUKO": [
    101.5477,
    -3.0744
  ],
  "KABLEBONG": [
    102.3349,
    -3.2428
  ],
  "KABKEPAHIANG": [
    102.5642,
    -3.6019
  ],
  "KABBENGKULUTENGAH": [
    102.1262,
    -3.2068
  ],
  "KOTABENGKULU": [
    102.3167,
    -3.8167
  ],
  "KABLAMPUNGBARAT": [
    104.1931,
    -5.149
  ],
  "KABTANGGAMUS": [
    104.6235,
    -5.3851
  ],
  "KABLAMPUNGSELATAN": [
    104.9877,
    -5.4531
  ],
  "KABLAMPUNGTIMUR": [
    105.68,
    -5.1027
  ],
  "KABLAMPUNGTENGAH": [
    105.2667,
    -4.8667
  ],
  "KABLAMPUNGUTARA": [
    104.8,
    -4.8167
  ],
  "KABWAYKANAN": [
    104.5275,
    -4.447
  ],
  "KABTULANGBAWANG": [
    105.58,
    -4.206
  ],
  "KABPESAWARAN": [
    105.179,
    -5.4298
  ],
  "KABPRINGSEWU": [
    104.9345,
    -5.4221
  ],
  "KABMESUJI": [
    105.4013,
    -4.0439
  ],
  "KABTULANGBAWANGBARAT": [
    105.0444,
    -4.4398
  ],
  "KABPESISIRBARAT": [
    103.9398,
    -5.1932
  ],
  "KOTABANDARLAMPUNG": [
    105.25,
    -5.4167
  ],
  "KOTAMETRO": [
    105.2995,
    -5.1186
  ],
  "KABBANGKA": [
    105.9333,
    -1.9167
  ],
  "KABBELITUNG": [
    107.7,
    -2.8667
  ],
  "KABBANGKABARAT": [
    105.5374,
    -1.9584
  ],
  "KABBANGKATENGAH": [
    106.1142,
    -2.3399
  ],
  "KABBANGKASELATAN": [
    106.0126,
    -2.668
  ],
  "KABBELITUNGTIMUR": [
    108.1522,
    -2.9627
  ],
  "KOTAPANGKALPINANG": [
    106.1333,
    -2.1333
  ],
  "KABKARIMUN": [
    103.4191,
    0.8076
  ],
  "KABBINTAN": [
    104.6194,
    0.95
  ],
  "KABNATUNA": [
    107.9764,
    4.7142
  ],
  "KABLINGGA": [
    104.6167,
    0.2
  ],
  "KABKEPULAUANANAMBAS": [
    106,
    3
  ],
  "KOTABATAM": [
    104.0285,
    1.0521
  ],
  "KOTATANJUNGPINANG": [
    104.4433,
    0.9168
  ],
  "KABKEPULAUANSERIBU": [
    106.5527,
    -5.5985
  ],
  "KOTAJAKARTASELATAN": [
    106.8135,
    -6.266
  ],
  "KOTAJAKARTATIMUR": [
    106.884,
    -6.2521
  ],
  "KOTAJAKARTAPUSAT": [
    106.8403,
    -6.1777
  ],
  "KOTAJAKARTABARAT": [
    106.7673,
    -6.1676
  ],
  "KOTAJAKARTAUTARA": [
    106.8823,
    -6.1339
  ],
  "KABBOGOR": [
    106.7167,
    -6.5833
  ],
  "KABSUKABUMI": [
    106.7,
    -7.0667
  ],
  "KABCIANJUR": [
    107.0831,
    -6.7725
  ],
  "KABBANDUNG": [
    107.6,
    -7.1
  ],
  "KABGARUT": [
    107.7667,
    -7.3833
  ],
  "KABTASIKMALAYA": [
    108.1333,
    -7.5
  ],
  "KABCIAMIS": [
    108.4167,
    -7.2833
  ],
  "KABKUNINGAN": [
    108.55,
    -7
  ],
  "KABCIREBON": [
    108.5667,
    -6.8
  ],
  "KABMAJALENGKA": [
    108.2833,
    -6.8167
  ],
  "KABSUMEDANG": [
    107.9833,
    -6.8167
  ],
  "KABINDRAMAYU": [
    108.1667,
    -6.45
  ],
  "KABSUBANG": [
    107.7025,
    -6.5083
  ],
  "KABPURWAKARTA": [
    107.45,
    -6.5833
  ],
  "KABKARAWANG": [
    107.4167,
    -6.2667
  ],
  "KABBEKASI": [
    107.1083,
    -6.2467
  ],
  "KABBANDUNGBARAT": [
    107.4833,
    -6.8333
  ],
  "KABPANGANDARAN": [
    108.6404,
    -7.6673
  ],
  "KOTABOGOR": [
    106.8,
    -6.5917
  ],
  "KOTASUKABUMI": [
    106.9333,
    -6.95
  ],
  "KOTABANDUNG": [
    107.6244,
    -6.9175
  ],
  "KOTACIREBON": [
    108.55,
    -6.75
  ],
  "KOTABEKASI": [
    106.9833,
    -6.2833
  ],
  "KOTADEPOK": [
    106.8167,
    -6.4
  ],
  "KOTACIMAHI": [
    107.55,
    -6.8917
  ],
  "KOTATASIKMALAYA": [
    108.2167,
    -7.35
  ],
  "KOTABANJAR": [
    108.5321,
    -7.37
  ],
  "KABCILACAP": [
    108.9886,
    -7.5742
  ],
  "KABBANYUMAS": [
    109.1667,
    -7.45
  ],
  "KABPURBALINGGA": [
    109.3503,
    -7.2842
  ],
  "KABBANJARNEGARA": [
    109.5875,
    -7.3511
  ],
  "KABKEBUMEN": [
    109.6606,
    -7.6392
  ],
  "KABPURWOREJO": [
    109.9667,
    -7.7
  ],
  "KABWONOSOBO": [
    109.9267,
    -7.3614
  ],
  "KABMAGELANG": [
    110.1619,
    -7.4275
  ],
  "KABBOYOLALI": [
    110.7,
    -7.5
  ],
  "KABKLATEN": [
    110.6167,
    -7.6833
  ],
  "KABSUKOHARJO": [
    110.8333,
    -7.6833
  ],
  "KABWONOGIRI": [
    111,
    -7.9167
  ],
  "KABKARANGANYAR": [
    111.0625,
    -7.6281
  ],
  "KABSRAGEN": [
    110.935,
    -7.4128
  ],
  "KABGROBOGAN": [
    110.9167,
    -7.1167
  ],
  "KABBLORA": [
    111.3833,
    -7.0667
  ],
  "KABREMBANG": [
    111.4667,
    -6.7833
  ],
  "KABPATI": [
    111.1,
    -6.7667
  ],
  "KABKUDUS": [
    110.8667,
    -6.8
  ],
  "KABJEPARA": [
    110.7667,
    -6.5833
  ],
  "KABDEMAK": [
    110.6122,
    -6.8993
  ],
  "KABSEMARANG": [
    110.4414,
    -7.2067
  ],
  "KABTEMANGGUNG": [
    110.1167,
    -7.25
  ],
  "KABKENDAL": [
    110.1685,
    -7.0256
  ],
  "KABBATANG": [
    109.8833,
    -7.0333
  ],
  "KABPEKALONGAN": [
    109.624,
    -7.0319
  ],
  "KABPEMALANG": [
    109.4,
    -7.0333
  ],
  "KABTEGAL": [
    109.1667,
    -7.0333
  ],
  "KABBREBES": [
    108.9,
    -7.05
  ],
  "KOTAMAGELANG": [
    110.225,
    -7.5
  ],
  "KOTASURAKARTA": [
    110.8167,
    -7.55
  ],
  "KOTASALATIGA": [
    110.4833,
    -7.3328
  ],
  "KOTASEMARANG": [
    110.3833,
    -7.0333
  ],
  "KOTAPEKALONGAN": [
    109.6833,
    -6.9
  ],
  "KOTATEGAL": [
    109.1129,
    -6.8686
  ],
  "KABKULONPROGO": [
    110.0269,
    -7.645
  ],
  "KABBANTUL": [
    110.3667,
    -7.9
  ],
  "KABGUNUNGKIDUL": [
    110.6167,
    -7.9833
  ],
  "KABSLEMAN": [
    110.3233,
    -7.6817
  ],
  "KOTAYOGYAKARTA": [
    110.375,
    -7.8
  ],
  "KABPACITAN": [
    111.1667,
    -8.1333
  ],
  "KABPONOROGO": [
    111.5,
    -7.9333
  ],
  "KABTRENGGALEK": [
    111.6167,
    -8.1667
  ],
  "KABTULUNGAGUNG": [
    111.9167,
    -8.1167
  ],
  "KABBLITAR": [
    112.25,
    -8.1333
  ],
  "KABKEDIRI": [
    112.1667,
    -7.8333
  ],
  "KABMALANG": [
    112.6667,
    -8.1667
  ],
  "KABLUMAJANG": [
    113.15,
    -8.1167
  ],
  "KABJEMBER": [
    113.65,
    -8.25
  ],
  "KABBANYUWANGI": [
    114.2,
    -8.3333
  ],
  "KABBONDOWOSO": [
    113.9834,
    -7.9404
  ],
  "KABSITUBONDO": [
    114.05,
    -7.7167
  ],
  "KABPROBOLINGGO": [
    113.3167,
    -7.8667
  ],
  "KABPASURUAN": [
    112.8333,
    -7.7333
  ],
  "KABSIDOARJO": [
    112.7,
    -7.45
  ],
  "KABMOJOKERTO": [
    112.5,
    -7.55
  ],
  "KABJOMBANG": [
    112.25,
    -7.55
  ],
  "KABNGANJUK": [
    111.9333,
    -7.6
  ],
  "KABMADIUN": [
    111.65,
    -7.6167
  ],
  "KABMAGETAN": [
    111.3592,
    -7.6447
  ],
  "KABNGAWI": [
    111.3344,
    -7.4744
  ],
  "KABBOJONEGORO": [
    111.8,
    -7.25
  ],
  "KABTUBAN": [
    111.9,
    -6.9667
  ],
  "KABLAMONGAN": [
    112.3167,
    -7.1333
  ],
  "KABGRESIK": [
    112.553,
    -7.1933
  ],
  "KABBANGKALAN": [
    112.9333,
    -7.05
  ],
  "KABSAMPANG": [
    113.25,
    -7.05
  ],
  "KABPAMEKASAN": [
    113.5,
    -7.0667
  ],
  "KABSUMENEP": [
    114.3333,
    -7.1167
  ],
  "KOTAKEDIRI": [
    112.0167,
    -7.8333
  ],
  "KOTABLITAR": [
    112.1667,
    -8.1
  ],
  "KOTAMALANG": [
    112.6333,
    -7.975
  ],
  "KOTAPROBOLINGGO": [
    113.2167,
    -7.7833
  ],
  "KOTAPASURUAN": [
    112.9,
    -7.65
  ],
  "KOTAMOJOKERTO": [
    112.4333,
    -7.4667
  ],
  "KOTAMADIUN": [
    111.5333,
    -7.6333
  ],
  "KOTASURABAYA": [
    112.7167,
    -7.2667
  ],
  "KOTABATU": [
    112.5375,
    -7.8327
  ],
  "KABPANDEGLANG": [
    105.75,
    -6.6333
  ],
  "KABLEBAK": [
    106.2167,
    -6.65
  ],
  "KABTANGERANG": [
    106.4667,
    -6.2
  ],
  "KABSERANG": [
    106,
    -6.15
  ],
  "KOTATANGERANG": [
    106.6299,
    -6.1794
  ],
  "KOTACILEGON": [
    106.0167,
    -6.0167
  ],
  "KOTASERANG": [
    106.15,
    -6.1256
  ],
  "KOTATANGERANGSELATAN": [
    106.7124,
    -6.2937
  ],
  "KABJEMBRANA": [
    114.6667,
    -8.3
  ],
  "KABTABANAN": [
    115.0667,
    -8.4333
  ],
  "KABBADUNG": [
    115.2,
    -8.5167
  ],
  "KABGIANYAR": [
    115.2833,
    -8.4667
  ],
  "KABKLUNGKUNG": [
    115.4,
    -8.55
  ],
  "KABBANGLI": [
    115.35,
    -8.2833
  ],
  "KABKARANGASEM": [
    115.5393,
    -8.3891
  ],
  "KABBULELENG": [
    114.9667,
    -8.25
  ],
  "KOTADENPASAR": [
    115.2166,
    -8.6667
  ],
  "KABLOMBOKBARAT": [
    116.1167,
    -8.6958
  ],
  "KABLOMBOKTENGAH": [
    116.3,
    -8.7
  ],
  "KABLOMBOKTIMUR": [
    116.5333,
    -8.5333
  ],
  "KABSUMBAWA": [
    117.3324,
    -8.7439
  ],
  "KABDOMPU": [
    118.4816,
    -8.5094
  ],
  "KABBIMA": [
    118.6167,
    -8.6
  ],
  "KABSUMBAWABARAT": [
    116.9213,
    -8.7516
  ],
  "KABLOMBOKUTARA": [
    116.4015,
    -8.3521
  ],
  "KOTAMATARAM": [
    116.1167,
    -8.5833
  ],
  "KOTABIMA": [
    118.7526,
    -8.4673
  ],
  "KABSUMBABARAT": [
    119.45,
    -9.5667
  ],
  "KABSUMBATIMUR": [
    120.25,
    -9.8833
  ],
  "KABKUPANG": [
    123.8333,
    -9.9167
  ],
  "KABTIMORTENGAHSELATAN": [
    124.4,
    -9.8333
  ],
  "KABTIMORTENGAHUTARA": [
    124.519,
    -9.3314
  ],
  "KABBELU": [
    124.9507,
    -9.4126
  ],
  "KABALOR": [
    124.5667,
    -8.3
  ],
  "KABLEMBATA": [
    123.5523,
    -8.414
  ],
  "KABFLORESTIMUR": [
    122.9682,
    -8.2422
  ],
  "KABSIKKA": [
    122.3667,
    -8.6667
  ],
  "KABENDE": [
    121.6639,
    -8.8406
  ],
  "KABNGADA": [
    121,
    -8.6667
  ],
  "KABMANGGARAI": [
    120.4167,
    -8.5667
  ],
  "KABROTENDAO": [
    123.1205,
    -10.7362
  ],
  "KABMANGGARAIBARAT": [
    119.8828,
    -8.6448
  ],
  "KABSUMBATENGAH": [
    119.6191,
    -9.6294
  ],
  "KABSUMBABARATDAYA": [
    119.0891,
    -9.5622
  ],
  "KABNAGEKEO": [
    121.2096,
    -8.8721
  ],
  "KABMANGGARAITIMUR": [
    120.5976,
    -8.5553
  ],
  "KABSABURAIJUA": [
    121.7889,
    -10.5629
  ],
  "KABMALAKA": [
    124.8948,
    -9.5632
  ],
  "KOTAKUPANG": [
    123.6,
    -10.2167
  ],
  "KABSAMBAS": [
    109.3333,
    1.4167
  ],
  "KABBENGKAYANG": [
    109.6639,
    1.0691
  ],
  "KABLANDAK": [
    109.7592,
    0.4237
  ],
  "KABMEMPAWAH": [
    109.1667,
    0.25
  ],
  "KABSANGGAU": [
    110.45,
    0.2547
  ],
  "KABKETAPANG": [
    110.5,
    -1.5833
  ],
  "KABSINTANG": [
    112.0833,
    -0.0833
  ],
  "KABKAPUASHULU": [
    112.7667,
    0.8167
  ],
  "KABSEKADAU": [
    110.9507,
    0.0348
  ],
  "KABMELAWI": [
    111.698,
    -0.3362
  ],
  "KABKAYONGUTARA": [
    110.7978,
    -1.4371
  ],
  "KABKUBURAYA": [
    109.3373,
    0.0164
  ],
  "KOTAPONTIANAK": [
    109.3667,
    -0.0833
  ],
  "KOTASINGKAWANG": [
    109.001,
    0.9073
  ],
  "KABKOTAWARINGINBARAT": [
    111.7333,
    -2.4
  ],
  "KABKOTAWARINGINTIMUR": [
    112.75,
    -2.0833
  ],
  "KABKAPUAS": [
    114.3833,
    -2.0167
  ],
  "KABBARITOSELATAN": [
    114.7333,
    -1.8667
  ],
  "KABBARITOUTARA": [
    115.1,
    -0.9833
  ],
  "KABSUKAMARA": [
    111.2368,
    -2.6267
  ],
  "KABLAMANDAU": [
    111.2869,
    -1.8383
  ],
  "KABSERUYAN": [
    112.25,
    -2.3333
  ],
  "KABKATINGAN": [
    113.4,
    -2.0667
  ],
  "KABPULANGPISAU": [
    113.8623,
    -3.1186
  ],
  "KABGUNUNGMAS": [
    113.5,
    -0.95
  ],
  "KABBARITOTIMUR": [
    115.1,
    -1.9333
  ],
  "KABMURUNGRAYA": [
    114.2667,
    -0.0167
  ],
  "KOTAPALANGKARAYA": [
    113.7313,
    -1.7698
  ],
  "KABTANAHLAUT": [
    114.8667,
    -3.8833
  ],
  "KABKOTABARU": [
    116,
    -3
  ],
  "KABBANJAR": [
    115.0833,
    -3.3167
  ],
  "KABBARITOKUALA": [
    114.6167,
    -3.0833
  ],
  "KABTAPIN": [
    115.0333,
    -2.9167
  ],
  "KABHULUSUNGAISELATAN": [
    115.2,
    -2.75
  ],
  "KABHULUSUNGAITENGAH": [
    115.4167,
    -2.6167
  ],
  "KABHULUSUNGAIUTARA": [
    115.1333,
    -2.45
  ],
  "KABTABALONG": [
    115.5,
    -1.8833
  ],
  "KABTANAHBUMBU": [
    115.7037,
    -3.4541
  ],
  "KABBALANGAN": [
    115.6292,
    -2.3231
  ],
  "KOTABANJARMASIN": [
    114.591,
    -3.3244
  ],
  "KOTABANJARBARU": [
    114.8333,
    -3.4167
  ],
  "KABPASER": [
    116.2353,
    -1.4352
  ],
  "KABKUTAIBARAT": [
    115.5157,
    -0.5942
  ],
  "KABKUTAIKARTANEGARA": [
    116.9814,
    -0.4402
  ],
  "KABKUTAITIMUR": [
    117.8311,
    1.0377
  ],
  "KABBERAU": [
    117.3,
    2
  ],
  "KABPENAJAMPASERUTARA": [
    116.8333,
    -1.25
  ],
  "KABMAHAKAMHULU": [
    115.3805,
    0.3782
  ],
  "KOTABALIKPAPAN": [
    116.8833,
    -1.1667
  ],
  "KOTASAMARINDA": [
    117.1833,
    -0.4333
  ],
  "KOTABONTANG": [
    117.496,
    0.1253
  ],
  "KABMALINAU": [
    115.6833,
    2.45
  ],
  "KABBULUNGAN": [
    117.1667,
    3
  ],
  "KABTANATIDUNG": [
    117.25,
    3.55
  ],
  "KABNUNUKAN": [
    116.7,
    4.1333
  ],
  "KOTATARAKAN": [
    117.6,
    3.3667
  ],
  "KABBOLAANGMONGONDOW": [
    124.0833,
    0.75
  ],
  "KABMINAHASA": [
    124.83,
    1.2537
  ],
  "KABKEPULAUANSANGIHE": [
    125.55,
    3.5
  ],
  "KABKEPULAUANTALAUD": [
    126.7809,
    4.3118
  ],
  "KABMINAHASASELATAN": [
    124.5971,
    1.2129
  ],
  "KABMINAHASAUTARA": [
    124.96,
    1.4025
  ],
  "KABBOLAANGMONGONDOWUTARA": [
    123.4177,
    0.7853
  ],
  "KABSIAUTAGULANDANGBIARO": [
    125.3751,
    2.1173
  ],
  "KABMINAHASATENGGARA": [
    124.7925,
    1.0563
  ],
  "KABBOLAANGMONGONDOWSELATAN": [
    123.7596,
    0.4091
  ],
  "KABBOLAANGMONGONDOWTIMUR": [
    124.5026,
    0.7207
  ],
  "KOTAMANADO": [
    124.8833,
    1.5167
  ],
  "KOTABITUNG": [
    125.15,
    1.4833
  ],
  "KOTATOMOHON": [
    124.834,
    1.3131
  ],
  "KOTAKOTAMOBAGU": [
    124.3268,
    0.6892
  ],
  "KABBANGGAIKEPULAUAN": [
    123.5488,
    -1.6424
  ],
  "KABBANGGAI": [
    122.8892,
    -1.2835
  ],
  "KABMOROWALI": [
    121.2547,
    -1.8934
  ],
  "KABPOSO": [
    120.5,
    -1.65
  ],
  "KABDONGGALA": [
    119.85,
    -0.5833
  ],
  "KABTOLITOLI": [
    120.8864,
    1.3086
  ],
  "KABBUOL": [
    120.75,
    0.75
  ],
  "KABPARIGIMOUTONG": [
    120.1784,
    0.3368
  ],
  "KABTOJOUNAUNA": [
    121.482,
    -1.2036
  ],
  "KABSIGI": [
    119.9669,
    -1.385
  ],
  "KABBANGGAILAUT": [
    123.4939,
    -1.6184
  ],
  "KABMOROWALIUTARA": [
    121.2465,
    -1.7207
  ],
  "KOTAPALU": [
    119.9,
    -0.8697
  ],
  "KABKEPULAUANSELAYAR": [
    120.8,
    -6.8167
  ],
  "KABBULUKUMBA": [
    120.2333,
    -5.4167
  ],
  "KABBANTAENG": [
    119.9833,
    -5.4833
  ],
  "KABJENEPONTO": [
    119.7333,
    -5.6333
  ],
  "KABTAKALAR": [
    119.5167,
    -5.4167
  ],
  "KABGOWA": [
    119.75,
    -5.3167
  ],
  "KABSINJAI": [
    120.15,
    -5.2167
  ],
  "KABMAROS": [
    119.7167,
    -5.05
  ],
  "KABPANGKAJENEDANKEPULAUAN": [
    119.5506,
    -4.7827
  ],
  "KABBARRU": [
    119.6833,
    -4.4333
  ],
  "KABBONE": [
    120.1333,
    -4.7
  ],
  "KABSOPPENG": [
    119.89,
    -4.3842
  ],
  "KABWAJO": [
    120.1667,
    -4
  ],
  "KABSIDENRENGRAPPANG": [
    119.9667,
    -3.85
  ],
  "KABPINRANG": [
    119.6,
    -3.6167
  ],
  "KABENREKANG": [
    119.8667,
    -3.5
  ],
  "KABLUWU": [
    121.3242,
    -2.5577
  ],
  "KABTANATORAJA": [
    119.7965,
    -3.0024
  ],
  "KABLUWUUTARA": [
    120.25,
    -2.6
  ],
  "KABLUWUTIMUR": [
    120.3978,
    -2.5096
  ],
  "KABTORAJAUTARA": [
    119.7922,
    -2.9274
  ],
  "KOTAMAKASSAR": [
    119.45,
    -5.15
  ],
  "KOTAPAREPARE": [
    119.65,
    -4.0333
  ],
  "KOTAPALOPO": [
    120.1108,
    -2.9784
  ],
  "KABBUTON": [
    122.5833,
    -5.3167
  ],
  "KABMUNA": [
    122.6667,
    -4.9667
  ],
  "KABKONAWE": [
    122.0882,
    -3.9172
  ],
  "KABKOLAKA": [
    121.6667,
    -4.0833
  ],
  "KABKONAWESELATAN": [
    122.4485,
    -4.1919
  ],
  "KABBOMBANA": [
    121.8164,
    -4.6257
  ],
  "KABWAKATOBI": [
    123.5948,
    -5.3193
  ],
  "KABKOLAKAUTARA": [
    121.1243,
    -3.1045
  ],
  "KABBUTONUTARA": [
    122.9301,
    -5.0146
  ],
  "KABKONAWEUTARA": [
    121.9908,
    -3.4155
  ],
  "KABKOLAKATIMUR": [
    121.8617,
    -4.0181
  ],
  "KABKONAWEKEPULAUAN": [
    123.1018,
    -4.1166
  ],
  "KABMUNABARAT": [
    122.4833,
    -4.8333
  ],
  "KABBUTONTENGAH": [
    122.3333,
    -5.3167
  ],
  "KABBUTONSELATAN": [
    122.7,
    -5.5667
  ],
  "KOTAKENDARI": [
    122.5,
    -3.9833
  ],
  "KOTABAUBAU": [
    122.6166,
    -5.477
  ],
  "KABBOALEMO": [
    122.3568,
    0.6269
  ],
  "KABGORONTALO": [
    122.2337,
    0.5728
  ],
  "KABPOHUWATO": [
    121.5958,
    0.7098
  ],
  "KABBONEBOLANGO": [
    123.275,
    0.503
  ],
  "KABGORONTALOUTARA": [
    122.3167,
    0.77
  ],
  "KOTAGORONTALO": [
    123.1,
    0.5333
  ],
  "KABMAJENE": [
    118.8667,
    -3.15
  ],
  "KABPOLEWALIMANDAR": [
    119.1667,
    -3.3
  ],
  "KABMAMASA": [
    119.3063,
    -2.9649
  ],
  "KABMAMUJU": [
    119.4167,
    -2.5
  ],
  "KABMAMUJUUTARA": [
    119.4214,
    -1.5164
  ],
  "KABMAMUJUTENGAH": [
    119.2662,
    -2.8212
  ],
  "KABMALUKUTENGGARABARAT": [
    131.38,
    -7.6119
  ],
  "KABMALUKUTENGGARA": [
    132.7333,
    -5.75
  ],
  "KABMALUKUTENGAH": [
    128.9675,
    -3.2917
  ],
  "KABBURU": [
    126.6841,
    -3.3277
  ],
  "KABKEPULAUANARU": [
    134.4699,
    -6.1706
  ],
  "KABSERAMBAGIANBARAT": [
    128.43,
    -3.1027
  ],
  "KABSERAMBAGIANTIMUR": [
    130.3917,
    -3.3985
  ],
  "KABMALUKUBARATDAYA": [
    126.1739,
    -7.8296
  ],
  "KABBURUSELATAN": [
    126.5927,
    -3.5219
  ],
  "KOTAAMBON": [
    128.1833,
    -3.7
  ],
  "KOTATUAL": [
    132.7493,
    -5.643
  ],
  "KABHALMAHERABARAT": [
    127.5526,
    1.4171
  ],
  "KABHALMAHERATENGAH": [
    128.25,
    0.4806
  ],
  "KABKEPULAUANSULA": [
    125.6905,
    -1.8646
  ],
  "KABHALMAHERASELATAN": [
    127.9083,
    -0.3955
  ],
  "KABHALMAHERAUTARA": [
    128.0078,
    1.7319
  ],
  "KABHALMAHERATIMUR": [
    128.4863,
    1.3352
  ],
  "KABPULAUMOROTAI": [
    128.4055,
    2.1992
  ],
  "KABPULAUTALIABU": [
    124.7899,
    -1.8458
  ],
  "KOTATERNATE": [
    127.3102,
    0.8962
  ],
  "KOTATIDOREKEPULAUAN": [
    127.5698,
    0.6096
  ],
  "KABFAKFAK": [
    132.2961,
    -2.9264
  ],
  "KABKAIMANA": [
    133.7745,
    -3.6609
  ],
  "KABTELUKWONDAMA": [
    134.5,
    -2.7
  ],
  "KABTELUKBINTUNI": [
    133.3311,
    -1.8804
  ],
  "KABMANOKWARI": [
    133.75,
    -0.9
  ],
  "KABSORONGSELATAN": [
    132.2864,
    -1.505
  ],
  "KABSORONG": [
    131.5,
    -1.1667
  ],
  "KABRAJAAMPAT": [
    130,
    -0.5
  ],
  "KABTAMBRAUW": [
    132.4896,
    -0.6051
  ],
  "KABMAYBRAT": [
    132.3509,
    -1.2155
  ],
  "KABMANOKWARISELATAN": [
    133.9673,
    -1.0798
  ],
  "KABPEGUNUNGANARFAK": [
    133.8959,
    -0.9352
  ],
  "KOTASORONG": [
    131.2515,
    -0.8651
  ],
  "KABMERAUKE": [
    139.6667,
    -7.6667
  ],
  "KABJAYAWIJAYA": [
    139.0833,
    -4.0833
  ],
  "KABJAYAPURA": [
    139.95,
    -3
  ],
  "KABNABIRE": [
    135.5551,
    -3.5402
  ],
  "KABKEPULAUANYAPEN": [
    136.2772,
    -1.7877
  ],
  "KABBIAKNUMFOR": [
    136,
    -1.0333
  ],
  "KABPANIAI": [
    136.6,
    -3.9
  ],
  "KABPUNCAKJAYA": [
    137.439,
    -3.6724
  ],
  "KABMIMIKA": [
    136.5656,
    -4.5436
  ],
  "KABBOVENDIGOEL": [
    140.3635,
    -5.7052
  ],
  "KABMAPPI": [
    139.3444,
    -6.4997
  ],
  "KABASMAT": [
    138.4634,
    -5.3795
  ],
  "KABYAHUKIMO": [
    139.584,
    -4.604
  ],
  "KABPEGUNUNGANBINTANG": [
    140.2954,
    -4.5217
  ],
  "KABTOLIKARA": [
    137.417,
    -3.4266
  ],
  "KABSARMI": [
    139.0833,
    -2.4167
  ],
  "KABKEEROM": [
    140.6167,
    -3.3
  ],
  "KABWAROPEN": [
    137.0184,
    -2.286
  ],
  "KABSUPIORI": [
    135.6111,
    -0.7388
  ],
  "KABMAMBERAMORAYA": [
    137.7823,
    -2.2356
  ],
  "KABNDUGA": [
    138.1009,
    -4.4509
  ],
  "KABLANNYJAYA": [
    138.2877,
    -3.9124
  ],
  "KABMAMBERAMOTENGAH": [
    138.4524,
    -2.4606
  ],
  "KABYALIMO": [
    138.4731,
    -3.8604
  ],
  "KABPUNCAK": [
    137.097,
    -4.142
  ],
  "KABDOGIYAI": [
    135.4394,
    -4.0319
  ],
  "KABINTANJAYA": [
    136.7084,
    -3.4102
  ],
  "KABDEIYAI": [
    135.9503,
    -3.9474
  ],
  "KOTAJAYAPURA": [
    140.7778,
    -2.6465
  ],
  "MAMUJU": [
    119.4167,
    -2.5
  ],
  "KABKUTAIKERTANEGARA": [
    116.9814,
    -0.4402
  ]
};

/**
 * Normalized overseas city name -> [longitude, latitude] lookup (regions 51-59).
 * Includes alternate and standard spellings.
 */
const OVERSEAS_CITY_COORDS_BY_NORM_NAME: Record<string, [number, number]> = {
  // 51 - Amerika Utara
  "SANFRANSISCO": [-122.4194, 37.7749],
  "SANFRANCISCO": [-122.4194, 37.7749],
  "WASHINGTON": [-77.0369, 38.9072],
  "WASHINGTONDC": [-77.0369, 38.9072],
  "NEWYORK": [-74.006, 40.7128],
  "LOSANGELES": [-118.2437, 34.0522],
  "CHICAGO": [-87.6298, 41.8781],
  "HOUSTON": [-95.3698, 29.7604],
  "OTTAWA": [-75.6972, 45.4215],
  "TORONTO": [-79.3832, 43.6532],
  "VANCOUVER": [-123.1207, 49.2827],
  "MEXICOCITY": [-99.1332, 19.4326],
  "HAVANA": [-82.3666, 23.1136],
  // 52 - Amerika Selatan
  "BRAZILIA": [-47.8825, -15.7942],
  "BRASILIA": [-47.8825, -15.7942],
  "BUENOSAIRES": [-58.3816, -34.6037],
  "SANTIAGO": [-70.6693, -33.4489],
  "LIMA": [-77.0428, -12.0464],
  "BOGOTA": [-74.0721, 4.711],
  "CARACAS": [-66.9036, 10.4806],
  "QUITO": [-78.4678, -0.1807],
  "PARAMARIBO": [-55.2038, 5.852],
  "PANAMACITY": [-79.5199, 8.9824],
  // 53 - Eropa Barat
  "LONDON": [-0.1276, 51.5072],
  "PARIS": [2.3522, 48.8566],
  "MARSEILLE": [5.3698, 43.2965],
  "BERLIN": [13.405, 52.52],
  "FRANKFURT": [8.6821, 50.1109],
  "HAMBURG": [9.9937, 53.5511],
  "DENHAAG": [4.3007, 52.0705],
  "THEHAGUE": [4.3007, 52.0705],
  "BRUSSELS": [4.3517, 50.8503],
  "BRUSSEL": [4.3517, 50.8503],
  "ROMA": [12.4964, 41.9028],
  "ROME": [12.4964, 41.9028],
  "VATIKAN": [12.4534, 41.9029],
  "VATICAN": [12.4534, 41.9029],
  "MADRID": [-3.7038, 40.4168],
  "LISBON": [-9.1393, 38.7223],
  "LISABON": [-9.1393, 38.7223],
  "JENEWA": [6.1432, 46.2044],
  "GENEVA": [6.1432, 46.2044],
  "BERN": [7.4474, 46.948],
  "WINA": [16.3738, 48.2082],
  "VIENNA": [16.3738, 48.2082],
  "STOCKHOLM": [18.0686, 59.3293],
  "OSLO": [10.7522, 59.9139],
  "KOPENHAGEN": [12.5683, 55.6761],
  "COPENHAGEN": [12.5683, 55.6761],
  "HELSINKI": [24.9384, 60.1699],
  "ATENA": [23.7275, 37.9838],
  "ATHENS": [23.7275, 37.9838],
  // 54 - Eropa Timur
  "MOSKOW": [37.6173, 55.7558],
  "MOSCOW": [37.6173, 55.7558],
  "WARSAWA": [21.0122, 52.2297],
  "WARSAW": [21.0122, 52.2297],
  "PRAHA": [14.4378, 50.0755],
  "PRAGUE": [14.4378, 50.0755],
  "BUDAPEST": [19.0402, 47.4979],
  "KYIV": [30.5234, 50.4501],
  "KIEV": [30.5234, 50.4501],
  "BEOGRAD": [20.4489, 44.7866],
  "BELGRADE": [20.4489, 44.7866],
  "BUKARES": [26.1025, 44.4268],
  "BUCHAREST": [26.1025, 44.4268],
  "SOFIA": [23.3219, 42.6977],
  "BRATISLAVA": [17.1077, 48.1486],
  "ZAGREB": [15.9819, 45.815],
  "SARAJEVO": [18.4131, 43.8563],
  "BAKU": [49.8671, 40.4093],
  // 55 - Afrika
  "KAIRO": [31.2357, 30.0444],
  "CAIRO": [31.2357, 30.0444],
  "RABAT": [-6.8498, 34.0209],
  "ALJIR": [3.0588, 36.7538],
  "ALGIERS": [3.0588, 36.7538],
  "TUNIS": [10.1815, 36.8065],
  "TRIPOLI": [13.1913, 32.8872],
  "KHARTOUM": [32.5599, 15.5007],
  "ADDISABABA": [38.7578, 9.0054],
  "NAIROBI": [36.8219, -1.2921],
  "PRETORIA": [28.2293, -25.7479],
  "CAPETOWN": [18.4241, -33.9249],
  "ABUJA": [7.3986, 9.0765],
  "DAKAR": [-17.4677, 14.7167],
  "WINDHOEK": [17.0658, -22.5609],
  "HARARE": [31.0335, -17.8252],
  "DARESSALAAM": [39.2083, -6.7924],
  "MAPUTO": [32.5732, -25.9692],
  "ANTANANARIVO": [47.5079, -18.8792],
  "YAOUNDE": [11.5021, 3.848],
  // 56 - Asia Tengah, Selatan & Timur
  "MUMBAY": [72.8777, 19.076],
  "MUMBAI": [72.8777, 19.076],
  "NEWDELHI": [77.209, 28.6139],
  "BEIJING": [116.4074, 39.9042],
  "SHANGHAI": [121.4737, 31.2304],
  "GUANGZHOU": [113.2644, 23.1291],
  "HONGKONG": [114.1694, 22.3193],
  "TAIPEI": [121.5654, 25.033],
  "TOKYO": [139.6917, 35.6895],
  "OSAKA": [135.5023, 34.6937],
  "SEOUL": [126.978, 37.5665],
  "PYONGYANG": [125.7625, 39.0392],
  "ISLAMABAD": [73.0479, 33.6844],
  "KARACHI": [67.0011, 24.8607],
  "DHAKA": [90.4125, 23.8103],
  "COLOMBO": [79.8612, 6.9271],
  "KOLOMBO": [79.8612, 6.9271],
  "TASHKENT": [69.2401, 41.2995],
  "ASTANA": [71.4491, 51.1694],
  "KABUL": [69.2075, 34.5553],
  // 57 - Asia Barat & Timur Tengah
  "ANKARA": [32.8597, 39.9334],
  "ISTANBUL": [28.9784, 41.0082],
  "RIYADH": [46.6753, 24.7136],
  "JEDDAH": [39.1925, 21.4858],
  "ABUDHABI": [54.3773, 24.4539],
  "DUBAI": [55.2708, 25.2048],
  "DOHA": [51.531, 25.2854],
  "KUWAIT": [47.9774, 29.3759],
  "KUWAITCITY": [47.9774, 29.3759],
  "MANAMA": [50.586, 26.2285],
  "MUSCAT": [58.4059, 23.588],
  "AMMAN": [35.9106, 31.9539],
  "BEIRUT": [35.5018, 33.8938],
  "DAMASKUS": [36.2765, 33.5138],
  "DAMASCUS": [36.2765, 33.5138],
  "BAGHDAD": [44.3661, 33.3152],
  "TEHERAN": [51.389, 35.6892],
  "TEHRAN": [51.389, 35.6892],
  // 58 - Asia Tenggara
  "HANOI": [105.8342, 21.0278],
  "HOCHIMINH": [106.6297, 10.8231],
  "HOCHIMINHCITY": [106.6297, 10.8231],
  "KUALALUMPUR": [101.6869, 3.139],
  "SINGAPURA": [103.8198, 1.3521],
  "SINGAPORE": [103.8198, 1.3521],
  "BANGKOK": [100.5018, 13.7563],
  "SONGKHLA": [100.5951, 7.1897],
  "MANILA": [120.9842, 14.5995],
  "DAVAO": [125.6128, 7.1907],
  "DAVAOCITY": [125.6128, 7.1907],
  "BANDARSERIBEGAWAN": [114.9401, 4.9031],
  "PHNOMPENH": [104.9282, 11.5564],
  "VIENTIANE": [102.6331, 17.9757],
  "YANGON": [96.1951, 16.8661],
  "DILI": [125.5736, -8.5569],
  "KUCHING": [110.3592, 1.5533],
  "KOTAKINABALU": [116.0735, 5.9804],
  "PENANG": [100.3327, 5.4141],
  "JOHORBAHRU": [103.7414, 1.4927],
  "TAWAU": [117.8871, 4.2448],
  // 59 - Oseania & Pasifik
  "CANBERRA": [149.13, -35.2809],
  "SYDNEY": [151.2093, -33.8688],
  "MELBOURNE": [144.9631, -37.8136],
  "PERTH": [115.8605, -31.9505],
  "DARWIN": [130.8456, -12.4634],
  "WELLINGTON": [174.7762, -41.2865],
  "SUVA": [178.4419, -18.1416],
  "PORTMORESBY": [147.1803, -9.4438],
  "VANIMO": [141.3046, -2.6837],
  "NOUMEA": [166.4416, -22.2758],
};

function normalizeKabkotaName(name: string): string {
  return name
    .toUpperCase()
    .replace(/^KABUPATEN\s+/, "KAB ")
    .replace(/^KAB\.\s*/, "KAB ")
    .replace(/^KOTA\s+ADMINISTRASI\s+/, "KOTA ")
    .replace(/^KOTA\s+/, "KOTA ")
    .replace(/[^A-Z0-9]/g, "");
}

export function formatKabkotaDisplayName(rawName: string, kabkotaCode: string, provinceName: string): string {
  const trimmed = rawName.trim();
  if (kabkotaCode === "00" || !trimmed) {
    return `Province Level (${provinceName})`;
  }
  return trimmed
    .toLowerCase()
    .split(" ")
    .map((w) => {
      if (w === "kab.") return "Kab.";
      if (w === "kota") return "Kota";
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

export function getKabkotaCoordinates(
  provinceCode: string,
  kabkotaCode: string,
  kabkotaName: string,
): [number, number] {
  if (kabkotaCode !== "00" && kabkotaName) {
    const norm = normalizeKabkotaName(kabkotaName);
    const hit =
      KABKOTA_COORDS_BY_NORM_NAME[norm] ??
      OVERSEAS_CITY_COORDS_BY_NORM_NAME[norm];
    if (hit) return hit;
  }
  return getProvinceGeo(provinceCode).coordinates;
}

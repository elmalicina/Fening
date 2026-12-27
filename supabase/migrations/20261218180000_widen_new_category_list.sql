alter table public.price_submissions
  drop constraint price_submissions_new_category_check,
  add constraint price_submissions_new_category_check
    check (new_category is null or new_category in (
      'mlijeko', 'jogurt', 'kefir', 'sir', 'vrhnje', 'kajmak',
      'maslac', 'jaja', 'meso', 'mesnaprerada', 'riba', 'voce',
      'povrce', 'suhovoce', 'hljeb', 'peciva', 'brasno', 'riza',
      'tjestenina', 'griz', 'pahuljice', 'secer', 'so', 'ulje',
      'sirce', 'zacini', 'namazi', 'med', 'konzerve', 'pecenje',
      'gotovajela', 'voda', 'sokovi', 'gazirana', 'kafa', 'caj',
      'kakao', 'biljni', 'proteinski', 'cokolada', 'bombone', 'keksi',
      'grickalice', 'ciscenje', 'higijena', 'papirna', 'ljubimci', 'kucanstvo',
      'djecija', 'ostalo'));

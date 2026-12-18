-- Two levels of categories (main category and subcategory): a submitted new
-- Product can now be filed under any subcategory, not only the first 14
-- categories. The ids are the ones in src/lib/categories.ts.
-- Apply with the Supabase CLI (see bundle/decisions/supabase-cli-migrations.md).
-- Only the allowed list of one column changes; no data and no rights change.
-- Whenever a category is added to src/lib/categories.ts, a new migration like
-- this one must add its id here.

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

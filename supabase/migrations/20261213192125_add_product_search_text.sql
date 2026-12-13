-- Ticket 07: search Products without typing č, ć, š, ž, đ.
--
-- search_text is filled in by the database from name, brand and category:
-- lowercase, without diacritics, and with "đ", "dj" and "d" treated as the same.
-- The app must treat the search words the same way.
-- No index: the products table is small.
alter table public.products
  add column search_text text generated always as (
    replace(
      lower(translate(name || ' ' || coalesce(brand, '') || ' ' || category,
                      'čćšžđČĆŠŽĐ', 'ccszdccszd')),
      'dj', 'd')
  ) stored;

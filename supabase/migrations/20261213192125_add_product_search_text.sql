alter table public.products
  add column search_text text generated always as (
    replace(
      lower(translate(name || ' ' || coalesce(brand, '') || ' ' || category,
                      'čćšžđČĆŠŽĐ', 'ccszdccszd')),
      'dj', 'd')
  ) stored;

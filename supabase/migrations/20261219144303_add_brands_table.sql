create table public.brands (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  aliases text[] not null check (cardinality(aliases) > 0),
  created_at timestamptz not null default now()
);

create unique index brands_name_key on public.brands (lower(name));

alter table public.brands enable row level security;

revoke all on table public.brands from anon, authenticated, service_role;

grant select, insert on table public.brands to authenticated;
grant update (aliases) on table public.brands to authenticated;
grant select on table public.brands to service_role;

create policy "Admins read brands"
  on public.brands for select
  to authenticated
  using ((select private.is_admin()));

create policy "Admins add brands"
  on public.brands for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "Admins change brand spellings"
  on public.brands for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

insert into public.brands (name, aliases) values
  ('Meggle', array['meggle']),
  ('Dukat', array['dukat', 'dukatos']),
  ('Vindija', array['vindija']),
  ('Z bregov', array['z bregov']),
  ('Imlek', array['imlek']),
  ('Moja Kravica', array['moja kravica']),
  ('Balans+', array['balans']),
  ('Vitalia', array['vitalia']),
  ('Milkos', array['milkos']),
  ('Natura', array['natura', 'natura milk']),
  ('Mik', array['mik']),
  ('Dodoni', array['dodoni']),
  ('Zelene doline', array['zelene doline', 'zelene dolin']),
  ('Zdenka', array['zdenka']),
  ('Lurpak', array['lurpak']),
  ('Volim', array['volim']),
  ('Biram', array['biram']),
  ('Tropic', array['tropic']),
  ('Agreks', array['agreks']),
  ('Dragojević', array['dragojevic', 'dragoj']),
  ('Agropartner', array['agropartner']),
  ('Farma Ratković', array['farma ratkovic']),
  ('Žitopeka', array['zitopeka']),
  ('Manja', array['manja']),
  ('Klas', array['klas']),
  ('Sentella', array['sentella']),
  ('Danubius', array['danubius']),
  ('Žito-Bačka', array['zito backa']),
  ('Mlin Nezić', array['mlin nezic']),
  ('Fine Food', array['fine food']),
  ('Agragold', array['agragold', 'agrald']),
  ('Brazilas', array['brazilas']),
  ('Bonito', array['bonito']),
  ('Spektar', array['spektar']),
  ('TAK', array['tak']),
  ('Imperijal', array['imperijal']),
  ('Favorit', array['favorit']),
  ('Tuzlanska so', array['tuzlanska', 'tuzla']),
  ('Salbos', array['salbos']),
  ('Panonija', array['panonija']),
  ('Floriol', array['floriol']),
  ('Iskon', array['iskon']),
  ('Zvijezda', array['zvijezda']),
  ('Biomedic', array['biomedic']),
  ('Bimal', array['bimal']),
  ('Oleum', array['oleum']),
  ('Tomico', array['tomico']),
  ('Facile', array['facile']),
  ('Uncle Ben''s', array['uncle bens', 'uncle ben s']),
  ('Briž', array['briz']),
  ('Zlato polje', array['zlato polje']),
  ('Splendor', array['splendor']),
  ('Barilla', array['barilla']),
  ('Pasta Ricco', array['ricco', 'rico', 'pasta ricco', 'pasta rico']),
  ('Filiz', array['filiz']),
  ('Pasta Zara', array['pasta zara']),
  ('Arrighi', array['arrighi']),
  ('Omcafe', array['omcafe']),
  ('Grand Kafa', array['grand']),
  ('Franck', array['franck']),
  ('Nescafe', array['nescafe']),
  ('Jacobs', array['jacobs']),
  ('Zlatna džezva', array['zlatna dzezva']),
  ('Prolom', array['prolom']),
  ('Vlasinska rosa', array['vlasinska rosa']),
  ('Jana', array['jana']),
  ('Vitinka', array['vitinka']),
  ('Radenska', array['radenska']),
  ('Tešanjski kiseljak', array['tesanski kiseljak', 'tesanjski kiseljak']),
  ('Sarajevski kiseljak', array['sarajevski kiseljak']),
  ('Knjaz Miloš', array['knjaz milos']),
  ('Donat', array['donat']);

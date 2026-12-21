-- 0004_catalog_and_badges.sql
-- Expand engagement target types for Book Gallery (story) and Music (music),
-- add DB-managed Catalog tables for superadmin control, and add more badges.

-- 1. Expand target_type check constraints on comments, reviews, and reactions
alter table public.comments
  drop constraint if exists comments_target_type_check;
alter table public.comments
  add constraint comments_target_type_check
  check (target_type in ('post', 'book', 'chapter', 'story', 'music'));

alter table public.reviews
  drop constraint if exists reviews_target_type_check;
alter table public.reviews
  add constraint reviews_target_type_check
  check (target_type in ('book', 'audiobook', 'post', 'story', 'music'));

alter table public.reactions
  drop constraint if exists reactions_target_type_check;
alter table public.reactions
  add constraint reactions_target_type_check
  check (target_type in ('post', 'book', 'comment', 'review', 'chapter', 'story', 'music'));

-- 2. Allow superadmin/admin to create badges and award badges
drop policy if exists "Admins can manage badges" on public.badges;
create policy "Admins can manage badges"
  on public.badges for all
  using (public.current_user_role() in ('superadmin', 'admin'))
  with check (public.current_user_role() in ('superadmin', 'admin'));

drop policy if exists "Admins can award badges" on public.user_badges;
create policy "Admins can award badges"
  on public.user_badges for insert
  with check (public.current_user_role() in ('superadmin', 'admin'));

drop policy if exists "Admins can revoke badges" on public.user_badges;
create policy "Admins can revoke badges"
  on public.user_badges for delete
  using (public.current_user_role() in ('superadmin', 'admin'));

-- Seed additional achievement badges
insert into public.badges (slug, name, description, icon)
values
  ('story-reader', 'Story Critic', 'Reviewed or discussed a piece in the Book Gallery.', 'award'),
  ('music-reviewer', 'Music Enthusiast', 'Reviewed or discussed a track in the Music Gallery.', 'headphones'),
  ('top-contributor', 'Top Contributor', 'Recognized for meaningful community participation.', 'flame'),
  ('verified-supporter', 'Verified Supporter', 'Supported Chi Akomas books, music, or platform.', 'star')
on conflict (slug) do nothing;

-- 3. DB-managed Book Gallery (Contos / Stories)
create table if not exists public.catalog_books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  image_url text not null,
  reading_time integer not null default 2,
  content text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_catalog_books_updated_at on public.catalog_books;
create trigger trg_catalog_books_updated_at
  before update on public.catalog_books
  for each row execute function public.set_updated_at();

alter table public.catalog_books enable row level security;

create policy "Published catalog books are viewable by everyone"
  on public.catalog_books for select
  using (
    is_published = true
    or public.current_user_role() in ('superadmin', 'admin')
  );

create policy "Admins can manage catalog books"
  on public.catalog_books for all
  using (public.current_user_role() in ('superadmin', 'admin'))
  with check (public.current_user_role() in ('superadmin', 'admin'));

-- 4. DB-managed Music Gallery
create table if not exists public.catalog_music (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  image_url text not null,
  release_year text not null default '2026',
  spotify_url text,
  apple_music_url text,
  youtube_url text,
  audiomack_url text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_catalog_music_updated_at on public.catalog_music;
create trigger trg_catalog_music_updated_at
  before update on public.catalog_music
  for each row execute function public.set_updated_at();

alter table public.catalog_music enable row level security;

create policy "Published catalog music is viewable by everyone"
  on public.catalog_music for select
  using (
    is_published = true
    or public.current_user_role() in ('superadmin', 'admin')
  );

create policy "Admins can manage catalog music"
  on public.catalog_music for all
  using (public.current_user_role() in ('superadmin', 'admin'))
  with check (public.current_user_role() in ('superadmin', 'admin'));

-- 5. Seed existing Book Gallery & Music items so they are immediately editable
insert into public.catalog_books (slug, title, excerpt, image_url, reading_time, sort_order)
values
  ('communication', 'Effective Communication', 'Waking up every day in the same square, a man feeds fantasies about an unattainable woman and envies the seemingly perfect life of his rival.', '/images/stories/communication-cover.png', 1, 1),
  ('woman', 'The Woman', 'In love with a waitress, a student transforms a coffee shop routine into a stage for romantic dreams and deep-seated insecurities that are hard to overcome.', '/images/stories/woman-cover.png', 2, 2),
  ('purpose', 'Purpose', 'While waiting for news of her hospitalized father during the pandemic, a domestic worker witnesses firsthand the stark contrast between privilege and suffering.', '/images/stories/purpose-cover.png', 1, 3),
  ('beautiful', 'Beautiful', 'Confined by the limitations imposed by the world around him, a young boy finds an unexpected lesson about freedom in a small bird.', '/images/stories/beautiful-cover.png', 2, 4)
on conflict (slug) do nothing;

insert into public.catalog_music (slug, title, excerpt, image_url, release_year, spotify_url, youtube_url, sort_order)
values
  ('nkiruka', 'Nkiruka', '“Nkeiruka”—an Igbo name meaning “What Lies Ahead Is Greater”—is an uplifting musical expression of optimism, perseverance, and forward movement.', '/images/music/nkiruka-cover.jpg', '2026', 'https://open.spotify.com/album/3ZgtiMzbPgyblzbAm5VZIW', 'https://www.youtube.com/watch?v=mPxeMhZKovQ', 1),
  ('recover', 'Recover', '“Recover” is a stirring anthem of restoration for anyone rebuilding after loss, heartbreak, failure, or hardship.', '/images/music/recover-cover.jpg', '2025', 'https://open.spotify.com/album/516bFH8EVgsUxnfIInnypv', null, 2),
  ('chinecherem', 'Chinecherem', '“Chinecherem”—an Igbo phrase translated as “God Thinks of Me” or “God Remembers Me”—is an intimate testimony of being seen, remembered, and cherished by the Almighty.', '/images/music/chinecherem-cover.jpg', '2024', 'https://open.spotify.com/album/1h62tqDehFdlbQUgdk2lEe', null, 3),
  ('onye-oma', 'Onye Oma (Exceptional)', '“Onye Oma”—meaning “The Good One” in Igbo—is a joyful tribute to God’s extraordinary kindness and generous nature.', '/images/music/onye-oma-cover.jpg', '2023', 'https://open.spotify.com/album/7rB5IFYHQ6FHrKiBx3aZyK', null, 4),
  ('your-name', 'Your Name', '“Your Name” is a powerful worship anthem celebrating the majesty, authority, and unmatched power of God’s name.', '/images/music/your-name-cover.jpg', '2022', 'https://open.spotify.com/album/5FdSDdQyvhubT6W4KHTdxT', null, 5),
  ('worthy', 'Worthy to be praised', '“Worthy to Be Praised” is a heartfelt worship song that exalts God for His greatness, faithfulness, mercy, and unfailing love.', '/images/music/worthy-cover.jpg', '2020', 'https://open.spotify.com/album/7FllmTtyX9jAcv4jNgL53l', null, 6),
  ('odogwu', 'Odogwu', '“Odogwu” is a powerful anthem of praise, honor, and gratitude to God—the mighty Warrior who fights every battle and makes the impossible possible.', '/images/music/odogwu-cover.jpg', '2020', 'https://open.spotify.com/album/6089VeT980wbu1N8BauTH0', null, 7)
on conflict (slug) do nothing;

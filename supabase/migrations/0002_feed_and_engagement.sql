-- 0002_feed_and_engagement.sql
-- Blog/Feed Posts (with Creator Review Workflow), Media, Blocked Words,
-- Comments/Replies, Reactions, Star Reviews, and Participation Badges

do $$ begin
  create type public.post_status as enum (
    'draft',
    'pending_review',
    'approved',
    'published',
    'rejected'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  excerpt text,
  body text not null,
  status public.post_status not null default 'draft',
  reviewed_by uuid references public.profiles(id) on delete set null,
  review_note text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_status_published on public.posts(status, published_at desc);
create index if not exists idx_posts_author on public.posts(author_id);

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  public_url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_post_media_post on public.post_media(post_id, sort_order);

-- Blocked words for automated comment/review filtering
create table if not exists public.blocked_words (
  id uuid primary key default gen_random_uuid(),
  word text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Comments & nested replies
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'book', 'chapter')),
  target_id text not null,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  status text not null default 'visible' check (status in ('visible', 'flagged', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_target on public.comments(target_type, target_id, created_at asc);
create index if not exists idx_comments_parent on public.comments(parent_id);

drop trigger if exists trg_comments_updated_at on public.comments;
create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- Star ratings & written reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('book', 'audiobook', 'post')),
  target_id text not null,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index if not exists idx_reviews_target on public.reviews(target_type, target_id, created_at desc);

drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- Reactions / Likes
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'book', 'comment', 'review', 'chapter')),
  target_id text not null,
  reaction_type text not null check (reaction_type in ('like', 'love', 'insightful')),
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id, reaction_type)
);

create index if not exists idx_reactions_target on public.reactions(target_type, target_id);

-- Participation Badges
create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  icon text not null default 'award',
  created_at timestamptz not null default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

-- Seed initial participation badges
insert into public.badges (slug, name, description, icon)
values
  ('early-member', 'Early Member', 'Joined the Chi Akomas community early.', 'sparkles'),
  ('first-comment', 'First Reflection', 'Shared your first comment in the community.', 'message-square'),
  ('book-reviewer', 'Book Reviewer', 'Left a star rating and review.', 'star'),
  ('conversation-starter', 'Conversation Starter', 'Engaged with 5+ comments or reactions.', 'flame'),
  ('audiobook-pioneer', 'Audiobook Pioneer', 'Joined the Muted Masculinity audiobook waitlist.', 'headphones')
on conflict (slug) do nothing;

-- RLS
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.blocked_words enable row level security;
alter table public.comments enable row level security;
alter table public.reviews enable row level security;
alter table public.reactions enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;

-- Posts RLS
create policy "Published posts are viewable by everyone"
  on public.posts for select
  using (
    status = 'published'
    or author_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'reviewer', 'moderator', 'auditor')
  );

create policy "Creators and admins can create posts"
  on public.posts for insert
  with check (
    auth.uid() = author_id
    and public.current_user_role() in ('superadmin', 'admin', 'creator')
  );

create policy "Authors can update drafts/pending; reviewers & admins can update any"
  on public.posts for update
  using (
    public.current_user_role() in ('superadmin', 'admin', 'reviewer')
    or (author_id = auth.uid() and status in ('draft', 'pending_review', 'rejected'))
  );

create policy "Admins can delete posts"
  on public.posts for delete
  using (public.current_user_role() in ('superadmin', 'admin'));

-- Post Media RLS
create policy "Post media viewable when parent post is viewable"
  on public.post_media for select
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id
        and (
          p.status = 'published'
          or p.author_id = auth.uid()
          or public.current_user_role() in ('superadmin', 'admin', 'reviewer', 'moderator', 'auditor')
        )
    )
  );

create policy "Creators and admins can manage post media"
  on public.post_media for all
  using (public.current_user_role() in ('superadmin', 'admin', 'creator'))
  with check (public.current_user_role() in ('superadmin', 'admin', 'creator'));

-- Blocked Words RLS
create policy "Staff can read blocked words"
  on public.blocked_words for select
  using (public.current_user_role() in ('superadmin', 'admin', 'moderator'));

create policy "Moderators and admins can manage blocked words"
  on public.blocked_words for all
  using (public.current_user_role() in ('superadmin', 'admin', 'moderator'))
  with check (public.current_user_role() in ('superadmin', 'admin', 'moderator'));

-- Comments RLS
create policy "Visible comments are public; staff see all"
  on public.comments for select
  using (
    status = 'visible'
    or user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator', 'auditor')
  );

create policy "Authenticated non-suspended users can comment"
  on public.comments for insert
  with check (
    auth.uid() = user_id
    and not exists (
      select 1 from public.profiles pr where pr.id = auth.uid() and pr.is_suspended = true
    )
  );

create policy "Users can update own comments; moderators can moderate"
  on public.comments for update
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator')
  );

create policy "Users can delete own comments; moderators can delete any"
  on public.comments for delete
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator')
  );

-- Reviews RLS
create policy "Visible reviews are public; staff see all"
  on public.reviews for select
  using (
    status = 'visible'
    or user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator', 'auditor')
  );

create policy "Authenticated non-suspended users can review"
  on public.reviews for insert
  with check (
    auth.uid() = user_id
    and not exists (
      select 1 from public.profiles pr where pr.id = auth.uid() and pr.is_suspended = true
    )
  );

create policy "Users can update own reviews; moderators can moderate"
  on public.reviews for update
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator')
  );

create policy "Users can delete own reviews; moderators can delete any"
  on public.reviews for delete
  using (
    user_id = auth.uid()
    or public.current_user_role() in ('superadmin', 'admin', 'moderator')
  );

-- Reactions RLS
create policy "Reactions are viewable by everyone"
  on public.reactions for select
  using (true);

create policy "Authenticated users can add reactions"
  on public.reactions for insert
  with check (auth.uid() = user_id);

create policy "Users can remove their own reactions"
  on public.reactions for delete
  using (auth.uid() = user_id);

create policy "Admins can delete any reaction"
  on public.reactions for delete
  using (public.current_user_role() in ('superadmin', 'admin'));

-- Badges RLS
create policy "Badges are viewable by everyone"
  on public.badges for select
  using (true);

create policy "User badges are viewable by everyone"
  on public.user_badges for select
  using (true);

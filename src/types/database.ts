export type UserRole =
  | 'superadmin'
  | 'admin'
  | 'moderator'
  | 'reviewer'
  | 'auditor'
  | 'creator'
  | 'user'

export type PostStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  username: string | null
  avatar_url: string | null
  bio: string | null
  role: UserRole
  is_suspended: boolean
  created_at: string
  updated_at: string
}

export interface Badge {
  id: string
  slug: string
  name: string
  description: string
  icon: string
}

export interface PostMedia {
  id: string
  post_id: string
  media_type: 'image' | 'video'
  storage_path: string
  public_url: string
  caption: string | null
  sort_order: number
}

export interface Post {
  id: string
  author_id: string
  slug: string
  title: string
  excerpt: string | null
  body: string
  status: PostStatus
  reviewed_by: string | null
  review_note: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

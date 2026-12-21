import { CatalogManager } from '@/components/console/CatalogManager'
import { canManageUsers } from '@/lib/rbac'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/types/database'
import { redirect } from 'next/navigation'

export default async function ConsoleCatalogPage(): Promise<React.JSX.Element> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: actor } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = (actor as Pick<Profile, 'role'> | null)?.role
  if (!role || !canManageUsers(role)) {
    redirect('/console')
  }

  const [{ data: books }, { data: music }] = await Promise.all([
    supabase
      .from('catalog_books')
      .select('*')
      .order('sort_order', { ascending: true }),
    supabase
      .from('catalog_music')
      .select('*')
      .order('sort_order', { ascending: true }),
  ])

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <p className="font-body text-xs font-semibold uppercase tracking-[0.26em] text-[#A95633]">
          Website Content
        </p>
        <h1 className="mt-1 font-heading text-4xl tracking-[0.05em] text-zinc-950">
          Book Gallery & Music Catalog
        </h1>
      </div>

      <CatalogManager books={books ?? []} music={music ?? []} />
    </div>
  )
}

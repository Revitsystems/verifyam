import Link from 'next/link'
import { NafdacBulkImportForm, NafdacRegistryForm } from '@/components/nafdac-registry-manager'
import { NAFDAC_FOOD_SUBCATEGORIES, queryNafdacRegistry } from '@/lib/nafdac'
import { isPlatformOperator, requireOrganizationContext } from '@/lib/organizations'

const PAGE_SIZE = 20

export default async function AdminNafdacPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; subcategory?: string; page?: string }>
}) {
  const [context, params] = await Promise.all([requireOrganizationContext(), searchParams])
  const canEditRegistry = await isPlatformOperator(context)
  const query = params.q?.trim() ?? ''
  const category = params.category?.trim() || 'all'
  const subcategory = params.subcategory?.trim() || 'all'
  const page = Math.max(Number.parseInt(params.page ?? '1', 10) || 1, 1)
  const offset = (page - 1) * PAGE_SIZE

  const { entries, total, categoryCounts, subcategoryCounts } = await queryNafdacRegistry({
    query,
    category,
    subcategory,
    limit: PAGE_SIZE,
    offset,
  })

  const subCountMap = new Map(subcategoryCounts.map((item) => [item.subcategory, item.total]))
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1)
  const hasFilter = Boolean(query || category !== 'all' || subcategory !== 'all')

  const buildPageHref = (targetPage: number) => {
    const sp = new URLSearchParams()
    if (query) sp.set('q', query)
    if (category !== 'all') sp.set('category', category)
    if (subcategory !== 'all') sp.set('subcategory', subcategory)
    if (targetPage > 1) sp.set('page', String(targetPage))
    const qs = sp.toString()
    return qs ? `/admin/nafdac?${qs}` : '/admin/nafdac'
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-balance">NAFDAC Registry</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Local NAFDAC Food, Beverage, and Drug registry used to verify NAFDAC Registration Numbers (NRNs) when consumers scan or type a number.
        </p>
      </header>

      {canEditRegistry ? (
        <>
          <NafdacRegistryForm />
          <NafdacBulkImportForm />
        </>
      ) : (
        <p className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          Read-only view: the shared NAFDAC registry can only be modified by a Verifyam platform operator (configured via{' '}
          <code className="font-mono text-xs">PLATFORM_ADMIN_EMAILS</code> or delegated in Team).
        </p>
      )}

      <section aria-labelledby="nafdac-list-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="nafdac-list-heading" className="text-lg font-medium">
                Registered entries ({total.toLocaleString('en-GB')})
              </h2>
              <p className="text-xs text-muted-foreground">
                Showing {entries.length === 0 ? 0 : offset + 1}–{offset + entries.length} of {total.toLocaleString('en-GB')} records (20 per page)
              </p>
            </div>
            {hasFilter && (
              <Link href="/admin/nafdac" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Clear all filters
              </Link>
            )}
          </div>

          <form method="GET" className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_11rem_16rem_auto]">
            <div className="md:col-span-2 lg:col-span-1">
              <label htmlFor="nafdac-search" className="sr-only">
                Search NAFDAC registry
              </label>
              <input
                id="nafdac-search"
                name="q"
                defaultValue={query}
                placeholder="Search product, NRN, manufacturer, presentation..."
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="nafdac-filter-category" className="sr-only">
                Filter by category
              </label>
              <select
                id="nafdac-filter-category"
                name="category"
                defaultValue={category}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                <option value="all">All categories</option>
                {categoryCounts.map((item) => (
                  <option key={item.category} value={item.category}>
                    {item.category} ({item.total})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="nafdac-filter-subcategory" className="sr-only">
                Filter by food &amp; product category
              </label>
              <select
                id="nafdac-filter-subcategory"
                name="subcategory"
                defaultValue={subcategory}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                <option value="all">All food &amp; product categories</option>
                {NAFDAC_FOOD_SUBCATEGORIES.map((sub) => {
                  const subCount = subCountMap.get(sub) ?? 0
                  return (
                    <option key={sub} value={sub}>
                      {sub} ({subCount})
                    </option>
                  )
                })}
              </select>
            </div>

            <button
              type="submit"
              className="min-h-11 w-full rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground md:col-span-2 lg:col-span-1 lg:w-auto"
            >
              Filter
            </button>
          </form>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No NAFDAC entries match this filter.
          </p>
        ) : (
          <>
            {/* Desktop scrollable table with sticky green header */}
            <div className="hidden max-h-[34rem] overflow-auto rounded-md border border-border lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">Local NAFDAC registered products</caption>
                <thead className="sticky top-0 z-10 bg-emerald-800 text-white shadow-sm dark:bg-emerald-950">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-medium">Product Name</th>
                    <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">NAFDAC Number</th>
                    <th scope="col" className="px-3 py-3 font-medium">Subcategory</th>
                    <th scope="col" className="px-3 py-3 font-medium">Presentation</th>
                    <th scope="col" className="px-3 py-3 font-medium">Applicant Name</th>
                    <th scope="col" className="px-3 py-3 font-medium">Country</th>
                    <th scope="col" className="px-3 py-3 font-medium">Manufacturer</th>
                    <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">Expiry Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {entries.map((entry) => (
                    <tr key={entry.id} className="align-top hover:bg-muted/30">
                      <td className="min-w-44 px-3 py-3">
                        <span className="font-medium text-foreground">{entry.productName}</span>
                        {entry.activeIngredients && (
                          <span className="mt-0.5 block text-xs text-muted-foreground">{entry.activeIngredients}</span>
                        )}
                        {entry.packSize && (
                          <span className="mt-0.5 block text-xs text-muted-foreground">Pack: {entry.packSize}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                        <span>{entry.nrn}</span>
                        <span className="mt-0.5 block font-sans font-normal text-muted-foreground capitalize">
                          {entry.category} · {entry.status}
                        </span>
                      </td>
                      <td className="min-w-32 px-3 py-3 text-muted-foreground">{entry.subcategory ?? '—'}</td>
                      <td className="min-w-44 max-w-xs px-3 py-3 text-muted-foreground">{entry.presentation ?? '—'}</td>
                      <td className="min-w-36 px-3 py-3 text-muted-foreground">{entry.applicant ?? '—'}</td>
                      <td className="px-3 py-3 text-muted-foreground whitespace-nowrap">{entry.country ?? '—'}</td>
                      <td className="min-w-36 px-3 py-3 text-muted-foreground">{entry.manufacturer}</td>
                      <td className="px-3 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {entry.expiryDate ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet scrollable cards with sticky green header */}
            <div className="max-h-[36rem] overflow-y-auto rounded-md border border-border bg-card lg:hidden">
              <div className="sticky top-0 z-10 flex items-center justify-between bg-emerald-800 px-4 py-2.5 text-xs font-medium text-white shadow-sm dark:bg-emerald-950">
                <span>NAFDAC Products</span>
                <span>
                  {offset + 1}–{offset + entries.length} of {total.toLocaleString('en-GB')}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-3 p-4 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground">{entry.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.category}
                          {entry.subcategory ? ` · ${entry.subcategory}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 rounded border border-border bg-muted/50 px-2 py-1 font-mono text-xs font-semibold">
                        {entry.nrn}
                      </span>
                    </div>

                    {entry.presentation && (
                      <p className="text-xs leading-relaxed text-muted-foreground">{entry.presentation}</p>
                    )}

                    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-muted-foreground">Manufacturer</dt>
                        <dd className="font-medium text-foreground">{entry.manufacturer}</dd>
                      </div>
                      {entry.applicant && (
                        <div>
                          <dt className="text-muted-foreground">Applicant Name</dt>
                          <dd className="text-foreground">{entry.applicant}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-muted-foreground">Country</dt>
                        <dd className="text-foreground">{entry.country ?? '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Expiry Date</dt>
                        <dd className="font-mono text-foreground">{entry.expiryDate ?? '—'}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {totalPages > 1 && (
          <nav
            aria-label="Registry pagination"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm"
          >
            <span className="text-muted-foreground">
              Page <strong className="text-foreground">{page}</strong> of{' '}
              <strong className="text-foreground">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={buildPageHref(page - 1)}
                  className="inline-flex min-h-10 items-center rounded-md border border-border px-4 font-medium hover:bg-muted"
                >
                  Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={buildPageHref(page + 1)}
                  className="inline-flex min-h-10 items-center rounded-md border border-border px-4 font-medium hover:bg-muted"
                >
                  Next
                </Link>
              )}
            </div>
          </nav>
        )}
      </section>
    </div>
  )
}

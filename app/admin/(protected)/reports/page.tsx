import { desc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { productReports, supportMessages } from '@/lib/db/schema'
import { requirePlatformOperator } from '@/lib/organizations'

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export default async function AdminReportsPage() {
  await requirePlatformOperator()

  const [reports, messages] = await Promise.all([
    db.select().from(productReports).orderBy(desc(productReports.createdAt)).limit(50),
    db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt)).limit(50),
  ])

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-balance">Safety reports &amp; support inbox</h1>
        <p className="text-sm text-muted-foreground">
          Operator-only triage view of suspicious product reports and support enquiries submitted through the public site.
        </p>
      </header>

      <section aria-labelledby="reports-heading" className="flex flex-col gap-4">
        <h2 id="reports-heading" className="text-lg font-semibold">
          Product reports ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No suspicious product reports submitted yet.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {reports.map((report) => (
              <li key={report.id} className="flex flex-col gap-2 px-4 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{report.reference}</span>
                  <span className="text-xs text-muted-foreground">
                    {report.issueType} · {DATE_FORMAT.format(report.createdAt)}
                  </span>
                </div>
                {report.productCode && (
                  <p className="font-mono text-xs text-muted-foreground">Code: {report.productCode}</p>
                )}
                <p className="leading-relaxed text-foreground">{report.description}</p>
                {(report.purchaseLocation || report.purchaseDate || report.contactEmail || report.contactPhone) && (
                  <p className="text-xs text-muted-foreground">
                    {[
                      report.purchaseLocation ? `Location: ${report.purchaseLocation}` : null,
                      report.purchaseDate ? `Purchased: ${report.purchaseDate}` : null,
                      report.contactEmail ? `Email: ${report.contactEmail}` : null,
                      report.contactPhone ? `Phone: ${report.contactPhone}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="messages-heading" className="flex flex-col gap-4">
        <h2 id="messages-heading" className="text-lg font-semibold">
          Support messages ({messages.length})
        </h2>
        {messages.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No support messages submitted yet.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {messages.map((msg) => (
              <li key={msg.id} className="flex flex-col gap-2 px-4 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{msg.reference}</span>
                  <span className="text-xs text-muted-foreground">
                    {msg.topic} · {DATE_FORMAT.format(msg.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  From {msg.name || 'Anonymous'} ({msg.email})
                  {msg.productCode ? ` · Ref/Code: ${msg.productCode}` : ''}
                </p>
                <p className="leading-relaxed text-foreground">{msg.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

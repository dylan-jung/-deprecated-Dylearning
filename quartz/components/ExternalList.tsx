import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

export default (() => {
  const ExternalsList: QuartzComponent = ({ allFiles }: QuartzComponentProps) => {
    const externals = allFiles
      .filter((file) => file.slug?.startsWith("externals/"))
      .map((file) => {
        const fm = file.frontmatter as any
        return {
          slug: file.slug,
          alias: fm?.alias ?? fm?.title ?? file.slug,
          source: fm?.source as string | undefined,
          date: fm?.date as string | undefined,
        }
      })
      .filter((it) => !!it.source)

    externals.sort((a, b) => {
      const da = a.date ? new Date(a.date).getTime() : 0
      const db = b.date ? new Date(b.date).getTime() : 0
      return db - da
    })

    if (externals.length === 0) return null

    return (
      <ul class="externals-list">
        {externals.map((item) => (
          <li>
            <a href={item.source} target="_blank" rel="noopener noreferrer">
              {item.alias}
            </a>
            {item.date && <span> (read: {item.date})</span>}
          </li>
        ))}
      </ul>
    )
  }

  return ExternalsList
}) satisfies QuartzComponentConstructor

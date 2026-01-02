import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"
import { QuartzComponentProps } from "./quartz/components/types"
import { QuartzPluginData } from "./quartz/plugins/vfile"

const isOnboarding = (page: QuartzComponentProps) => page.fileData.slug === "index"
const isNow = (page: QuartzComponentProps) => page.fileData.slug === "now"
const isClip = (page: QuartzComponentProps) => page.fileData.slug === "clips"
const isArticle = (page: QuartzComponentProps) =>
  (page.fileData.slug?.startsWith("writings/")
  || page.fileData.slug?.startsWith("books/")
  || page.fileData.slug?.startsWith("devlog/"))
  ?? false
const isInLogs = (page: QuartzComponentProps) => page.fileData.slug?.startsWith("logs/") ?? false

const isValidPage = (f: QuartzPluginData) =>
  !f.slug?.endsWith("index") // index 파일이 아니고
  && !(f.slug === "clips") // clips 파일이 아니고
  && !(f.frontmatter?.tags?.includes("clips")) // clips 태그 아니고
  && !(f.slug?.startsWith("devlog/")) // devlog 파일이 아니고

const onboardingAfterBody = [
  Component.RecentNotes({
    limit: 5,
    filter: isValidPage,
    showTags: false,
  }),
]

const writingsOrBooksAfterBody = [
  Component.Comments({
    provider: 'giscus',
    options: {
      repo: 'dylan-jung/Dylearning',
      repoId: 'R_kgDOOyx6kA',
      category: 'Announcements',
      categoryId: 'DIC_kwDOOyx6kM4CzgU4',
      mapping: 'pathname',
      darkTheme: "light", // only light mode
      reactionsEnabled: true,
      lang: 'ko'
    }
  }),
]

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [
    ...onboardingAfterBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isOnboarding,
      }),
    ),

    ...writingsOrBooksAfterBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isArticle,
      }),
    ),
  ],
  footer: Component.Footer({
    links: {
      GitHub: "https://github.com/dylan-jung",
      Linkedin: "https://www.linkedin.com/in/dylan-jung-ko/",
    },
  }),
}

const onboardingBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      // { Component: Component.Darkmode() },
    ],
  }),
]

const nowBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      // { Component: Component.Darkmode() },
    ],
  }),
]

const clipsBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      // { Component: Component.Darkmode() },
    ],
  }),
]

const writingsContentBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      // { Component: Component.Darkmode() },
    ],
  }),
  // Component.ConditionalRender({
  //   component: Component.Breadcrumbs(),
  //   condition: (page) => page.fileData.slug !== "index",
  // }),
  Component.ArticleTitle(),
  Component.ContentMeta(),
  Component.TagList(),
]

const logsContentBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      // { Component: Component.Darkmode() },
    ],
  }),
  // Component.ConditionalRender({
  //   component: Component.Breadcrumbs(),
  //   condition: (page) => page.fileData.slug !== "index",
  // }),
  Component.ArticleTitle(),
  Component.ContentMeta(),
  Component.TagList(),
]

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    ...onboardingBeforeBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isOnboarding,
      }),
    ),

    ...nowBeforeBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isNow,
      }),
    ),

    ...writingsContentBeforeBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isArticle,
      }),
    ),

    ...logsContentBeforeBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isInLogs,
      }),
    ),

    ...clipsBeforeBody.map((comp) =>
      Component.ConditionalRender({
        component: comp,
        condition: isClip,
      }),
    ),
  ],
  left: [ Component.TableOfContents() ],
  right: [],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [
    Component.Flex({
      components: [
        { Component: Component.PageTitle(), grow: true },
        // { Component: Component.Darkmode() },
      ],
    }),
  ],
  left: [],
  right: [],
}

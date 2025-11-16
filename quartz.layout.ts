import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"
import { QuartzComponentProps } from "./quartz/components/types"

const isOnboarding = (page: QuartzComponentProps) => page.fileData.slug === "index"
const isNow = (page: QuartzComponentProps) => page.fileData.slug === "now"
const isWritings = (page: QuartzComponentProps) =>
  page.fileData.slug?.startsWith("writings/") ?? false

const onboardingAfterBody = [Component.RecentNotes()]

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
      { Component: Component.Darkmode() },
    ],
  }),
]

const nowBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      { Component: Component.Darkmode() },
    ],
  }),
]

const writingsContentBeforeBody = [
  Component.Flex({
    components: [
      { Component: Component.PageTitle(), grow: true },
      { Component: Component.Darkmode() },
    ],
  }),
  Component.ConditionalRender({
    component: Component.Breadcrumbs(),
    condition: (page) => page.fileData.slug !== "index",
  }),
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
        condition: isWritings,
      }),
    ),
  ],
  left: [],
  right: [],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.Breadcrumbs(), Component.ArticleTitle(), Component.ContentMeta()],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer(),
  ],
  right: [],
}

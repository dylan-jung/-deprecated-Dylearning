import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Dylearning",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: false,
    analytics: {
      provider: "umami",
      websiteId: "360b1e78-b41f-44ba-8fb8-3550026222fc",
      host: "https://analytics.dylearning.com"
    },
    locale: "ko-KR",
    baseUrl: "blog.dylearning.com",
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "created",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        title: "Norican",
        header: "Schibsted Grotesk",
        body: "Source Sans Pro",
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#faf9f6",
          lightgray: "#e5e5e5",
          gray: "#8b8b8b",
          darkgray: "#3a3a3a",
          dark: "#2a2a2a",
          secondary: "#769c7d",
          tertiary: "#a8c5ab",
          highlight: "rgba(118, 156, 125, 0.15)",
          textHighlight: "#fff23688",
        },

        darkMode: {
          light: "#0f0f10", // 기본 배경
          lightgray: "#2b2b2e", // 구분 배경
          gray: "#737373", // 비활성 텍스트
          darkgray: "#e0e0e0", // 본문 텍스트
          dark: "#f5f5f5", // 제목/강조 텍스트
          secondary: "#ffffff", // 링크/포인트
          tertiary: "#9b9b9b", // 중간 강조(다크 모드용 중간 톤)
          highlight: "rgba(255,255,255,0.08)", // 블록 하이라이트
          textHighlight: "#b3aa0288", // 텍스트 하이라이트
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Description(),
      Plugin.HardLineBreaks(),
      Plugin.Latex({ renderEngine: "katex" }),
    ],
    filters: [Plugin.ExplicitPublish()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Comment out CustomOgImages to speed up build time
      Plugin.CustomOgImages(),
    ],
  },
}

export default config

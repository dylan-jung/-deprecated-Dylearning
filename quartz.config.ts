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
      provider: "plausible",
    },
    locale: "ko-KR",
    baseUrl: "dylearning.com",
    ignorePatterns: ["private", "templates", ".obsidian", "content/externals"],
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
          light: "#ffffff", // 기본 배경
          lightgray: "#f2f2f3", // 섹션 배경
          gray: "#b5b5b5", // 비활성 텍스트/보더
          darkgray: "#505050", // 본문 텍스트
          dark: "#1f1f1f", // 제목/강조 텍스트
          secondary: "#000000", // 링크/강조 요소
          tertiary: "#8a8a8a", // 중간 강조(흑백톤 유지, 살짝만 존재감)
          highlight: "rgba(0,0,0,0.06)", // 블록 하이라이트
          textHighlight: "#fff23688", // 텍스트 하이라이트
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

import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type Rollup } from 'vite'

/**
 * Pages split into their own files (a post, a project) normally start downloading only after the
 * main script has run. This adds a tiny script to index.html that, when the site is opened straight
 * on one of those pages, fetches that page's files at once, alongside the main script.
 */
function preloadPageChunks(pages: Record<string, string>): Plugin {
  return {
    name: 'preload-page-chunks',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const bundle = ctx.bundle as Rollup.OutputBundle | undefined
        if (!bundle) return
        const chunks = Object.values(bundle).filter((c): c is Rollup.OutputChunk => c.type === 'chunk')
        const files: Record<string, { js: string[]; css: string[] }> = {}
        for (const [prefix, source] of Object.entries(pages)) {
          const page = chunks.find((c) => c.facadeModuleId?.replaceAll('\\', '/').endsWith(source))
          if (!page) continue
          const js = new Set<string>()
          const css = new Set<string>()
          const visit = (c: Rollup.OutputChunk) => {
            if (c.isEntry || js.has(c.fileName)) return // the main script is already loading
            js.add(c.fileName)
            c.viteMetadata?.importedCss.forEach((f) => css.add(f))
            c.imports.forEach((f) => {
              const dep = bundle[f]
              if (dep?.type === 'chunk') visit(dep)
            })
          }
          visit(page)
          files[prefix] = { js: [...js], css: [...css] }
        }
        const code = `(function(){try{var f=${JSON.stringify(files)},p=location.pathname,k;for(k in f)if(p.indexOf(k)===0&&p.length>k.length){f[k].js.forEach(function(h){a('modulepreload','/'+h)});f[k].css.forEach(function(h){a('preload','/'+h,'style')})}function a(r,h,as){var l=document.createElement('link');l.rel=r;l.href=h;if(as)l.as=as;document.head.appendChild(l)}}catch(e){}})()`
        return [{ tag: 'script', children: code, injectTo: 'head' }]
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadPageChunks({ '/blog/': 'src/pages/Post.tsx', '/projects/': 'src/pages/ProjectDetail.tsx' })],
})

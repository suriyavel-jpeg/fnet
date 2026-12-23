import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('/katex/')) return 'math'
          if (id.includes('/@fullcalendar/')) return 'calendar'
          if (id.includes('prosemirror')) return 'document'
          if (id.includes('tiptap')) return 'editor'
          if (id.includes('/react-dom/') || id.includes('/react/') || id.includes('/scheduler/'))
            return 'react'
          if (id.includes('/@tanstack/')) return 'tables'
          return 'vendor'
        },
      },
    },
  },
})

import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
// 引入所需插件
import { visualizer } from 'rollup-plugin-visualizer' // 打包分析
import viteCompression from 'vite-plugin-compression' // Gzip/Brotli 压缩
// import removeConsole from 'vite-plugin-remove-console' // 移除 console

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    // 移除 console.log（生产环境）
    // removeConsole(),
    // 开启 Gzip 压缩
    viteCompression({
      threshold: 10240, // 大于 10KB 的文件才压缩
      algorithm: 'gzip',
      ext: '.gz'
    }),
    // 打包分析（默认不开启，有需要时启用）
    visualizer({
      open: false, // 构建后不自动打开报告
      filename: 'dist/stats.html' // 分析报告输出路径
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  build: {
    // 设置为 false 以加速生产构建并减小产出体积[3](@ref)
    sourcemap: false,
    // 配置 Rollup 打包选项
    // rollupOptions: {
    //   output: {
    //     // 手动拆分代码，将第三方库单独打包[6,7,9](@ref)
    //     manualChunks(id) {
    //       if (id.includes('node_modules')) {
    //         // 将 Vue 生态相关的库打包在一起
    //         if (id.includes('vue') || id.includes('vue-router') || id.includes('pinia')) {
    //           return 'vendor-vue'
    //         }
    //         // 将大型 UI 库单独打包
    //         if (id.includes('element-plus') || id.includes('ant-design')) {
    //           return 'vendor-ui'
    //         }
    //         // 将工具库打包在一起
    //         if (id.includes('lodash') || id.includes('axios') || id.includes('date-fns')) {
    //           return 'vendor-utils'
    //         }
    //         // 其他第三方依赖
    //         return 'vendor-other'
    //       }
    //     },
    //     // 更清晰的输出文件命名[2,3](@ref)
    //     chunkFileNames: 'static/js/[name]-[hash].js',
    //     entryFileNames: 'static/js/[name]-[hash].js',
    //     assetFileNames: 'static/[ext]/[name]-[hash].[ext]'
    //   }
    // },
    // 增大 chunk 大小警告阈值（单位：字节）[3](@ref)
    chunkSizeWarningLimit: 1500
  }
})

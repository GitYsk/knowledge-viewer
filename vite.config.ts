import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base:'/knowledge-viewer/',
  plugins:[{name:'dev-csp',transformIndexHtml(html,ctx){return ctx.server?html.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/,''):html;}},react(),VitePWA({
    strategies:'injectManifest',srcDir:'src',filename:'sw.ts',injectRegister:false,registerType:'prompt',
    manifest:{name:'Knowledge Report',short_name:'Knowledge',lang:'ja',id:'/knowledge-viewer/',start_url:'/knowledge-viewer/',scope:'/knowledge-viewer/',display:'standalone',theme_color:'#174d64',background_color:'#f3f6fa',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]},
    injectManifest:{globPatterns:['**/*.{js,css,html,png,svg,webmanifest}']}
  })],
  build:{sourcemap:false},server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}
});
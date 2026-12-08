import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests/browser',timeout:45000,workers:1,
  use:{baseURL:'http://127.0.0.1:4173/knowledge-viewer/',viewport:{width:384,height:824},isMobile:true,hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo',launchOptions:process.env.PWA_TEST_EDGE==='1'?{channel:'msedge'}:{}},
  webServer:{command:'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173/knowledge-viewer/',reuseExistingServer:false}
});
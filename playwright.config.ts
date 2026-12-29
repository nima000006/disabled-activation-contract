import {defineConfig} from '@playwright/test';
import chromium from '@sparticuz/chromium';
const usePackaged = process.env.PACKAGED_CHROMIUM === '1';
const launchOptions = usePackaged ? { executablePath: await chromium.executablePath(), args: chromium.args } : {};
export default defineConfig({testDir:'./tests',testMatch:'**/*.spec.ts',workers:2,timeout:20000,use:{baseURL:'http://127.0.0.1:4175',headless:true,viewport:{width:1440,height:1000},launchOptions},webServer:{command:'npm run preview -- --port 4175 --strictPort',url:'http://127.0.0.1:4175',reuseExistingServer:false,timeout:20000}});

/*
 * vite.config.js
 * Configuration file for the Vite build tool.
 * It tells Vite to use the official React plugin for JSX/ Fast Refresh support.
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
})

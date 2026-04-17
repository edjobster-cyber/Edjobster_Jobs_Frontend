import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { createHtmlPlugin } from 'vite-plugin-html';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
  server: {
    host: true, // Listen on all network interfaces
    port: 3000,
    strictPort: true, // Exit if port is already in use
    hmr: {
      port: 3000, // Ensure HMR works with Docker
    },
    allowedHosts: [
      'zwsgogcwso8oo0g4wowckwg8.edjobster.com',
      'localhost',
      '.edjobster.com' // This will allow all subdomains of edjobster.com
    ],
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    createHtmlPlugin({
      minify: true,
      inject: {
        data: {
          // Default meta values - can be overridden by environment variables
          title: env.VITE_APP_TITLE || 'Edjobster - Find Your Dream Job',
          description: env.VITE_APP_DESCRIPTION || 'Discover your next career opportunity with Edjobster. Browse thousands of job listings and find the perfect match for your skills and experience.',
          url: env.VITE_APP_URL || 'https://edjobster.com',
          image: env.VITE_APP_IMAGE_URL || 'https://edjobster.com/logo.png',
          
          // Dynamic route handling
          isDynamic: 'false',
          dynamicTitle: '',
          dynamicDescription: '',
          
          // Social media specific
          twitterCard: 'summary_large_image',
          twitterSite: '@edjobster',
          twitterCreator: '@edjobster',
          
          // Default Open Graph type
          ogType: 'website',
          
          // Cache control for social media crawlers (in seconds)
          cacheControl: '3600',
          
          // Site name
          siteName: 'Edjobster - Job Portal'
        }
      },
      // Enable EJS syntax for dynamic content
      ejsOptions: {
        escape: false
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  preview: {
    port: 3000,
    strictPort: true,
    },
  };
});

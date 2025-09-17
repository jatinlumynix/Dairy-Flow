import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    base: '/',
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_API_BASE_URL || 'https://gaukunj.in',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          secure: false // Add this if using self-signed certificates  
        }
      }
    },
    build: {
      outDir: 'dist', // Changed to output to backend's public folder
      emptyOutDir: true,
      chunkSizeWarningLimit: 1600, // Adjust based on your needs
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            antd: ['antd'],
            vendor: [
              'axios',
              'react-router-dom',
              'react-toastify',
              'react-icons'
            ]
          }
        }
      }
    },
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(
        command === 'serve'
          ? env.VITE_API_BASE_URL || 'https://gaukunj.in'
          : env.VITE_API_BASE_URL || 'https://gaukunj.in'
      ),
      'process.env': {}
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'antd'] // Add frequently used dependencies
    }
  };
});
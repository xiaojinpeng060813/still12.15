import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || "./",
    plugins: [vue()],
    envDir: "..",
    server: {
      host: "127.0.0.1",
      port: 3000,
      strictPort: true,
      proxy: {},
    },
  };
});

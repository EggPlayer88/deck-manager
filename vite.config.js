import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        /* 스킬 아이콘 목록(src/skill-icons.js · 4KB)만 제 묶음으로 뗀다 — 사이트 본체와 3D 하이라이트(rc-graphics/player)가 같이 써서
           본체 묶음에 들어가 있었고, 그래서 그래픽이 본체를 불러 사이트를 배포할 때마다 그래픽 파일(1.1MB · 압축 326KB)의 이름까지 바뀌었다
           → 🎬 를 누르는 사람이 배포 때마다 다시 받음. 떼면 그래픽이 바뀔 때만 이름이 바뀐다(2026-12-14) */
        manualChunks(id) { if (/[\\/]src[\\/]skill-icons\.js$/.test(id)) return 'skill-icons'; }
      }
    }
  }
});

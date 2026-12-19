import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true, // Media đã được ETL tối ưu WebP sẵn; sẵn sàng chuyển sang Cloudflare R2 CDN
  },
};

export default nextConfig;

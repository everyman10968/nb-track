/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // รูปอุปกรณ์ถูกย่อในเบราว์เซอร์ก่อนส่ง แต่เผื่อไว้ (Vercel รับได้สูงสุด ~4.5MB)
    serverActions: { bodySizeLimit: '4mb' },
  },
};

export default nextConfig;

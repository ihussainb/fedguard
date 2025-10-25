/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://global-server:5000/api/:path*',
      },
    ];
  },
};

export default nextConfig;
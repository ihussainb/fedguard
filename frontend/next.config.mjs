/** @type {import('next').NextConfig} */
const nextConfig = {
  // This is the proxy configuration.
  // It tells Next.js: "Any request that starts with /api should be forwarded
  // to the backend server at http://global-server:5000".
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://global-server:5000/api/:path*',
      },
    ]
  },
};

export default nextConfig;
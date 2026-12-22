/** @type {import('next').NextConfig} */
const nextConfig = {
  // Send www visitors to the main address.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.brightboxefficiency.com" }],
        destination: "https://brightboxefficiency.com/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

module.exports = nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@nimbus/ui"],
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    "react-markdown",
    "remark-gfm",
    "micromark",
    "mdast-util-from-markdown",
    "mdast-util-to-string",
  ],
};

module.exports = nextConfig;

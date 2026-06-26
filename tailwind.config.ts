import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        rankS: "#dc2626",
        rankA: "#ea580c",
        rankB: "#ca8a04",
        rankC: "#16a34a",
        rankD: "#0891b2",
      },
    },
  },
  plugins: [],
};

export default config;

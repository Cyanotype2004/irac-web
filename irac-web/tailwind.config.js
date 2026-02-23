/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // 👈 ต้องมีบรรทัดนี้เป๊ะๆ นะครับ
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
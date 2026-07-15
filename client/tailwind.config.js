/*
 * tailwind.config.js
 * Configures Tailwind CSS.
 * The content array tells Tailwind which files to scan for class names.
 */

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {},
    },
    plugins: [],
}

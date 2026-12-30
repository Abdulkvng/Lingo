# Lingo

An AI speech coach. Answer one prompt a day out loud, and Lingo scores your grammar, pronunciation, fluency, vocabulary and clarity.

**Try it:** https://lingo-kvng.vercel.app

Built by [Abdulrahman Sadiq](https://kvng.dev/) with React, TypeScript and Gemini. The scoring tests are in [`evals/`](evals/).

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

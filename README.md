# CodeCraft Playground

**CodeCraft Playground is an Arabic interactive webapp for learning how AI works.** It's an extension for a nonprofit I founded in 2025 called CodeCraft Initiative, where we teach people how AI works in Arabic, and for completely free! Through this playground, you'll be able to explore prompts, tokens, context, sampling, and agents through short lessons and interactive experiments. The app is currently just an MVP, and it runs in your browser with no account, backend, or API key.

I built CodeCraft Playground because the MENA-region is facing a huge gap in AI skills, and my goal with this platform is to reduce that gap through provding people with free resources that they can use to grow their AI skills!

**Important Note:**
Please note that this is only the MVP. The production-ready version will have much better UI and UX, and will use actual APIs to simulate AI labs. This is just made to showcase the main functionalites and idea of the project!

## Run locally
This project uses Node.js 24 and npm. Open a terminal the directory that contains `package.json` and run these commands.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [localhost:5173]. Start at `/learn` for a guided course or go straight to `/labs` to experiment.


## What you can learn

The four courses contain **20 lessons and 40 challenges**. Each lesson pairs a quiz with a lab task. You can start any course and unlock its lesson in orders.

| Course | What you'll practice |

| AI fundamentals | Follow how a language model generates text, inspect token IDs, and learn about context windows. |

| Prompt enginnering  | Give clear instructions, add examples and constraints, and request a structured result. |

| context engineering  | Pick relevant evidence, spot conflicting instructions, and work within a token budget. |

| Agents and AI literacy | Investigate hallucinations, experiment with sampling, and decide when workflow needs human review. |

The dashboard allows you to track XP, streaks, and achievements. Clearing site data can erase them.

**What the labs simulate**
The tokenizer uses real encoding tables. The temperature lab calculates probabilities from five example scores and samples from that distribution. Prompt feedback uses exercise-specific rules. Prompt comparisons use preset responses. Agent tools simulate their actions locally.
No language model recieves your prompts 

## AI Usage:

I primarily used AI for two things: 
- [1. Data]: I was writing the JSON files by hand the first three days, and that's why there's a 3 hour mark on JSON files at hackatime. 
However, after that, I started using ChatGPT, with the Sol 6.2 model to generate the JSON files. However, I didn't write them by hand nor connected Codex to VSCode, that's why it didn't count as development time

- [2. Learning]: I've been coding for over 4 years. However, certain algorthims, such as Kahn's algorithm, and generators in `agentWorkflow.ts` were suggested to me by GPT, and I used it to learn how I can implement them in my project. However, it didn't write the code, nor did I connect Codex to VSCode at any point during this project.

## How it's built

The app uses React, CSS, TypeScript, Vite, Tailwind CSS, and React Router.

- [Curriculum] loads the bilingual lesson files and validates them with Zod.
- [Interface translations] uses i18next.
- [Quiz grading] supports choices, ordering, and structured answers. 
- [Temperature] converts scores to probabilities.
- [Sampling] records what each run actually produced.
- [Agent workflows] connect the React flow canvas into a local execution engine.
- [Browser storage] Uses Dexie with IndexedDB and local storage to preserve learning progress between visits.

-- 

Thank you so much for taking the time to check this out (:
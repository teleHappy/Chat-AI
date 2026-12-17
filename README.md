# Chat AI

I started with GreatFrontEnd’s Chat AI challenge, which came with a project brief, Figma designs,
and an HTML, CSS, and JavaScript starter. I kept the starter’s assets and attribution and built
the app with Next.js, React, and TypeScript.
[Original GreatFrontEnd challenge](https://www.greatfrontend.com/projects/challenges/chat-ai)

## What the app does

- Streams replies through the OpenAI Responses API. Users can copy replies or highlighted code,
  vote on answers, and regenerate a reply while keeping earlier versions and their follow-ups.
- Keeps guest chats in memory and saves them to the user’s account after sign-in. Supabase handles
  authentication and stores account history in Postgres.
- Lets guests and signed-in users reopen or delete chats from a desktop sidebar or a mobile drawer.

## How I built it

I used Spec Kit to turn the brief and Figma designs into requirements I could test. I started
by setting standards for type safety, accessibility, and coverage of critical user journeys.
The spec gave me a place to spell out details like what should happen to a guest’s chats when
they sign in.
[GitHub Spec Kit](https://github.com/github/spec-kit) · [Project constitution](.specify/memory/constitution.md) ·
[Feature spec](specs/001-chat-ai-app/spec.md)

That decision shaped the plan. I kept guest conversations in the browser’s memory and used
Supabase to save them when a user signed in. I broke the work into tasks around those user
journeys, starting with guest chat and predictable test replies, then adding reply controls,
accounts, and saved history.
[Implementation plan](specs/001-chat-ai-app/plan.md) · [Task list](specs/001-chat-ai-app/tasks.md)

I used the acceptance criteria to check the app in the browser, including keyboard navigation
and layouts at 375, 768, and 1440 px. I recorded the test results and the manual checks still
open in the validation record.
[Acceptance matrix](specs/001-chat-ai-app/quickstart.md#acceptance-runs-and-expected-outcomes) ·
[Validation record](specs/001-chat-ai-app/validation.md)

## Run locally

With Node.js 24, run the following from the repository root.

```sh
npm ci
CHAT_RESPONSE_MODE=fixture npm run dev
```

Open [localhost:3000](http://localhost:3000) to try guest chat with deterministic replies. This
preview needs neither an OpenAI key nor Supabase. For saved chats and the full test suite, see
the [validation quickstart](specs/001-chat-ai-app/quickstart.md).

### Use live OpenAI replies

Create a secret API key in your OpenAI project. The Next.js server uses this key to authenticate
requests to the OpenAI Responses API. [OpenAI API key setup](https://help.openai.com/en/articles/4936850-where-do-i-find-my-openai-api-key)

From the repository root, run `cp .env.example .env.local` if you’re creating the file for the
first time. Otherwise, edit your existing `.env.local`. Set these three values.

```dotenv
CHAT_RESPONSE_MODE=openai
OPENAI_API_KEY=your_openai_project_key
OPENAI_MODEL=your_model_id
```

Replace the placeholders with your secret key and the ID of a text model that your project can
use with the Responses API. Keep the key in the git-ignored `.env.local` file.

Stop the fixture server if it’s running, then run `npm run dev` and send a prompt at
[localhost:3000](http://localhost:3000). Start with the plain command so the inline fixture
setting from the preview command doesn’t override `.env.local`.

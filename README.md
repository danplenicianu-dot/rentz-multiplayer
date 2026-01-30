# Rentz Multiplayer – Next.js

This is a Next.js/Tailwind skeleton for building the **Rentz** multiplayer card game for `domnuldan.com`.  It uses the Next.js App Router (`src/app`), Tailwind CSS, and TypeScript.

## Features

- **Lobby** page for creating a room or joining a game via code.
- **Game Room** component with placeholder logic (ready for integration with realtime sync).
- Tailwind CSS configured with a simple design that can be customized.
- Placeholder Supabase client for realtime updates (replace with your own Supabase URL and anon key in `.env.local`).
- TypeScript and ESLint enabled.

## Running locally

1. Install dependencies:

```
npm install
```

2. Create a `.env.local` file and set your Supabase credentials (or remove the import if you implement a custom WebSocket server):

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

3. Start the development server:

```
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.  You can open multiple browser tabs to simulate multiple players.

## Customization

- To add your own logo or images, place them in the `public` directory and reference them in your components.
- Update the UI in `src/app/page.tsx`, `src/components/Lobby.tsx`, and `src/components/GameRoom.tsx` as needed.
- Implement realtime game synchronization by either connecting to Supabase Realtime via the `supabaseClient.ts` or by integrating a custom WebSocket server.

## Deployment

This project can be deployed to Vercel for free.  Once the repository is pushed to GitHub, import it into Vercel and configure environment variables for Supabase (if using).  Point your domain (`domnuldan.com`) to the Vercel project via the Vercel dashboard.

## License

MIT


## Multiplayer (MVP, 4 real players)

This build includes a **local** WebSocket relay server (no dependencies) and a lobby inside `index.html`.

### Quick start (macOS)
1. Double click `start.command`
2. In the lobby:
   - One player selects **Creează (HOST)**, picks a 6-char room code (ex: ABC123), clicks **Conectează**
   - The other 3 select **Intră (JOIN)**, enter the same code, click **Conectează**
3. Host clicks **Start joc (HOST)**

### Quick start (Windows)
Run `start.bat` (requires Python in PATH).

### Notes / limitations (MVP)
- Host is authoritative; state is broadcast after every move.
- No reconnection / resume if someone refreshes.
- No anti-cheat: all clients receive full state.


## Troubleshooting (macOS)

If Safari shows **"Can't connect to the server"** at `http://localhost:8000/index.html`, it means the local server didn't start.

1. Double-click **start.command** (it opens a Terminal window).
2. If it says **"python3 not found"**, install Python 3 from python.org (macOS installer) and run **start.command** again.
3. If macOS blocks it, right-click **start.command → Open**, then in **System Settings → Privacy & Security** choose **Open Anyway**.

You should see:
- HTTP server: `http://localhost:8000`
- WebSocket: `ws://localhost:8787`

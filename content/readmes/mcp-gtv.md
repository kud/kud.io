---
title: "mcp-gtv"
description: "MCP server for Google TV — control paired devices (keys, text, app launch) via @kud/gtv"
hasDocs: true
---

> **Proof of concept — experimental and unfinished.**
> It isn't on npm yet, so you run it from source. Tool names and behaviour may change at any time: don't rely on it in production.

## Features

- **No credentials** — it reads your paired devices from `~/.config/gtv/config.json`; no API key, no token
- **The whole remote** — navigation, media, volume, power, input
- **Real text input** — type a string straight into the focused field instead of hunting for letters
- **Apps by name** — launch Netflix, YouTube, Prime Video, Spotify and more, or pass a deep-link URI
- **It tells you what happened** — control tools return the TV's power, volume and foreground app, so the model can check its action landed
- **Several TVs** — list the paired devices and switch between them mid-session

![A laptop on the sofa reads "Open YouTube on the TV", and the TV across the room opens YouTube](https://raw.githubusercontent.com/kud/mcp-gtv/HEAD/assets/living-room.jpg)

## Install

You need Node.js 22 or later. Pair your TV once with [`gtv-cli`](https://github.com/kud/gtv-cli) and follow the PIN prompt on the screen:

```sh
npx @kud/gtv-cli pair
```

Then get the server:

```sh
git clone https://github.com/kud/mcp-gtv.git
cd mcp-gtv
npm install
```

## Usage

Once your MCP client is connected, ask for what you want:

```console
> Open YouTube on the TV and turn it up a bit.

gtv_launch_app  app: youtube   →  confirmed
gtv_send_key    key: vol-up    →  sent
  YouTube is open, and the volume is up a notch.
```

It does well at single actions like these. It can't see the screen, so it won't find its way around menus: see [limitations](https://kud.io/projects/mcp-gtv/docs/limitations).

# ENS Social Network

A web application for exploring Ethereum Name Service (ENS) profiles and visualizing social connections on-chain.

## Features

1. **ENS Profile Lookup** - Enter any ENS name to view their on-chain profile (avatar, bio, social links, address)
2. **Social Network Graph** - Visualize connections between ENS names as an interactive force-directed graph
3. **Editable Relationships** - Add/remove friend connections stored in PostgreSQL via Django REST API

## Tech Stack

- **Frontend**: React 19, Rsbuild, Tailwind CSS v4, React Router v7, TypeScript
- **ENS Resolution**: viem (direct contract calls to ENS Registry + Resolver)
- **Graph Visualization**: react-force-graph-2d
- **Backend**: Django 5, Django REST Framework
- **Database**: PostgreSQL

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Set an Alchemy API key for faster resolution (optional):
```bash
echo "PUBLIC_ALCHEMY_API_KEY=your_key" > frontend/.env.local
```

## Deployment

Frontend deploys to Vercel. Backend deploys to Railway with PostgreSQL addon.

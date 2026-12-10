<p align="center">
  <img src="docs/logo.svg" alt="PaceDrop" width="520">
</p>

<p align="center">
  <strong>Pass first. The drop is yours.</strong><br>
  USDC prizes for run clubs, locked in escrow on Stellar and paid to the first runner past the point.
</p>

<p align="center">
  <a href="https://pacedrop.vercel.app">Live app (testnet)</a> ·
  <a href="https://www.youtube.com/watch?v=QKXEg1cM65E">Pitch video (Spanish)</a> ·
  <a href="https://www.youtube.com/watch?v=7ML-h1Ub0zM">Demo video (Spanish)</a> ·
  <a href="docs/SCOPE_OF_WORK.md">Scope of work</a> ·
  <a href="#verified-on-stellar-testnet">Transactions</a> ·
  <a href="#run-it-locally">Run it locally</a>
</p>

---

## What it is

A local cafe sponsors a run club's route by placing a **drop**: a USDC prize locked in escrow at a point on the route. The first runner to pass that point gets paid from the escrow and receives a certificate.

- **Cafes** create a drop, fund it and close the race.
- **Runners** join, run and collect the prize.
- Nobody installs a wallet. Both sign in with Google.

Built at the Pura Vida Hackathon (Dec 1 to 8, 2026). Everything runs on **Stellar testnet** with test USDC. The app's interface is in Spanish.

## What runs on Stellar

| Part | How it works |
| --- | --- |
| Accounts | Sign-in with Google through [Cavos](https://cavos.xyz). Cavos creates a Stellar account for each user in the background. PaceDrop sends it 10 XLM for fees and the account adds a USDC trustline. |
| Escrow | Each drop is its own [Trustless Work](https://www.trustlesswork.com) single-release escrow, a Soroban contract. The cafe signs the deploy and the funding. |
| Payout | The cafe signs the close and the PaceDrop platform account signs the distribution to the winner. |
| Certificate | The winner gets an [Acta](https://acta.build) verifiable credential recorded on Stellar, with a public page at `/c/<code>`. |

### Why the payout uses the dispute step

The winner is not known when the escrow is funded, and a Trustless Work escrow does not allow changing the receiver afterwards. So each escrow is created with the cafe as approver and release signer and the PaceDrop platform account as dispute resolver. To pay:

1. The cafe signs `start-dispute`. This is the close of the race.
2. The server reads the first arrival and calls `resolve-dispute` with one distribution to the winner, signed by the platform account.

The escrow holds the prize plus the 0.3% Trustless Work protocol fee, so the winner receives the full prize.

```mermaid
sequenceDiagram
    actor Cafe
    actor Runner
    participant App as PaceDrop
    participant Escrow as Trustless Work escrow (Soroban)
    participant Acta

    Cafe->>Escrow: Deploy escrow (cafe signs)
    Cafe->>Escrow: Fund with USDC (cafe signs)
    Runner->>App: Arrival at the drop
    Cafe->>Escrow: Close the race, start-dispute (cafe signs)
    App->>Escrow: resolve-dispute to the first arrival (platform signs)
    Escrow-->>Runner: USDC prize
    App->>Acta: Issue winner credential
    Acta-->>Runner: Certificate on Stellar
```

## Verified on Stellar testnet

Five drops were paid on Dec 8, 2026. One of them, step by step:

| Step | Signed by | Transaction |
| --- | --- | --- |
| Fund the escrow | Cafe | [`cc8e3d0a…f5be3be`](https://stellar.expert/explorer/testnet/tx/cc8e3d0a9c623f8c9e4eb09402d91ad08c645ec95e2757a709c47cb6df5be3be) |
| Close the race | Cafe | [`2647c5a8…ced7e6f`](https://stellar.expert/explorer/testnet/tx/2647c5a8588ce90b88a52b0dec85f2be9ddd8eba580ef9594b0a27db1ced7e6f) |
| Pay the winner | Platform | [`5778b954…a47e8d36`](https://stellar.expert/explorer/testnet/tx/5778b954f5871515d4f90c5e5503eba422bca32ca15962456a484841a47e8d36) |
| Issue the certificate | Platform | [`a6d84eaa…9f5f8e679`](https://stellar.expert/explorer/testnet/tx/a6d84eaaae543d1479dde97a171df70d5a99912ed40db468d5679ac9f5f8e679) |

The payout landed 5 seconds after the close and cost 0.0015 XLM in network fees.

## Known limits

Three parts are still simulated. They are the scope of the next 30 days, described in the [scope of work](docs/SCOPE_OF_WORK.md).

1. **The route is a drawing.** The cafe chooses among 3 fixed points, there is one drop per run and one rule (first to pass).
2. **Arrivals are self-reported.** A runner taps "I passed" and nothing checks the location.
3. **Payout requests are not protected.** Arrival and payout requests are not tied to a signed-in session, and if nobody arrives the prize stays locked in the escrow.

There are no automated tests yet. Do not use this code with real money.

## Stack

- [Next.js](https://nextjs.org) 16 and React 19, with Tailwind CSS 4
- [Bun](https://bun.sh) as package manager and script runner
- [Supabase](https://supabase.com) (Postgres and realtime) for profiles, drops, arrivals, events and certificates
- `@cavos/kit` for sign-in and Stellar accounts
- `@trustless-work/escrow` for the escrow contracts
- `@acta-team/credentials` for the winner credential
- `@stellar/stellar-sdk` for the platform account's transactions

## Run it locally

You need Bun, a Supabase project, a Cavos app, a Trustless Work API key for testnet and, optionally, an Acta testnet API key.

1. Install dependencies.

   ```bash
   bun install
   ```

2. Create the environment file and fill in the keys from each provider.

   ```bash
   cp .env.example .env.local
   ```

3. Apply the two SQL files in `supabase/migrations/` to your Supabase project, with the Supabase CLI or in the SQL editor.

4. Create the platform account. The script generates a keypair, funds it with Friendbot, adds the USDC trustline and writes the keys to `.env.local`.

   ```bash
   bun scripts/setup-account.ts platform
   ```

5. Optional: register the platform account as an Acta issuer. Without this, drops are still paid and the certificate is saved without a credential.

   ```bash
   bun scripts/setup-acta.ts
   ```

6. Start the app at `http://localhost:3000`.

   ```bash
   bun dev
   ```

To publish a drop, the cafe account needs test USDC from the issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`.

### Environment variables

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_CAVOS_APP_ID`, `NEXT_PUBLIC_CAVOS_APP_SALT` | Cavos sign-in and account creation |
| `NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY` | Trustless Work API (development environment, testnet) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase from the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase from the server. Keep it secret. |
| `PLATFORM_STELLAR_SECRET`, `NEXT_PUBLIC_PLATFORM_STELLAR_ADDRESS` | Platform account: sends XLM to new accounts and signs payouts. Written by `setup-account.ts`. Keep the secret out of the repo. |
| `ACTA_API_KEY_TESTNET`, `ACTA_ISSUER_DID` | Acta credential. The DID is written by `setup-acta.ts`. |
| `TEST_WINNER_STELLAR_SECRET`, `NEXT_PUBLIC_TEST_WINNER_STELLAR_ADDRESS` | Optional test account, created with `bun scripts/setup-account.ts test-winner` |

## Project layout

```
src/app/            Screens and API routes
  cafeteria/        Cafe: create a drop, live race, close and pay
  corredor/         Runner: race, result, certificate
  tablero/          Live board of each step and its transaction
  c/[code]/         Public certificate page
  api/              account, profile, drops, arrivals, payout
src/lib/            Escrow, payout, Acta, Supabase and Stellar helpers
scripts/            One-time setup of the platform account and Acta issuer
supabase/migrations Database schema
docs/               Logo and scope of work
```

## Roadmap

The next 30 days are described in the [scope of work](docs/SCOPE_OF_WORK.md), written for a Stellar Community Fund Instaward:

1. The cafe draws its route on a real map and places drops with different rules.
2. Arrivals are recorded by phone GPS, with no manual tap.
3. The escrow pays only those arrivals, splits among several winners or returns the prize to the cafe.

After that: a mainnet pilot with real prizes.

## Contact

Rodolfo Rojas · [github.com/jrodolforojas](https://github.com/jrodolforojas)

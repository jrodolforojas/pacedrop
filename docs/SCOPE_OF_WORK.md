# PaceDrop: Instawards Statement of Work

30-day scoped engagement, written on the Stellar Community Fund Instawards template. Section numbers follow the template. Section 2 is template guidance and is left out.

## 1. Project and team

| | |
| --- | --- |
| Project name | PaceDrop |
| Builder | Rodolfo Rojas |
| Primary contact | Rodolfo Rojas, jrodolforojas1@gmail.com |
| Ambassador Chapter | Costa Rica Chapter |
| Ambassador Chapter Lead | Daniela Henao |
| Date submitted | December 8, 2026 |
| Suggested sprint start | January 4, 2027 |

## 3. Problem statement and objective

### Problem being addressed

PaceDrop lets a local cafe lock a USDC prize in escrow at a point on a run club's route. The first runner past the point is paid from the escrow.

What runs on Stellar testnet today (built at the Pura Vida Hackathon, Dec 1 to 8, 2026):

- **Accounts.** Runners and cafes sign in with Google. Cavos creates a Stellar account for each of them in the background, PaceDrop sends it the XLM it needs, and the account adds a USDC trustline. There is no wallet app to install.
- **Escrow.** Each drop is its own Trustless Work escrow (a Soroban contract). The cafe signs to deploy it and to fund it with USDC.
- **Payout.** The winner is not known when the escrow is funded, and Trustless Work does not allow changing the receiver later. So the payout uses the escrow's dispute step: the cafe signs the close and PaceDrop signs the distribution to the winner. In our last test it landed 5 seconds after the close and cost 0.0015 XLM in network fees.
- **Certificate.** The winner gets an Acta credential recorded on Stellar.

Five drops were paid this way on Dec 8. One of them, step by step:
[fund](https://stellar.expert/explorer/testnet/tx/cc8e3d0a9c623f8c9e4eb09402d91ad08c645ec95e2757a709c47cb6df5be3be),
[close](https://stellar.expert/explorer/testnet/tx/2647c5a8588ce90b88a52b0dec85f2be9ddd8eba580ef9594b0a27db1ced7e6f),
[payout](https://stellar.expert/explorer/testnet/tx/5778b954f5871515d4f90c5e5503eba422bca32ca15962456a484841a47e8d36),
[certificate](https://stellar.expert/explorer/testnet/tx/a6d84eaaae543d1479dde97a171df70d5a99912ed40db468d5679ac9f5f8e679).

Live app: [pacedrop.vercel.app](https://pacedrop.vercel.app). Code: [github.com/jrodolforojas/pacedrop](https://github.com/jrodolforojas/pacedrop).

Three parts are still simulated:

- **Gap 1. The route is a drawing.** The cafe chooses among 3 fixed points, there is one drop per run with one rule (first to pass, one winner), and the runner list shows every registered runner, not the people who joined that run.
- **Gap 2. Arrivals are self-reported.** A runner taps "I passed" and nothing checks that they were there.
- **Gap 3. The escrow's payout is not protected.** Arrival and payout requests are not tied to a signed-in session, so an arrival can be recorded for any account and the payout requested by someone who is not the cafe. If nobody arrives, the prize stays locked in the escrow.

### Objective of this Instaward

In 30 days, on testnet and with nothing simulated, a cafe can draw its route on a real map, place drops with different rules on it and see who joined. Arrivals are recorded by phone GPS with no manual tap, and each escrow pays only those arrivals or returns the prize to the cafe, with a public transaction link for every step.

## 4. Scope of work (30-day deliverables)

### 4.1 In-scope deliverables

#### Deliverable 1. The cafe's route, drops and participants

- The cafe creates a run, draws the route on a real map and places one or more drops on it. Today there are 3 fixed points on a drawing and one drop per run.
- Each drop has its own rule: first to pass (one winner), or pace drop (every runner who holds a target pace between two points, for example 6:00 min per km, give or take 15 s).
- Each drop is its own Trustless Work escrow, funded and signed by the cafe.
- Runners join that run from the app. The cafe sees who joined and, during the run, who has reached each drop.
- Every runner on the list has a Stellar account with a USDC trustline, created at sign-in through Cavos, so any of them can receive a prize.

**Why this matters.** The cafe can run its own event without the builder. And not only the fastest runner wins, so the whole club has a reason to run.

#### Deliverable 2. Arrivals by GPS

- The runner taps nothing. With the app open during the run, it reads the phone's location and records the arrival when the runner is within 30 m of the drop.
- For a pace drop, the app times the runner between the two points the same way.
- The server checks the distance and rejects a manual request or one from far away.
- Done when at least 10 test arrivals are recorded at the drop with no tap, and every manual or far-away request is rejected.

**Why this matters.** A cafe will not lock real money if a tap from the couch can win it.

#### Deliverable 3. Escrow payout rules

- Arrival and payout requests are tied to the signed-in session. An arrival can only be recorded for the runner's own account, and only the cafe that owns the drop can close it, with its own signature.
- The escrow pays only GPS-recorded arrivals: the first one, or an equal split among everyone who qualified for a pace drop, in a single transaction. The shares always add up to the escrow balance: any remainder of the smallest USDC unit goes to the first arrival.
- If nobody qualifies, the escrow is returned to the cafe. Today that money would stay locked.
- Each case (one winner, several winners, returned) is shown with its transaction on Stellar testnet.

**Why this matters.** This is where the money moves on Stellar. The same rules will hold on mainnet, so they must be right before any real prize.

### Out of scope

- Mainnet and real money. All work is on testnet with test USDC.
- Cash-out to colones or any anchor integration.
- Anti-cheat beyond phone location (GPS spoofing detection, watch or Strava data).
- A third rule (chase the pacer), topping up the cafe's balance inside the app, native mobile apps, and a security audit.
- Prizes, marketing, events, travel and hosting costs.

### 4.2 Deliverable-aligned budget request

**Requested amount: USD 4,800 (paid in XLM).**

Builder time only: 160 hours over 4 weeks, full time, at USD 30 per hour.

| Work | Hours | USD | Breakdown |
| --- | ---: | ---: | --- |
| Deliverable 1, route, drops and participants | 40 | 1,200 | Map and route drawing 14 h, several drops with their rule and escrow 12 h, joining a run and participant list 10 h, tests 4 h |
| Deliverable 2, arrivals by GPS | 40 | 1,200 | GPS reading and 30 m radius 14 h, timing between two points 10 h, server check 8 h, field test on a real route 8 h |
| Deliverable 3, escrow payout rules | 40 | 1,200 | Requests tied to the session 10 h, payout only to GPS arrivals 6 h, split among several winners 10 h, return to the cafe 8 h, tests and the three transactions 6 h |
| Verification and evidence for all three, week 4 | 40 | 1,200 | Full run 10 h, fixes 14 h, README 6 h, video and evidence page 10 h |
| **Total** | **160** | **4,800** | |

No prizes, hosting, marketing or travel. If time runs short, the pace drop is cut first (timing and split payout, about 20 hours) and we will say so in the final report.

## 5. 30-day execution plan and timeline

| Week | Planned work | Expected output |
| --- | --- | --- |
| Week 1, Jan 4 to 10 | Deliverable 1. Real map where the cafe draws the route and places drops. Several drops per run, each with its rule and its own escrow. Runners join a run and the cafe sees the list. | On the live testnet app, a cafe creates a run with two drops on a real map, funds both escrows (two transaction links) and sees the runners who joined. |
| Week 2, Jan 11 to 17 | Deliverable 2. Arrival recorded by phone GPS within 30 m of the drop. Timing between two points for pace drops. Distance check on the server, with tests. | Field test on a real route: an arrival is recorded at the drop with no tap, and a manual request or one from far away is rejected. |
| Week 3, Jan 18 to 24 | Deliverable 3. Requests tied to the signed-in session. Only the owning cafe can close. Payout only to GPS arrivals, equal split for pace drops, and return to the cafe when nobody qualifies. | Three transactions on Stellar testnet: one winner paid, several winners paid in one transaction, and one escrow returned to the cafe. |
| Week 4, Jan 25 to Feb 2 | Full run on a real route with both kinds of drop. Fixes. README with setup steps and known limits. Demo video and one evidence page. | Evidence page with every transaction link and a saved copy of each (testnet is reset from time to time), plus the video. Handover to the Chapter Lead. |

## 6. Evidence of completion

| Deliverable | Evidence | Description |
| --- | --- | --- |
| Deliverable 1 | Live testnet app link. Public repo. Two Stellar Expert links, one per escrow funded. 1-minute video. | The video shows a cafe drawing a route on the map, placing two drops with different rules and seeing the runners who joined. Each link opens the funding of one drop's escrow. |
| Deliverable 2 | Video of a field test on a real route. Public repo with the tests. Table of at least 10 test arrivals, accepted and rejected. | The video shows an arrival recorded at the drop with no tap, and a manual request and one from far away rejected. The table lists each test arrival with its distance and result. |
| Deliverable 3 | Three Stellar Expert links (transaction hashes). Public repo with the tests. Short video. | One escrow paid to one winner, one paid to several winners in a single transaction, and one returned to the cafe. The video shows a payout request refused when it does not come from the cafe that owns the drop. |

Every link of the three deliverables is collected on one evidence page in this repo, with a saved copy of each transaction.

## 7. Next step after completion

Apply for a follow-on Instaward: a mainnet pilot with real prizes, then an SCF Build Award on the Integration Track, where Trustless Work is already on the Integration List.

## 8. Instawards constraints

By submitting this SOW, the builder acknowledges:

- This scope will be completed within 30 days or less.
- Instawards support execution, not open-ended exploration.
- A project may receive no more than two follow-on Instawards.
- Each Instaward is capped at $5,000.
- Total Instawards funding may not exceed $15,000.

## 9. Submission

Once finalized, this Statement of Work is submitted by the Ambassador Chapter Lead through the Instawards submission form for review and approval.

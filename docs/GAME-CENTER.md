# STARHALT and Game Center

Worldwide leaderboards and achievements, in the iPhone/iPad app. The game
already sends everything; these steps switch it on. About 30 minutes, once.

## 1. Xcode (one click)
App project → **App** target → **Signing & Capabilities** → **+ Capability**
→ **Game Center**.

## 2. App Store Connect → your app → Services → Game Center

Turn Game Center on, then add these. The **IDs must match exactly**.

### Leaderboards (3)

| Name | ID | Type | Score format | Sort |
|---|---|---|---|---|
| High Score | `starhalt.highscore` | Classic | Integer | High to low |
| Boss Rush | `starhalt.bossrush` | Classic | Elapsed time, hundredths of a second | Low to high |
| Endless Waves | `starhalt.endless` | Classic | Integer | High to low |

### Achievements (10)

| Name | ID | Points | Description |
|---|---|---|---|
| Storm Breaker | `starhalt.boss1` | 10 | Defeat The Storm |
| Comet Chaser | `starhalt.boss2` | 10 | Defeat The Comet |
| Double Trouble | `starhalt.boss3` | 10 | Defeat The Twins |
| Ring Breaker | `starhalt.boss4` | 10 | Defeat the Ring Guardian |
| Queen Slayer | `starhalt.boss5` | 10 | Defeat the Swarm Queen |
| Earth Saved | `starhalt.boss6` | 25 | Defeat the Dark Star |
| Careful Pilot | `starhalt.carefulpilot` | 15 | Rescue all 6 crew without losing anyone |
| Boss Rush | `starhalt.bossrush.done` | 20 | Finish Boss Rush |
| Hard As Stars | `starhalt.hardmode` | 40 | Beat the game on Hard Mode |
| Wave Rider | `starhalt.endless10` | 15 | Clear 10 waves in Endless |

Each achievement needs a 512 × 512 image (any of the game's art works,
like a boss picture or a ship).

## What players see
- On opening the app: Apple's small "Welcome back" banner.
- When they earn an achievement: Apple's achievement banner.
- **Game Modes → LEADERBOARDS** opens the worldwide boards.
- The title screen still shows the top 3 on this device (gold, silver,
  bronze).

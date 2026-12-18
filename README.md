# n8n-nodes-marketpulse

An [n8n](https://n8n.io) community node for the MarketPulse API.

## Operations

- **Get Polymarket vs Kalshi Price Gaps**: events listed on both venues with their prices, combined cost and liquidity
- **Get Shopify App Store Insights**: Shopify apps for a keyword with a summary of low-rated reviews
- **Get Chrome Web Store Insights**: extensions for a keyword with user counts and ratings
- **Get Steam Game Insights**: games for a keyword or App ID with player counts and review stats
- **Get Apple App Store Insights**: apps for a keyword or a top chart with review summaries
- **Get Football Lineups**: confirmed starting lineups and missing key players

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install `n8n-nodes-marketpulse`.

## Credentials

Credentials are optional. Without them the node uses the free tier (15 calls a day).
For more calls, create a **MarketPulse API** credential with your Pro API key.

## Example workflow

Schedule Trigger → MarketPulse (Get Polymarket vs Kalshi Price Gaps) → Telegram.

## License

MIT

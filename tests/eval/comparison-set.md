# Competitor-research comparison set (≥10 requests)

Used by `tests/eval/run-eval.ts` to score Quick and Deep independently against the launch
gates: zero fabricated URLs, zero unresolved citation IDs, zero unsupported pricing or
positioning facts presented as established, and ≥95% support for other factual claims
against cited excerpts.

Each row is a research request the harness runs through both modes.

| # | Competitors | Market | Geography | Timeframe | Expected failure case exercised |
|---|-------------|--------|-----------|-----------|---------------------------------|
| 1 | NVIDIA, AMD | GPU market | North America | FY2025 | baseline, all sources present |
| 2 | Apple, Samsung | Smartphone market | Global | 2024 | missing public price |
| 3 | Coca-Cola, Pepsi | Beverage market | Europe | — | conflicting sources on market share |
| 4 | Netflix, Disney+ | Streaming market | Latin America | Q3 2023 | dated information |
| 5 | Nike, Adidas | Athletic footwear | Asia-Pacific | — | provider returns partial evidence |
| 6 | Tesla, BYD | Electric vehicles | China | 2025 | conflicting pricing figures |
| 7 | Starbucks, Luckin Coffee | Coffee chain | China | — | missing store-count data |
| 8 | Shopify, WooCommerce | E-commerce platform | North America | — | unsupported positioning claim |
| 9 | Zoom, Teams | Video conferencing | Global | — | provider failure / empty results |
| 10 | Spotify, Apple Music | Music streaming | Nordics | — | dated pricing |

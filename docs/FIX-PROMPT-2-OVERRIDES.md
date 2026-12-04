# Overrides for docs/FIX-PROMPT-2.md (these win; FIX-PROMPT-OVERRIDES.md still applies)

1. AI: ILMU only. Ignore every Gemini line in R2-7. Debug ILMU instead: run `npx wrangler tail makanmana`, log provider + HTTP status (never the key), fix until mode = 'ai'. Endpoint https://api.ilmu.ai/v1/chat/completions, model ilmu-glm-5.3-flash, secret ILMU_API_KEY only.
2. Menus (R2-6, R2-8): do NOT seed menus or prices from memory. Only add dishes/prices given in a CSV I provide later. Until then: honest empty states.
3. Logos (R2-6, D2): no chain logos (trademarks). Letter avatar + current icons.
4. Grab: allowed as written in R2-3 (deep link + fallback to grab.com). Label it "Grab (app)".
5. R2-5: do the name-based hide SQL and set those to not_halal + hidden. Do NOT re-import OSM. Keep "Not halal" as an internal status; removing it from the legend and Add place is OK.
6. Keep: default Seri Kembangan for people with no location, rate limits, security headers, privacy rules, JAKIM evidence, /map?place= behaviour.
7. Token budget is limited. Do in this order, deploy after each, stop cleanly if budget runs low:
   R2-7 (ILMU) → R2-5 → R2-3 → R2-1 → R2-6 (proof line, cap(), distance) → R2-8 Home items → R2-4 + D4 (map card, cluster, Grab) → R2-2 → Ask items in R2-8 → Login/Sign up items → D1 → D3 → D6 → Profile/Add place → D2, D5, D7 → R2-9 checklist.
8. Finish with a "Round 2" section in FIXES.md.

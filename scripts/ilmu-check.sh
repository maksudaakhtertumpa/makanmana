#!/bin/bash
# Tests an ILMU API key from the clipboard. Never prints the key.
echo "1) In ILMU Console, click the COPY button for your new key."
read -p "2) Then come back here and press Enter... " _
K=$(pbpaste | grep -oE 'sk-[A-Za-z0-9]{20,}' | head -1)
if [ -z "$K" ]; then echo "No key found in the clipboard. Copy the key again and re-run."; exit 1; fi
echo "Key found (length ${#K})."

echo
echo "== Test A: /anthropic/v1/messages"
curl -s -m 30 https://api.ilmu.ai/anthropic/v1/messages \
  -H "x-api-key: $K" -H "anthropic-version: 2023-06-01" -H "Content-Type: application/json" \
  -d '{"model":"ilmu-glm-5.3","max_tokens":20,"messages":[{"role":"user","content":"Say OK"}]}' | head -c 400
echo
echo
echo "== Test B: /v1/chat/completions"
curl -s -m 30 https://api.ilmu.ai/v1/chat/completions \
  -H "Authorization: Bearer $K" -H "Content-Type: application/json" \
  -d '{"model":"ilmu-glm-5.3-flash","messages":[{"role":"user","content":"Say OK"}]}' | head -c 400
echo
echo
read -p "Save this key to the live app (Cloudflare secret)? Type y and Enter, or just Enter to skip: " ans
if [ "$ans" = "y" ]; then printf %s "$K" | npx wrangler secret put ILMU_API_KEY; fi
echo "Done."

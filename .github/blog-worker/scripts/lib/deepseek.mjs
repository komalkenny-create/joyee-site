const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function llmConfig() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY is not configured.');
  return {
    apiKey,
    baseUrl: (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, ''),
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
  };
}

function parseJsonContent(content) {
  if (Array.isArray(content)) {
    const text = content
      .map((part) => (typeof part === 'string' ? part : part?.text ?? ''))
      .join('');
    return parseJsonContent(text);
  }
  let text = String(content ?? '').trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  }
  try {
    return JSON.parse(text);
  } catch {
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(text.slice(first, last + 1));
    }
    throw new Error(`DeepSeek did not return JSON: ${text.slice(0, 300)}`);
  }
}

export async function chatJson({ system, user, maxTokens = 6000, temperature = 0.2 }) {
  const { apiKey, baseUrl, model } = llmConfig();
  let lastError;
  let tokenLimit = maxTokens;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature,
          max_tokens: tokenLimit,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(180_000),
      });
      const payloadText = await response.text();
      if (!response.ok) {
        let message = payloadText.slice(0, 500);
        try {
          message = JSON.parse(payloadText).error?.message || message;
        } catch {}
        const error = new Error(`DeepSeek API ${response.status}: ${message}`);
        error.status = response.status;
        if (response.status === 429 || response.status >= 500) {
          lastError = error;
          await sleep(2000 * attempt);
          continue;
        }
        throw error;
      }
      const payload = JSON.parse(payloadText);
      const choice = payload.choices?.[0];
      if (!choice) throw new Error('DeepSeek returned no choices');
      if (choice.finish_reason === 'length') {
        if (tokenLimit < 64000) {
          tokenLimit = Math.min(64000, tokenLimit * 2);
          lastError = new Error(
            `DeepSeek response was truncated at the output limit; retrying with max_tokens=${tokenLimit}.`,
          );
          console.log(lastError.message);
          continue;
        }
        throw new Error('DeepSeek response exceeded the maximum output size even at max_tokens=64000.');
      }
      return parseJsonContent(choice.message?.content);
    } catch (error) {
      lastError = error;
      if (error.status && error.status < 500 && error.status !== 429) throw error;
      if (attempt < 3) await sleep(1800 * attempt);
    }
  }
  throw lastError;
}

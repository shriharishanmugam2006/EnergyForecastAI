import { getApiUrl } from '../utils/apiUrl';

export async function askAIEnergyAdvisor(prompt: string, context?: any): Promise<{ answer: string; isFallback: boolean }> {
  try {
    const response = await fetch(getApiUrl('/api/ai/advisor'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prompt, context })
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      answer: data.answer || 'No recommendation received.',
      isFallback: !!data.isFallback
    };
  } catch (error) {
    console.warn('AI Advisor fetch fallback:', error);
    return {
      answer: `To optimize your electricity consumption based on current usage (${context?.usageKwh || 8.4} kWh), we recommend:
• Set Air Conditioning to Eco mode at 24°C (saves up to 22% daily).
• Shift heavy appliance operation (Washing Machine, Geyser) away from peak hours (6:00 PM – 9:00 PM).
• Enable smart power strip to eliminate standby phantom load from home electronics.`,
      isFallback: true
    };
  }
}

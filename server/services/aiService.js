// AI Service Module
// Handles OpenAI API calls with agent loops and streaming support

const { OpenAI } = require('openai');

class AIService {
  constructor(openaiClient) {
    this.openai = openaiClient;
    this.maxRounds = parseInt(process.env.MAX_AGENT_ROUNDS) || 3;
    this.maxTokens = parseInt(process.env.MAX_TOKENS_PER_REQUEST) || 4000;
  }

  async generateText(prompt, options = {}) {
    const startTime = Date.now();
    const {
      maxRounds = 2,
      model = 'gpt-3.5-turbo-1106',
      stream = false,
      onChunk = null
    } = options;

    try {
      const systemPrompt = `You are DocCraft AI, a professional writing assistant. Generate high-quality, engaging paragraphs based on user prompts. 

Guidelines:
- Write in a clear, professional tone
- Use varied sentence structures
- Include relevant details and examples
- Aim for 3-5 sentences per paragraph
- Make content engaging and informative
- Avoid jargon unless necessary
- Ensure proper grammar and flow`;

      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ];

      let finalText = '';
      let rounds = 0;
      let totalTokens = 0;

      // Agent loop for self-improvement
      for (let round = 0; round < maxRounds; round++) {
        rounds++;
        
        const response = await this.openai.chat.completions.create({
          model,
          messages,
          max_tokens: this.maxTokens,
          temperature: 0.7,
          stream: stream && round === maxRounds - 1 // Only stream on final round
        });

        if (stream && response) {
          // Handle streaming response
          for await (const chunk of response) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content && onChunk) {
              onChunk(content);
            }
            finalText += content;
          }
        } else {
          finalText = response.choices[0].message.content;
          totalTokens += response.usage?.total_tokens || 0;
        }

        // Self-critique and improvement (except on final round)
        if (round < maxRounds - 1) {
          const critiquePrompt = `Review this generated text and suggest improvements:

Generated Text: "${finalText}"

Please provide:
1. What works well
2. Areas for improvement
3. Specific suggestions for enhancement

Keep the critique constructive and actionable.`;

          const critiqueResponse = await this.openai.chat.completions.create({
            model,
            messages: [
              { role: 'system', content: 'You are a professional writing editor providing constructive feedback.' },
              { role: 'user', content: critiquePrompt }
            ],
            max_tokens: 500,
            temperature: 0.5
          });

          const critique = critiqueResponse.choices[0].message.content;
          totalTokens += critiqueResponse.usage?.total_tokens || 0;

          // Add improvement instruction for next round
          messages.push({
            role: 'assistant',
            content: finalText
          });
          messages.push({
            role: 'user',
            content: `Please improve this text based on the feedback: "${critique}"`
          });
        }
      }

      const processingTime = Date.now() - startTime;

      return {
        text: finalText,
        rounds,
        model,
        tokens: totalTokens,
        processingTime
      };
    } catch (error) {
      throw new Error(`Text generation failed: ${error.message}`);
    }
  }

  async findSynonyms(text, options = {}) {
    const startTime = Date.now();
    const {
      maxResults = 10,
      model = 'gpt-3.5-turbo-1106'
    } = options;

    try {
      const systemPrompt = `You are a professional thesaurus assistant. Find high-quality synonyms and alternatives for the given text.

For each synonym, provide:
1. The synonym word/phrase
2. A brief definition
3. A usage example in a sentence
4. Context where it would be appropriate

Format your response as a JSON array with objects containing: word, definition, example, context.`;

      const response = await this.openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Find ${maxResults} synonyms for: "${text}"` }
        ],
        max_tokens: 1500,
        temperature: 0.6
      });

      const content = response.choices[0].message.content;
      const processingTime = Date.now() - startTime;

      // Parse JSON response
      let synonyms = [];
      try {
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          synonyms = JSON.parse(jsonMatch[0]);
        } else {
          // Fallback parsing if JSON is not properly formatted
          synonyms = this.parseSynonymsFromText(content);
        }
      } catch (parseError) {
        console.warn('Failed to parse synonyms JSON, using fallback:', parseError);
        synonyms = this.parseSynonymsFromText(content);
      }

      return {
        synonyms: synonyms.slice(0, maxResults),
        model,
        tokens: response.usage?.total_tokens || 0,
        processingTime
      };
    } catch (error) {
      throw new Error(`Synonym search failed: ${error.message}`);
    }
  }

  async humanizeText(text, options = {}) {
    const startTime = Date.now();
    const {
      warmth = 5,
      clarity = 5,
      maxRounds = 2,
      model = 'gpt-3.5-turbo-1106'
    } = options;

    try {
      const warmthLevel = this.getWarmthDescription(warmth);
      const clarityLevel = this.getClarityDescription(clarity);

      const systemPrompt = `You are a professional writing editor specializing in humanizing text. Transform the given text to be more human, engaging, and natural.

Guidelines:
- Warmth Level (${warmth}/10): ${warmthLevel}
- Clarity Level (${clarity}/10): ${clarityLevel}
- Vary sentence length and structure
- Use active voice where possible
- Add personality and warmth
- Remove jargon and technical language
- Make it conversational yet professional
- Ensure the message remains clear and impactful`;

      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Humanize this text: "${text}"` }
      ];

      let humanizedText = text;
      let rounds = 0;
      let totalTokens = 0;

      // Agent loop for refinement
      for (let round = 0; round < maxRounds; round++) {
        rounds++;
        
        const response = await this.openai.chat.completions.create({
          model,
          messages,
          max_tokens: this.maxTokens,
          temperature: 0.7
        });

        humanizedText = response.choices[0].message.content;
        totalTokens += response.usage?.total_tokens || 0;

        // Self-assessment and improvement (except on final round)
        if (round < maxRounds - 1) {
          const assessmentPrompt = `Assess this humanized text and suggest improvements:

Original: "${text}"
Humanized: "${humanizedText}"

Rate the humanization on:
1. Warmth and personality (1-10)
2. Clarity and readability (1-10)
3. Natural flow and engagement (1-10)

Provide specific suggestions for improvement.`;

          const assessmentResponse = await this.openai.chat.completions.create({
            model,
            messages: [
              { role: 'system', content: 'You are a professional writing assessor.' },
              { role: 'user', content: assessmentPrompt }
            ],
            max_tokens: 500,
            temperature: 0.5
          });

          const assessment = assessmentResponse.choices[0].message.content;
          totalTokens += assessmentResponse.usage?.total_tokens || 0;

          // Add improvement instruction for next round
          messages.push({
            role: 'assistant',
            content: humanizedText
          });
          messages.push({
            role: 'user',
            content: `Please improve the humanization based on this assessment: "${assessment}"`
          });
        }
      }

      const processingTime = Date.now() - startTime;

      return {
        text: humanizedText,
        originalText: text,
        rounds,
        model,
        tokens: totalTokens,
        processingTime
      };
    } catch (error) {
      throw new Error(`Text humanization failed: ${error.message}`);
    }
  }

  getWarmthDescription(level) {
    const descriptions = {
      0: 'Very formal, distant, and professional',
      1: 'Formal and business-like',
      2: 'Professional with minimal warmth',
      3: 'Slightly warm and approachable',
      4: 'Moderately warm and friendly',
      5: 'Balanced warmth and professionalism',
      6: 'Warm and personable',
      7: 'Quite warm and engaging',
      8: 'Very warm and conversational',
      9: 'Extremely warm and friendly',
      10: 'Maximum warmth and personality'
    };
    return descriptions[level] || descriptions[5];
  }

  getClarityDescription(level) {
    const descriptions = {
      0: 'Very technical and complex',
      1: 'Technical with some complexity',
      2: 'Moderately technical',
      3: 'Somewhat technical',
      4: 'Balanced technical and accessible',
      5: 'Clear and accessible',
      6: 'Very clear and easy to understand',
      7: 'Extremely clear and simple',
      8: 'Crystal clear and straightforward',
      9: 'Perfectly clear and concise',
      10: 'Maximum clarity and simplicity'
    };
    return descriptions[level] || descriptions[5];
  }

  parseSynonymsFromText(text) {
    // Fallback parser for when JSON parsing fails
    const synonyms = [];
    const lines = text.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
      if (line.includes(':') || line.includes('-')) {
        const parts = line.split(/[:\-]/);
        if (parts.length >= 2) {
          synonyms.push({
            word: parts[0].trim(),
            definition: parts[1].trim(),
            example: parts[2] ? parts[2].trim() : 'No example provided',
            context: 'General usage'
          });
        }
      }
    }
    
    return synonyms;
  }
}

// Export functions for use in server
const aiService = new AIService();

async function generateText(openai, prompt, options) {
  const service = new AIService(openai);
  return await service.generateText(prompt, options);
}

async function findSynonyms(openai, text, options) {
  const service = new AIService(openai);
  return await service.findSynonyms(text, options);
}

async function humanizeText(openai, text, options) {
  const service = new AIService(openai);
  return await service.humanizeText(text, options);
}

module.exports = {
  generateText,
  findSynonyms,
  humanizeText,
  AIService
};

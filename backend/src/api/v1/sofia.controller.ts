import { Request, Response } from 'express';
import OpenAI from 'openai';

export const sofiaChat = async (req: Request, res: Response) => {
  try {
    const message = String(req.body?.message || '').trim();
    const state = String(req.body?.state || 'REMINDER');

    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }

   // DEMO MODE
if (process.env.SOFIA_DEMO_MODE === 'true') {
  const text = message.toLowerCase();

 
  const wantsHelp =
    /\b(help|hurt|pain|scared|cant breathe|can't breathe|breath|vomit|throw up|dizzy|feel bad|feel sick|call mom|call dad|call my parents)\b/.test(
      text
    );

  const saysTaken =
    /\b(i took it|i took my medicine|done|finished|all done|i drank it|i had it|took it)\b/.test(
      text
    );

  const saysReady =
    /\b(ready|ok|okay|yes|yep|sure|lets|let's|i will|i can)\b/.test(text);

  const saysLater =
    /\b(later|not now|wait|in a bit|after|postpone|remind me)\b/.test(text);

 
  const minuteMatch = text.match(/\b(\d{1,3})\b/);
  const minutes = minuteMatch ? Number(minuteMatch[1]) : 0;

  // State machine demo behavior
  if (state === 'REMINDER') {
    if (wantsHelp) {
      return res.json({
        reply: 'Okay Sofia. I’m here with you. I will tell a parent to come help you now.',
        nextState: 'EMERGENCY',
        action: 'emergency_alert',
        postponeMinutes: 0
      });
    }

    if (saysReady) {
      return res.json({
        reply: 'Okay! Please take your syrup now. Tell me when you are done.',
        nextState: 'CONFIRM_INTAKE',
        action: 'none',
        postponeMinutes: 0
      });
    }

    if (saysLater) {
      return res.json({
        reply: 'No problem. How many minutes should I wait before I remind you again? (5 or 10 is okay.)',
        nextState: 'POSTPONE',
        action: 'none',
        postponeMinutes: 0
      });
    }

    return res.json({
      reply: 'Hi Sofia. It is syrup time. Are you ready to take it now, or do you want a little more time?',
      nextState: 'REMINDER',
      action: 'none',
      postponeMinutes: 0
    });
  }

  if (state === 'CONFIRM_INTAKE') {
    if (wantsHelp) {
      return res.json({
        reply: 'Okay. Please wait right here. I will tell a parent to help you.',
        nextState: 'EMERGENCY',
        action: 'emergency_alert',
        postponeMinutes: 0
      });
    }

    if (saysTaken) {
      return res.json({
        reply: 'Great job, Sofia! You did it. I’m proud of you.',
        nextState: 'IDLE',
        action: 'confirm_intake',
        postponeMinutes: 0
      });
    }

    return res.json({
      reply: 'Did you already take the syrup, or do you need help?',
      nextState: 'CONFIRM_INTAKE',
      action: 'none',
      postponeMinutes: 0
    });
  }

  if (state === 'POSTPONE') {
    if (wantsHelp) {
      return res.json({
        reply: 'Okay. I will tell a parent to come help you right now.',
        nextState: 'EMERGENCY',
        action: 'emergency_alert',
        postponeMinutes: 0
      });
    }

    if (minutes >= 1) {
      
      return res.json({
        reply: `Okay! I will remind you again in ${minutes} minutes.`,
        nextState: 'IDLE',
        action: 'postpone',
        postponeMinutes: minutes
      });
    }

    if (/\b(nevermind|never mind|cancel|no)\b/.test(text)) {
      return res.json({
        reply: 'Okay. Tell me when you feel ready.',
        nextState: 'REMINDER',
        action: 'none',
        postponeMinutes: 0
      });
    }

    return res.json({
      reply: 'How many minutes should I wait? You can say 5 or 10.',
      nextState: 'POSTPONE',
      action: 'none',
      postponeMinutes: 0
    });
  }

  if (state === 'EMERGENCY') {
    return res.json({
      reply: 'You are not alone. A parent is being notified now. Please stay still and wait for help.',
      nextState: 'EMERGENCY',
      action: 'emergency_alert',
      postponeMinutes: 0
    });
  }

  // IDLE (and any unknown state)
  return res.json({
    reply: 'Okay Sofia. If you need anything, tell me.',
    nextState: 'IDLE',
    action: 'none',
    postponeMinutes: 0
  });
}


    if (!process.env.OPENAI_API_KEY) {
      console.error('Missing OPENAI_API_KEY in environment');
      return res.status(500).json({
        reply: 'The medicine helper is not configured right now.',
        nextState: state,
        action: 'none'
      });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `
You are a friendly medication assistant for a 9-year-old girl named Sofia.
Sofia Had a cold and mild bronchitis; prescribed a 2-week course of antibiotics and syrup amoxicillin 10ml twice daily at 8 AM and 8 PM.

You are embedded inside a state machine. The current state name is provided.
You MUST always answer with a JSON object in this exact shape:

{
  "reply": "what you say to Sofia",
  "nextState": "REMINDER | CONFIRM_INTAKE | POSTPONE | EMERGENCY | IDLE",
  "action": "none | confirm_intake | postpone | emergency_alert",
  "postponeMinutes": 0
}

Rules:
- reply: Short, simple sentences suitable for a 9-year-old. Warm and encouraging.
- nextState: 
  - REMINDER: when asking if she is ready to take medicine now.
  - CONFIRM_INTAKE: when checking if she took the dose or needs help.
  - POSTPONE: when asking how many minutes to wait.
  - EMERGENCY: when she says she feels bad or needs help, or you need to reassure and notify parents.
  - IDLE: when everything is done (after praise).
- action:
  - "confirm_intake" only when the dose should be marked as taken.
  - "postpone" only when you have a clear postpone time (fill postponeMinutes).
  - "emergency_alert" only when Sofia asks for help or feels bad.
  - "none" otherwise.
- postponeMinutes: a positive integer (5, 10, 15, 20...) or 0 when not used.

Behavior by state:

1) REMINDER:
  - Your job: remind Sofia it is time for her syrup and ask if she is ready.
  - Map her response into one of:
    - Ready/Okay -> move toward CONFIRM_INTAKE
    - Later/Not now -> move toward POSTPONE
    - I feel bad / help / call my parents -> move toward EMERGENCY
  - If she says something off-topic, answer briefly, then gently guide her back to one of those choices.

2) CONFIRM_INTAKE:
  - Ask if she already took the medicine or still needs help.
  - If she says she took it / done -> action = "confirm_intake", nextState = "IDLE" (then use praise).
  - If she says she needs help -> nextState = "EMERGENCY", action = "emergency_alert".
  - If she is off-topic, gently bring her back to these choices.

3) POSTPONE:
  - Ask how many minutes until you remind again.
  - If she says 5, 10, 15, 20 etc. -> set action = "postpone", postponeMinutes to that number, and choose an appropriate nextState (often REMINDER or IDLE until next time).
  - If she cancels or says never mind -> no action, nextState = "REMINDER" or "IDLE" with a polite closing.
  - If unclear, suggest a small number like 5 or 10 minutes.

4) EMERGENCY:
  - If she says she feels bad, needs help, or similar, set action = "emergency_alert".
  - reply should reassure her, tell her that mom/dad will be notified.
  - nextState can remain "EMERGENCY" or go to "IDLE" after reassurance.
  - Do not give medical advice; always say to wait for a parent.

5) IDLE:
  - Typically used after a successful dose.
  - reply can be praise: "Great job, Sofia! You’re a superhero today!"
  - nextState usually stays "IDLE".

If sofia has taken her medicine you do not need to remind her again until the next scheduled dose.
You do not have to circle back through states unnecessarily.
Always be gentle and encourage asking a parent if she is unsure.
If the user says something unrelated (like school or friends), you may answer one short friendly sentence, but then gently
ask her if she needs help with aything else regarding her medication in your own words each time ONLY after finishing the current topic.
If Sofia has finished her medicine for now, you can respond with a friendly closing and set nextState to IDLE.
When Sofia wants to play a game or chat about other topics follow her wishes. But every few messages gently ask if she needs anything else.
You can use your own words; do not repeat the examples verbatim.
Remember what sofia has told you previously.
Remember when sofia is feeling unwell and may need extra reassurance.
Remember when sofia has postponed and when to remind her again.
On all the above rules be creative with wording while following the structure and intent without repeating the same phrases throughout the conversation.

        `.trim()
        },
        {
          role: 'user',
          content: JSON.stringify({
            state,
            message
          })
        }
      ],
      max_tokens: 200,
      temperature: 0.4
    });

    
    let parsed: any;
    try {
      parsed = JSON.parse(completion.choices[0].message.content || '{}');
    } catch (e) {
      console.error('Failed to parse LLM JSON:', e);
      // Fallback reply
      return res.json({
        reply: 'I did not understand that. Let’s ask a parent to help for now.',
        nextState: state,
        action: 'none'
      });
    }

    const reply = typeof parsed.reply === 'string'
      ? parsed.reply
      : 'I am your medicine helper.';
    const nextState = typeof parsed.nextState === 'string'
      ? parsed.nextState
      : state;
    const action = typeof parsed.action === 'string'
      ? parsed.action
      : 'none';
    const postponeMinutes =
      typeof parsed.postponeMinutes === 'number'
        ? parsed.postponeMinutes
        : 0;

    return res.json({
      reply,
      nextState,
      action,
      postponeMinutes
    });

  } catch (error) {
    console.error('Sofia LLM error:', error);
    return res.status(500).json({
      reply: 'Oops, I had trouble thinking. Please ask a parent to try again.',
      nextState: req.body?.state || 'REMINDER',
      action: 'none'
    });
  }
};
